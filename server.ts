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

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // -------------------------------------------------------------------------
  // 1. DAILIES & ARCHIVE API (Offline Prefetch Supported)
  // -------------------------------------------------------------------------
  app.get('/api/v1/dailies/:date', (req, res) => {
    const rawDate = req.params.date;
    const baseDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : getTodayDateString();
    const prefetchDays = Math.min(8, Math.max(1, Number(req.query.days ?? 1)));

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
    const year = match ? Number(match[1]) : Number(today.slice(0, 4));
    const month = match ? Number(match[2]) : Number(today.slice(5, 7));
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

    // Ensure participant exists
    if (!match.participants.some((p) => p.userId === userId)) {
      match.participants.push({
        userId,
        displayName: (displayName ?? 'Guest').slice(0, 24),
        avatarColor: avatarColor ?? '#0D9488',
        totalScore: 0,
        completedRounds: 0,
      });
    }

    // Idempotent upsert for (userId, roundIndex)
    const idx = match.submissions.findIndex(
      (s) => s.userId === userId && s.roundIndex === roundIndex
    );
    const participant = match.participants.find((p) => p.userId === userId)!;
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
    saveStore(store);
    broadcastRoom(code, 'PLAYER_SUBMITTED', { userId, roundIndex });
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

    if (!userId || !date || !scores) {
      res.status(400).json({ error: 'Missing sync fields.' });
      return;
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
      ...scores,
    };
    saveStore(store);
    res.json(league);
  });

  // -------------------------------------------------------------------------
  // 4. VITE DEV MIDDLEWARE / PRODUCTION STATIC ASSETS
  // -------------------------------------------------------------------------
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  // -------------------------------------------------------------------------
  // 5. HTTP SERVER + LIVE WEBSOCKET LOBBIES (/ws)
  // -------------------------------------------------------------------------
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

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
        match.status = 'active';
        match.currentRound = 0;
        match.roundPhase = 'playing';
        match.roundStartedAt = Date.now();
        saveStore(store);
        scheduleRoundTimer(match);
        broadcastRoom(match.joinCode, 'START_ROUND');
        return;
      }

      if (type === 'SUBMIT_ROUND') {
        const roundIndex = Number(msg.roundIndex ?? match.currentRound);
        const score = Math.max(0, Math.round(Number(msg.score ?? 0)));
        const timeTakenMs = Math.max(0, Math.round(Number(msg.timeTakenMs ?? 0)));
        const guessPayload = (msg.guessPayload ?? {}) as RoundSubmission['guessPayload'];

        const participant = match.participants.find((p) => p.userId === activeClient!.userId);
        if (!participant) return;

        const existingIdx = match.submissions.findIndex(
          (s) => s.userId === participant.userId && s.roundIndex === roundIndex
        );
        const submission: RoundSubmission = {
          roundIndex,
          userId: participant.userId,
          displayName: participant.displayName,
          avatarColor: participant.avatarColor,
          guessPayload,
          score,
          timeTakenMs,
        };
        if (existingIdx >= 0) {
          match.submissions[existingIdx] = submission;
        } else {
          match.submissions.push(submission);
        }

        recomputeTotals(match);

        // If all online participants submitted for current round in live mode, advance to reveal!
        syncOnlineFlags(match);
        const onlineIds = match.participants.filter((p) => p.online).map((p) => p.userId);
        const submittedIds = new Set(
          match.submissions.filter((s) => s.roundIndex === match.currentRound).map((s) => s.userId)
        );
        const allSubmitted = onlineIds.length > 0 && onlineIds.every((id) => submittedIds.has(id));

        if (match.mode === 'live' && match.roundPhase === 'playing' && allSubmitted) {
          clearRoundTimer(match.joinCode);
          match.roundPhase = 'reveal';
          saveStore(store);
          broadcastRoom(match.joinCode, 'REVEAL_RESULTS');
        } else {
          saveStore(store);
          broadcastRoom(match.joinCode, 'PLAYER_SUBMITTED', {
            userId: participant.userId,
            roundIndex,
          });
        }
        return;
      }

      if (type === 'NEXT_ROUND') {
        if (activeClient.userId !== match.hostId) return;
        clearRoundTimer(match.joinCode);
        if (match.currentRound + 1 >= match.rounds.length) {
          match.status = 'finished';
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
    console.log(`Atlas & Spoor server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
