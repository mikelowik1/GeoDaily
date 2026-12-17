import express from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import {
  addDaysToDateString,
  generateJoinCode,
  getTodayDateString,
} from './src/engine/geoMath';
import { buildDailyBundle } from './src/engine/gameLogic';
import {
  buildMatchRounds,
  MatchConfig,
  MatchRecord,
  MultiplayerMode,
  PrivateLeague,
  RoundSubmission,
} from './src/engine/multiplayerTypes';
import { getPrerenderRoutes, prerenderRouteHtml } from './src/utils/prerenderHtml';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, '.data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

interface PersistedStore {
  matches: Record<string, MatchRecord>;
  leagues: Record<string, PrivateLeague>;
}

function loadStore(): PersistedStore {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_PATH, 'utf-8')) as PersistedStore;
      return {
        matches: parsed.matches ?? {},
        leagues: parsed.leagues ?? {},
      };
    }
  } catch {
    // ignore corrupt local cache
  }
  return { matches: {}, leagues: {} };
}

function saveStore(store: PersistedStore): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf-8');
  } catch {
    // non-fatal disk write failure
  }
}

const store = loadStore();
const failedCodeAttempts = new Map<string, { count: number; resetAt: number }>();

function checkCodeRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = failedCodeAttempts.get(ip);
  if (!entry || entry.resetAt < now) {
    failedCodeAttempts.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  entry.count += 1;
  return entry.count <= 25;
}

function purgeExpiredMatches(): void {
  const now = Date.now();
  let changed = false;
  for (const [code, match] of Object.entries(store.matches)) {
    if (match.expiresAt < now) {
      delete store.matches[code];
      changed = true;
    }
  }
  if (changed) saveStore(store);
}

// Track live WebSocket connections per joinCode
interface RoomClient {
  ws: WebSocket;
  userId: string;
  joinCode: string;
}

const roomClients = new Map<string, Set<RoomClient>>();
const roundTimers = new Map<string, NodeJS.Timeout>();

function syncOnlineFlags(match: MatchRecord): void {
  const clients = roomClients.get(match.joinCode);
  const onlineIds = new Set<string>();
  if (clients) {
    for (const c of clients) {
      if (c.ws.readyState === WebSocket.OPEN) {
        onlineIds.add(c.userId);
      }
    }
  }
  match.participants = match.participants.map((p) => ({
    ...p,
    online: onlineIds.has(p.userId),
  }));
}

function broadcastRoom(joinCode: string, eventType: string, extra: Record<string, unknown> = {}): void {
  const match = store.matches[joinCode];
  if (!match) return;
  syncOnlineFlags(match);
  const clients = roomClients.get(joinCode);
  if (!clients) return;

  const payload = JSON.stringify({
    type: eventType,
    match,
    serverTime: Date.now(),
    ...extra,
  });

  for (const client of clients) {
    if (client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(payload);
    }
  }
}

function clearRoundTimer(joinCode: string): void {
  const existing = roundTimers.get(joinCode);
  if (existing) {
    clearTimeout(existing);
    roundTimers.delete(joinCode);
  }
}

function scheduleRoundTimer(match: MatchRecord): void {
  clearRoundTimer(match.joinCode);
  if (match.mode !== 'live' || match.config.timerSeconds <= 0) return;

  const timer = setTimeout(() => {
    const latest = store.matches[match.joinCode];
    if (!latest || latest.status !== 'active' || latest.roundPhase !== 'playing') return;
    latest.roundPhase = 'reveal';
    saveStore(store);
    broadcastRoom(latest.joinCode, 'REVEAL_RESULTS');
  }, match.config.timerSeconds * 1000 + 300);

  roundTimers.set(match.joinCode, timer);
}

function recomputeTotals(match: MatchRecord): void {
  for (const p of match.participants) {
    const subs = match.submissions.filter((s) => s.userId === p.userId);
    p.totalScore = subs.reduce((acc, s) => acc + s.score, 0);
    p.completedRounds = subs.length;
  }
}

function recordMatchSubmission(
  match: MatchRecord,
  params: {
    userId: string;
    displayName?: string;
    avatarColor?: string;
    roundIndex: number;
    guessPayload: RoundSubmission['guessPayload'];
    score: number;
    timeTakenMs: number;
  }
): { revealed: boolean } {
  const { userId, displayName, avatarColor, roundIndex, guessPayload, score, timeTakenMs } = params;

  let participant = match.participants.find((p) => p.userId === userId);
  if (!participant) {
    participant = {
      userId,
      displayName: (displayName ?? 'Guest').trim().slice(0, 24) || 'Guest',
      avatarColor: avatarColor ?? '#0D9488',
      totalScore: 0,
      completedRounds: 0,
    };
    match.participants.push(participant);
  }

  const idx = match.submissions.findIndex(
    (s) => s.userId === userId && s.roundIndex === roundIndex
  );
  const entry: RoundSubmission = {
    roundIndex,
    userId,
    displayName: participant.displayName,
    avatarColor: participant.avatarColor,
    guessPayload: guessPayload ?? {},
    score: Math.max(0, Math.round(score)),
    timeTakenMs: Math.max(0, Math.round(timeTakenMs ?? 0)),
  };

  if (idx >= 0) {
    match.submissions[idx] = entry;
  } else {
    match.submissions.push(entry);
  }

  recomputeTotals(match);

  // In live mode, transition to reveal as soon as all active participants submitted for the current round
  syncOnlineFlags(match);
  const onlineIds = match.participants.filter((p) => p.online).map((p) => p.userId);
  const expectedIds = onlineIds.length > 0 ? onlineIds : match.participants.map((p) => p.userId);
  const submittedIds = new Set(
    match.submissions.filter((s) => s.roundIndex === match.currentRound).map((s) => s.userId)
  );
  const allSubmitted = expectedIds.length > 0 && expectedIds.every((id) => submittedIds.has(id));

  if (
    match.mode === 'live' &&
    match.status === 'active' &&
    match.roundPhase === 'playing' &&
    roundIndex === match.currentRound &&
    allSubmitted
  ) {
    clearRoundTimer(match.joinCode);
    match.roundPhase = 'reveal';
    saveStore(store);
    broadcastRoom(match.joinCode, 'REVEAL_RESULTS');
    return { revealed: true };
  }

  saveStore(store);
  broadcastRoom(match.joinCode, 'PLAYER_SUBMITTED', { userId, roundIndex });
  return { revealed: false };
}

function startLiveMatch(match: MatchRecord): void {
  match.status = 'active';
  match.currentRound = 0;
  match.roundPhase = 'playing';
  match.roundStartedAt = Date.now();
  saveStore(store);
  scheduleRoundTimer(match);
  broadcastRoom(match.joinCode, 'START_ROUND');
}

function advanceLiveRound(match: MatchRecord): void {
  clearRoundTimer(match.joinCode);
  if (match.currentRound + 1 >= match.rounds.length) {
    match.status = 'finished';
    match.roundPhase = 'reveal';
    saveStore(store);
    broadcastRoom(match.joinCode, 'MATCH_FINISHED');
  } else {
    match.currentRound += 1;
    match.roundPhase = 'playing';
    match.roundStartedAt = Date.now();
    saveStore(store);
    scheduleRoundTimer(match);
    broadcastRoom(match.joinCode, 'START_ROUND');
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // -------------------------------------------------------------------------
  // 0. SEO, PWA & AI AGENT GOVERNANCE HEADERS + DISCOVERY ENDPOINTS
  // -------------------------------------------------------------------------
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

    // Prevent indexing of private multiplayer rooms, leagues, and ephemeral invite queries
    if (
      req.path.startsWith('/api/v1/matches') ||
      req.path.startsWith('/api/v1/leagues') ||
      typeof req.query.join === 'string' ||
      typeof req.query.spoordleChallenge === 'string' ||
      typeof req.query.challenge === 'string' ||
      typeof req.query.playlist === 'string' ||
      typeof req.query.quiz === 'string'
    ) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
    } else if (req.path === '/' || req.path === '/index.html') {
      res.setHeader(
        'Link',
        '</llms.txt>; rel="alternate"; type="text/markdown", </.well-known/agent-rules.json>; rel="describedby"; type="application/json"'
      );
    }
    next();
  });

  const publicDir = path.join(__dirname, 'public');
  const sendPublicFile = (
    relPath: string,
    contentType: string,
    maxAgeSeconds = 3600
  ): express.RequestHandler => {
    return (_req, res, next) => {
      const filePath = path.join(publicDir, relPath);
      if (!fs.existsSync(filePath)) {
        next();
        return;
      }
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', `public, max-age=${maxAgeSeconds}`);
      res.sendFile(filePath);
    };
  };

  app.get('/robots.txt', sendPublicFile('robots.txt', 'text/plain; charset=utf-8'));
  app.get('/sitemap.xml', sendPublicFile('sitemap.xml', 'application/xml; charset=utf-8'));
  app.get('/llms.txt', sendPublicFile('llms.txt', 'text/markdown; charset=utf-8'));
  app.get('/llms-full.txt', sendPublicFile('llms-full.txt', 'text/markdown; charset=utf-8'));
  app.get(
    '/.well-known/agent-rules.json',
    sendPublicFile(path.join('.well-known', 'agent-rules.json'), 'application/json; charset=utf-8')
  );

  // -------------------------------------------------------------------------
  // 1. DAILIES & ARCHIVE API (Offline Prefetch Supported)
  // -------------------------------------------------------------------------
  app.get('/api/v1/dailies/:date', (req, res) => {
    const rawDate = req.params.date;
    const baseDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : getTodayDateString();
    const rawDays = Number(req.query.days ?? 1);
    const prefetchDays = Number.isFinite(rawDays)
      ? Math.min(8, Math.max(1, Math.trunc(rawDays)))
      : 1;

    if (prefetchDays === 1) {
      res.json(buildDailyBundle(baseDate));
      return;
    }

    const bundles: Record<string, ReturnType<typeof buildDailyBundle>> = {};
    for (let i = 0; i < prefetchDays; i++) {
      const d = addDaysToDateString(baseDate, i);
      bundles[d] = buildDailyBundle(d);
    }
    res.json({ baseDate, days: prefetchDays, bundles });
  });

  app.get('/api/v1/archive/:gameId', (req, res) => {
    const monthParam = String(req.query.month ?? getTodayDateString().slice(0, 7));
    const match = /^(\d{4})-(\d{2})$/.exec(monthParam);
    const today = getTodayDateString();
    const parsedYear = match ? Number(match[1]) : NaN;
    const parsedMonth = match ? Number(match[2]) : NaN;
    const validMonth =
      Number.isInteger(parsedYear) &&
      parsedYear >= 2020 &&
      parsedYear <= 2100 &&
      Number.isInteger(parsedMonth) &&
      parsedMonth >= 1 &&
      parsedMonth <= 12;
    const year = validMonth ? parsedYear : Number(today.slice(0, 4));
    const month = validMonth ? parsedMonth : Number(today.slice(5, 7));
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();

    const entries: Array<{ date: string; available: boolean }> = [];
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      entries.push({
        date: dateStr,
        available: dateStr <= today,
      });
    }
    res.json({
      gameId: req.params.gameId,
      month: `${year}-${String(month).padStart(2, '0')}`,
      entries,
    });
  });

  // -------------------------------------------------------------------------
  // 2. PRIVATE MULTIPLAYER MATCHES API (Async + Live)
  // -------------------------------------------------------------------------
  app.post('/api/v1/matches', (req, res) => {
    purgeExpiredMatches();
    const {
      hostId,
      displayName,
      avatarColor = '#003082',
      mode = 'async',
      config,
    } = req.body as {
      hostId?: string;
      displayName?: string;
      avatarColor?: string;
      mode?: MultiplayerMode;
      config?: Partial<MatchConfig>;
    };

    if (!hostId || !displayName?.trim()) {
      res.status(400).json({ error: 'Display name and player ID are required.' });
      return;
    }

    let joinCode = generateJoinCode();
    while (store.matches[joinCode] || store.leagues[joinCode]) {
      joinCode = generateJoinCode();
    }

    const normalizedConfig: MatchConfig = {
      gameSelection: config?.gameSelection ?? 'spoordle',
      roundCount: ([3, 5, 10].includes(Number(config?.roundCount))
        ? Number(config?.roundCount)
        : 3) as 3 | 5 | 10,
      timerSeconds: ([0, 15, 30, 60].includes(Number(config?.timerSeconds))
        ? Number(config?.timerSeconds)
        : mode === 'live'
          ? 30
          : 0) as 0 | 15 | 30 | 60,
      region: config?.region ?? 'World',
    };

    const seed = `${joinCode}-${Date.now().toString(36)}`;
    const now = Date.now();
    const matchRecord: MatchRecord = {
      id: `match_${joinCode}`,
      joinCode,
      hostId,
      mode: mode === 'live' ? 'live' : 'async',
      seed,
      config: normalizedConfig,
      status: mode === 'live' ? 'waiting' : 'active',
      currentRound: 0,
      roundPhase: 'playing',
      roundStartedAt: mode === 'live' ? null : now,
      createdAt: now,
      expiresAt: now + 7 * 24 * 60 * 60 * 1000,
      participants: [
        {
          userId: hostId,
          displayName: displayName.trim().slice(0, 24),
          avatarColor,
          totalScore: 0,
          completedRounds: 0,
          online: mode === 'live',
        },
      ],
      submissions: [],
      rounds: buildMatchRounds(seed, normalizedConfig),
    };

    store.matches[joinCode] = matchRecord;
    saveStore(store);
    res.status(201).json(matchRecord);
  });

  app.get('/api/v1/matches/:joinCode', (req, res) => {
    purgeExpiredMatches();
    const code = req.params.joinCode.toUpperCase().trim();
    const match = store.matches[code];
    if (!match) {
      if (!checkCodeRateLimit(req.ip ?? 'unknown')) {
        res.status(429).json({ error: 'Too many invalid room code attempts. Try again shortly.' });
        return;
      }
      res.status(404).json({ error: 'Match not found. Check your 6-character code.' });
      return;
    }
    syncOnlineFlags(match);
    res.json(match);
  });

  app.post('/api/v1/matches/:joinCode/join', (req, res) => {
    const code = req.params.joinCode.toUpperCase().trim();
    const match = store.matches[code];
    if (!match) {
      res.status(404).json({ error: 'Match not found.' });
      return;
    }
    const { userId, displayName, avatarColor = '#0D9488' } = req.body as {
      userId?: string;
      displayName?: string;
      avatarColor?: string;
    };
    if (!userId || !displayName?.trim()) {
      res.status(400).json({ error: 'Display name is required to join.' });
      return;
    }

    const existing = match.participants.find((p) => p.userId === userId);
    if (existing) {
      existing.displayName = displayName.trim().slice(0, 24);
      existing.avatarColor = avatarColor;
    } else {
      match.participants.push({
        userId,
        displayName: displayName.trim().slice(0, 24),
        avatarColor,
        totalScore: 0,
        completedRounds: 0,
      });
    }
    saveStore(store);
    broadcastRoom(code, 'ROOM_STATE');
    res.json(match);
  });

  app.post('/api/v1/matches/:joinCode/submit', (req, res) => {
    const code = req.params.joinCode.toUpperCase().trim();
    const match = store.matches[code];
    if (!match) {
      res.status(404).json({ error: 'Match not found.' });
      return;
    }

    const { userId, displayName, avatarColor, roundIndex, guessPayload, score, timeTakenMs } =
      req.body as Partial<RoundSubmission>;

    if (!userId || typeof roundIndex !== 'number' || typeof score !== 'number') {
      res.status(400).json({ error: 'Invalid submission payload.' });
      return;
    }

    recordMatchSubmission(match, {
      userId,
      displayName,
      avatarColor,
      roundIndex,
      guessPayload: guessPayload ?? {},
      score,
      timeTakenMs: timeTakenMs ?? 0,
    });

    syncOnlineFlags(match);
    res.json(match);
  });

  app.post('/api/v1/matches/:joinCode/start', (req, res) => {
    const code = req.params.joinCode.toUpperCase().trim();
    const match = store.matches[code];
    if (!match) {
      res.status(404).json({ error: 'Match not found.' });
      return;
    }
    const { hostId } = req.body as { hostId?: string };
    if (hostId !== match.hostId) {
      res.status(403).json({ error: 'Only the host can start the live match.' });
      return;
    }
    startLiveMatch(match);
    syncOnlineFlags(match);
    res.json(match);
  });

  app.post('/api/v1/matches/:joinCode/next', (req, res) => {
    const code = req.params.joinCode.toUpperCase().trim();
    const match = store.matches[code];
    if (!match) {
      res.status(404).json({ error: 'Match not found.' });
      return;
    }
    const { hostId } = req.body as { hostId?: string };
    if (hostId !== match.hostId) {
      res.status(403).json({ error: 'Only the host can advance the round.' });
      return;
    }
    advanceLiveRound(match);
    syncOnlineFlags(match);
    res.json(match);
  });

  app.post('/api/v1/matches/:joinCode/reveal', (req, res) => {
    const code = req.params.joinCode.toUpperCase().trim();
    const match = store.matches[code];
    if (!match) {
      res.status(404).json({ error: 'Match not found.' });
      return;
    }
    const { hostId } = req.body as { hostId?: string };
    if (hostId !== match.hostId) {
      res.status(403).json({ error: 'Only the host can reveal the round early.' });
      return;
    }
    clearRoundTimer(match.joinCode);
    match.roundPhase = 'reveal';
    saveStore(store);
    broadcastRoom(match.joinCode, 'REVEAL_RESULTS');
    syncOnlineFlags(match);
    res.json(match);
  });

  app.post('/api/v1/matches/:joinCode/kick', (req, res) => {
    const code = req.params.joinCode.toUpperCase().trim();
    const match = store.matches[code];
    if (!match) {
      res.status(404).json({ error: 'Match not found.' });
      return;
    }
    const { hostId, targetUserId } = req.body as { hostId?: string; targetUserId?: string };
    if (hostId !== match.hostId || !targetUserId || targetUserId === match.hostId) {
      res.status(403).json({ error: 'Only the host can remove other players.' });
      return;
    }
    match.participants = match.participants.filter((p) => p.userId !== targetUserId);
    match.submissions = match.submissions.filter((s) => s.userId !== targetUserId);
    saveStore(store);
    broadcastRoom(code, 'ROOM_STATE');
    res.json(match);
  });

  app.post('/api/v1/matches/:joinCode/regenerate-code', (req, res) => {
    const oldCode = req.params.joinCode.toUpperCase().trim();
    const match = store.matches[oldCode];
    if (!match) {
      res.status(404).json({ error: 'Match not found.' });
      return;
    }
    const { hostId } = req.body as { hostId?: string };
    if (hostId !== match.hostId) {
      res.status(403).json({ error: 'Only the host can regenerate the room code.' });
      return;
    }

    let nextCode = generateJoinCode();
    while (store.matches[nextCode] || store.leagues[nextCode]) {
      nextCode = generateJoinCode();
    }

    delete store.matches[oldCode];
    match.joinCode = nextCode;
    store.matches[nextCode] = match;

    const clients = roomClients.get(oldCode);
    if (clients) {
      roomClients.delete(oldCode);
      for (const c of clients) c.joinCode = nextCode;
      roomClients.set(nextCode, clients);
    }
    saveStore(store);
    broadcastRoom(nextCode, 'ROOM_STATE');
    res.json(match);
  });

  // -------------------------------------------------------------------------
  // 3. PRIVATE DAILY LEAGUES API
  // -------------------------------------------------------------------------
  app.post('/api/v1/leagues', (req, res) => {
    const { name, hostId, displayName, avatarColor = '#003082' } = req.body as {
      name?: string;
      hostId?: string;
      displayName?: string;
      avatarColor?: string;
    };

    if (!name?.trim() || !hostId || !displayName?.trim()) {
      res.status(400).json({ error: 'League name and player display name are required.' });
      return;
    }

    let inviteCode = generateJoinCode();
    while (store.leagues[inviteCode] || store.matches[inviteCode]) {
      inviteCode = generateJoinCode();
    }

    const league: PrivateLeague = {
      id: `league_${inviteCode}`,
      inviteCode,
      name: name.trim().slice(0, 36),
      createdAt: Date.now(),
      hostId,
      members: [
        {
          userId: hostId,
          displayName: displayName.trim().slice(0, 24),
          avatarColor,
          dailyScores: {},
        },
      ],
    };

    store.leagues[inviteCode] = league;
    saveStore(store);
    res.status(201).json(league);
  });

  app.get('/api/v1/leagues/:code', (req, res) => {
    const code = req.params.code.toUpperCase().trim();
    const league = store.leagues[code];
    if (!league) {
      res.status(404).json({ error: 'League not found. Check your 6-character invite code.' });
      return;
    }
    res.json(league);
  });

  app.post('/api/v1/leagues/:code/join', (req, res) => {
    const code = req.params.code.toUpperCase().trim();
    const league = store.leagues[code];
    if (!league) {
      res.status(404).json({ error: 'League not found.' });
      return;
    }
    const { userId, displayName, avatarColor = '#0D9488' } = req.body as {
      userId?: string;
      displayName?: string;
      avatarColor?: string;
    };
    if (!userId || !displayName?.trim()) {
      res.status(400).json({ error: 'Player details required.' });
      return;
    }

    const existing = league.members.find((m) => m.userId === userId);
    if (existing) {
      existing.displayName = displayName.trim().slice(0, 24);
      existing.avatarColor = avatarColor;
    } else {
      league.members.push({
        userId,
        displayName: displayName.trim().slice(0, 24),
        avatarColor,
        dailyScores: {},
      });
    }
    saveStore(store);
    res.json(league);
  });

  app.post('/api/v1/leagues/:code/sync-score', (req, res) => {
    const code = req.params.code.toUpperCase().trim();
    const league = store.leagues[code];
    if (!league) {
      res.status(404).json({ error: 'League not found.' });
      return;
    }
    const { userId, displayName, avatarColor, date, scores } = req.body as {
      userId?: string;
      displayName?: string;
      avatarColor?: string;
      date?: string;
      scores?: Record<string, number>;
    };

    if (
      !userId ||
      typeof userId !== 'string' ||
      typeof date !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !scores ||
      typeof scores !== 'object' ||
      Array.isArray(scores)
    ) {
      res.status(400).json({ error: 'Missing or invalid sync fields.' });
      return;
    }

    const sanitizedScores: Record<string, number> = {};
    for (const [gameKey, val] of Object.entries(scores)) {
      if (
        !gameKey ||
        gameKey === '__proto__' ||
        gameKey === 'constructor' ||
        gameKey === 'prototype' ||
        !/^[a-z0-9_-]{1,32}$/i.test(gameKey)
      ) {
        continue;
      }
      if (typeof val === 'number' && Number.isFinite(val) && val >= 0 && val <= 100000) {
        sanitizedScores[gameKey] = Math.round(val);
      }
    }

    let member = league.members.find((m) => m.userId === userId);
    if (!member) {
      member = {
        userId,
        displayName: (displayName ?? 'Guest').slice(0, 24),
        avatarColor: avatarColor ?? '#003082',
        dailyScores: {},
      };
      league.members.push(member);
    } else if (displayName) {
      member.displayName = displayName.slice(0, 24);
    }

    member.dailyScores[date] = {
      ...(member.dailyScores[date] ?? {}),
      ...sanitizedScores,
    };
    saveStore(store);
    res.json(league);
  });

  // -------------------------------------------------------------------------
  // 4. HTTP SERVER + VITE DEV MIDDLEWARE / PRODUCTION STATIC ASSETS
  // -------------------------------------------------------------------------
  const server = http.createServer(app);
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : { server },
        ...(hmrDisabled ? { ws: false } : {}),
      },
      appType: 'spa',
    });
    if (hmrDisabled) {
      app.get('/@vite/client', (_req, res) => {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.send(`
const sheetsMap = new Map();
export class ErrorOverlay extends HTMLElement {}
export function injectQuery(url) { return url; }
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
`);
      });
    }
    const prerenderRouteSet = new Set(getPrerenderRoutes());
    app.get('*', async (req, res, next) => {
      const cleanPath = req.path.replace(/\/+$/, '') || '/';
      if (
        !prerenderRouteSet.has(cleanPath) ||
        req.headers.accept?.includes('text/html') === false
      ) {
        next();
        return;
      }
      try {
        const rawHtml = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf-8');
        const lang = req.query.lang === 'en' ? 'en' : 'nl';
        const prerendered = prerenderRouteHtml(rawHtml, cleanPath, lang);
        const transformed = await vite.transformIndexHtml(req.originalUrl, prerendered);
        res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8').send(transformed);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    const distIndexPath = path.join(distDir, 'index.html');
    const distIndexTemplate = fs.existsSync(distIndexPath)
      ? fs.readFileSync(distIndexPath, 'utf-8')
      : '';
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      const cleanPath = req.path.replace(/\/+$/, '') || '/';
      const lang = req.query.lang === 'en' ? 'en' : 'nl';
      if (distIndexTemplate && cleanPath !== '/') {
        const rendered = prerenderRouteHtml(distIndexTemplate, cleanPath, lang);
        if (rendered !== distIndexTemplate) {
          res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8').send(rendered);
          return;
        }
      }
      res.sendFile(distIndexPath);
    });
  }

  // -------------------------------------------------------------------------
  // 5. LIVE WEBSOCKET LOBBIES (/ws) — noServer mode avoids aborting Vite HMR upgrades
  // -------------------------------------------------------------------------
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (req, socket, head) => {
    const pathname = new URL(req.url ?? '/', 'http://localhost').pathname;
    if (pathname === '/ws') {
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit('connection', ws, req);
      });
    }
  });

  wss.on('connection', (ws) => {
    let activeClient: RoomClient | null = null;

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString()) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = String(msg.type ?? '');

      if (type === 'JOIN_ROOM') {
        const joinCode = String(msg.joinCode ?? '').toUpperCase().trim();
        const userId = String(msg.userId ?? '');
        const displayName = String(msg.displayName ?? 'Guest').trim().slice(0, 24);
        const avatarColor = String(msg.avatarColor ?? '#003082');

        const match = store.matches[joinCode];
        if (!match) {
          ws.send(JSON.stringify({ type: 'ERROR', message: 'Room not found.' }));
          return;
        }

        // Remove previous registration if switching rooms
        if (activeClient) {
          roomClients.get(activeClient.joinCode)?.delete(activeClient);
        }

        activeClient = { ws, userId, joinCode };
        if (!roomClients.has(joinCode)) roomClients.set(joinCode, new Set());
        roomClients.get(joinCode)!.add(activeClient);

        const existing = match.participants.find((p) => p.userId === userId);
        if (existing) {
          existing.displayName = displayName;
          existing.avatarColor = avatarColor;
        } else {
          match.participants.push({
            userId,
            displayName,
            avatarColor,
            totalScore: 0,
            completedRounds: 0,
          });
        }
        saveStore(store);
        broadcastRoom(joinCode, 'ROOM_STATE');
        return;
      }

      if (!activeClient) return;
      const match = store.matches[activeClient.joinCode];
      if (!match) return;

      if (type === 'START_MATCH') {
        if (activeClient.userId !== match.hostId) return;
        startLiveMatch(match);
        return;
      }

      if (type === 'SUBMIT_ROUND') {
        const roundIndex = Number(msg.roundIndex ?? match.currentRound);
        const score = Math.max(0, Math.round(Number(msg.score ?? 0)));
        const timeTakenMs = Math.max(0, Math.round(Number(msg.timeTakenMs ?? 0)));
        const guessPayload = (msg.guessPayload ?? {}) as RoundSubmission['guessPayload'];

        recordMatchSubmission(match, {
          userId: activeClient.userId,
          roundIndex,
          guessPayload,
          score,
          timeTakenMs,
        });
        return;
      }

      if (type === 'NEXT_ROUND') {
        if (activeClient.userId !== match.hostId) return;
        advanceLiveRound(match);
      }
    });

    ws.on('close', () => {
      if (!activeClient) return;
      const set = roomClients.get(activeClient.joinCode);
      if (set) {
        set.delete(activeClient);
        if (set.size === 0) roomClients.delete(activeClient.joinCode);
      }
      broadcastRoom(activeClient.joinCode, 'ROOM_STATE');
    });
  });

  const PORT = Number(process.env.PORT ?? 3000);
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`dailyglobe.nl server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
