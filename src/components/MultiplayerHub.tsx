import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Users,
  Radio,
  Trophy,
  RefreshCw,
  UserX,
  ArrowRight,
  Clock,
} from 'lucide-react';
import { Lang, UI_TEXT } from '../data/i18n';
import { RegionFilter } from '../engine/gameLogic';
import {
  MatchConfig,
  MatchGameSelection,
  MatchRecord,
  MultiplayerMode,
  PrivateLeague,
} from '../engine/multiplayerTypes';
import { getTodayDateString, addDaysToDateString } from '../engine/geoMath';
import {
  AVATAR_COLORS,
  DailyProgressMap,
  PlayerProfile,
  addRecentMatchCode,
  addSavedLeagueCode,
  loadRecentMatchCodes,
  loadSavedLeagueCodes,
} from '../utils/storage';
import { SpoordleGame } from './games/SpoordleGame';
import { MapPinpointerGame } from './games/MapPinpointerGame';
import { SilhouetteGame } from './games/SilhouetteGame';
import { FlagRevealGame } from './games/FlagRevealGame';
import {
  PinpointerMultiPinReveal,
  SpoordleMultiAvatarReveal,
} from './MultiplayerRevealVisuals';

interface MultiplayerHubProps {
  lang: Lang;
  colorblind: boolean;
  soundEnabled: boolean;
  profile: PlayerProfile;
  onUpdateProfile: (next: PlayerProfile) => void;
  dailyProgress: DailyProgressMap;
  initialJoinCode?: string | null;
  onClearInitialJoinCode?: () => void;
}

export const MultiplayerHub: React.FC<MultiplayerHubProps> = ({
  lang,
  colorblind,
  soundEnabled,
  profile,
  onUpdateProfile,
  dailyProgress,
  initialJoinCode,
  onClearInitialJoinCode,
}) => {
  const t = UI_TEXT[lang];
  const [subTab, setSubTab] = useState<'async' | 'live' | 'leagues'>('async');

  // Guest name editor
  const [nameInput, setNameInput] = useState(profile.displayName);

  // Join by code
  const [joinCodeInput, setJoinCodeInput] = useState(initialJoinCode ?? '');
  const [joinError, setJoinError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Host Match Config
  const [gameSelection, setGameSelection] = useState<MatchGameSelection>('spoordle');
  const [roundCount, setRoundCount] = useState<3 | 5 | 10>(3);
  const [timerSeconds, setTimerSeconds] = useState<0 | 15 | 30 | 60>(30);
  const [region, setRegion] = useState<RegionFilter>('World');

  // Active Match (Async or Live)
  const [activeMatch, setActiveMatch] = useState<MatchRecord | null>(null);
  const [asyncRoundIdx, setAsyncRoundIdx] = useState(0);
  const [asyncRoundSubmitted, setAsyncRoundSubmitted] = useState(false);
  const [roundStartMs, setRoundStartMs] = useState(() => Date.now());
  const [copiedCode, setCopiedCode] = useState(false);
  const [wsConnected, setWsConnected] = useState(false);
  const [liveSecondsLeft, setLiveSecondsLeft] = useState<number | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  // Private Leagues
  const [leagueNameInput, setLeagueNameInput] = useState('');
  const [leagues, setLeagues] = useState<PrivateLeague[]>([]);
  const [leagueView, setLeagueView] = useState<'daily' | 'weekly'>('daily');
  const [recentMatchCodes, setRecentMatchCodes] = useState<string[]>(() => loadRecentMatchCodes());

  const today = getTodayDateString();

  // Fetch saved leagues on mount
  const refreshLeagues = useCallback(async () => {
    const codes = loadSavedLeagueCodes();
    const loaded: PrivateLeague[] = [];
    for (const code of codes) {
      try {
        const res = await fetch(`/api/v1/leagues/${code}`);
        if (res.ok) {
          loaded.push((await res.json()) as PrivateLeague);
        }
      } catch {
        // ignore offline
      }
    }
    setLeagues(loaded);
  }, []);

  useEffect(() => {
    refreshLeagues();
  }, [refreshLeagues]);

  // Connect WebSocket when inside an active LIVE match
  useEffect(() => {
    if (!activeMatch || activeMatch.mode !== 'live') {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      setWsConnected(false);
      return;
    }

    let cancelled = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    const code = activeMatch.joinCode;

    const connect = () => {
      if (cancelled) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        if (cancelled) return;
        setWsConnected(true);
        ws.send(
          JSON.stringify({
            type: 'JOIN_ROOM',
            joinCode: code,
            userId: profile.userId,
            displayName: profile.displayName,
            avatarColor: profile.avatarColor,
          })
        );
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data) as { type: string; match?: MatchRecord };
          if (msg.match) {
            setActiveMatch(msg.match);
            if (msg.type === 'START_ROUND') {
              setRoundStartMs(Date.now());
            }
          }
        } catch {
          // ignore malformed frames
        }
      };

      ws.onclose = () => {
        setWsConnected(false);
        if (!cancelled) {
          reconnectTimer = setTimeout(connect, 2000);
        }
      };
    };

    connect();
    return () => {
      cancelled = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, [activeMatch?.joinCode, activeMatch?.mode, profile.userId, profile.displayName, profile.avatarColor]);

  // Live countdown ticker
  useEffect(() => {
    if (
      !activeMatch ||
      activeMatch.mode !== 'live' ||
      activeMatch.status !== 'active' ||
      activeMatch.roundPhase !== 'playing' ||
      activeMatch.config.timerSeconds <= 0 ||
      !activeMatch.roundStartedAt
    ) {
      setLiveSecondsLeft(null);
      return;
    }

    const tick = () => {
      const elapsed = (Date.now() - activeMatch.roundStartedAt!) / 1000;
      const rem = Math.max(0, Math.ceil(activeMatch.config.timerSeconds - elapsed));
      setLiveSecondsLeft(rem);
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [
    activeMatch?.mode,
    activeMatch?.status,
    activeMatch?.roundPhase,
    activeMatch?.roundStartedAt,
    activeMatch?.config.timerSeconds,
  ]);

  const handleJoinByCode = useCallback(
    async (rawCode: string) => {
      const code = rawCode.toUpperCase().trim();
      if (code.length !== 6) {
        setJoinError(
          lang === 'nl'
            ? 'Voer een geldige code van 6 tekens in.'
            : 'Please enter a valid 6-character code.'
        );
        return;
      }
      setBusy(true);
      setJoinError(null);

      try {
        // First try match
        const mRes = await fetch(`/api/v1/matches/${code}/join`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(profile),
        });
        if (mRes.ok) {
          const match = (await mRes.json()) as MatchRecord;
          setRecentMatchCodes(addRecentMatchCode(match.joinCode));
          setActiveMatch(match);
          const myCompleted = match.submissions.filter((s) => s.userId === profile.userId).length;
          setAsyncRoundIdx(Math.min(myCompleted, match.rounds.length - 1));
          setAsyncRoundSubmitted(false);
          setRoundStartMs(Date.now());
          setJoinCodeInput('');
          onClearInitialJoinCode?.();
          setBusy(false);
          return;
        }

        // Next try league
        const lRes = await fetch(`/api/v1/leagues/${code}/join`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(profile),
        });
        if (lRes.ok) {
          addSavedLeagueCode(code);
          await refreshLeagues();
          setSubTab('leagues');
          setJoinCodeInput('');
          onClearInitialJoinCode?.();
          setBusy(false);
          return;
        }

        setJoinError(
          lang === 'nl'
            ? `Code "${code}" niet gevonden. Controleer de 6 tekens.`
            : `Code "${code}" not found. Double-check the 6 characters.`
        );
      } catch {
        setJoinError(
          lang === 'nl' ? 'Verbinding met server mislukt.' : 'Unable to reach match server.'
        );
      } finally {
        setBusy(false);
      }
    },
    [lang, profile, onClearInitialJoinCode, refreshLeagues]
  );

  // Auto-join deep-link ?join=CODE
  useEffect(() => {
    if (initialJoinCode && initialJoinCode.length === 6) {
      handleJoinByCode(initialJoinCode);
    }
  }, [initialJoinCode, handleJoinByCode]);

  const handleCreateMatch = async (mode: MultiplayerMode) => {
    setBusy(true);
    setJoinError(null);
    const config: MatchConfig = {
      gameSelection,
      roundCount,
      timerSeconds: mode === 'live' ? timerSeconds : 0,
      region,
    };
    try {
      const res = await fetch('/api/v1/matches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hostId: profile.userId,
          displayName: profile.displayName,
          avatarColor: profile.avatarColor,
          mode,
          config,
        }),
      });
      if (!res.ok) throw new Error('Failed');
      const created = (await res.json()) as MatchRecord;
      setRecentMatchCodes(addRecentMatchCode(created.joinCode));
      setActiveMatch(created);
      setAsyncRoundIdx(0);
      setAsyncRoundSubmitted(false);
      setRoundStartMs(Date.now());
    } catch {
      setJoinError(lang === 'nl' ? 'Kon wedstrijd niet aanmaken.' : 'Could not create match.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitMultiplayerRound = async (
    roundIndex: number,
    score: number,
    guessPayload: Record<string, unknown>
  ) => {
    if (!activeMatch) return;
    const timeTakenMs = Math.max(100, Date.now() - roundStartMs);

    if (activeMatch.mode === 'live' && wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: 'SUBMIT_ROUND',
          roundIndex,
          score,
          timeTakenMs,
          guessPayload,
        })
      );
      return;
    }

    const res = await fetch(`/api/v1/matches/${activeMatch.joinCode}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: profile.userId,
        displayName: profile.displayName,
        avatarColor: profile.avatarColor,
        roundIndex,
        score,
        timeTakenMs,
        guessPayload,
      }),
    });
    if (res.ok) {
      const updated = (await res.json()) as MatchRecord;
      setActiveMatch(updated);
      setAsyncRoundSubmitted(true);
    }
  };

  const handleCopyInvite = async (code: string) => {
    const url = `${window.location.origin}/?join=${code}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // ignore clipboard restriction
    }
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleCreateLeague = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leagueNameInput.trim()) return;
    setBusy(true);
    try {
      const res = await fetch('/api/v1/leagues', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: leagueNameInput.trim(),
          hostId: profile.userId,
          displayName: profile.displayName,
          avatarColor: profile.avatarColor,
        }),
      });
      if (res.ok) {
        const league = (await res.json()) as PrivateLeague;
        addSavedLeagueCode(league.inviteCode);
        setLeagueNameInput('');
        await syncDailyScoresToLeague(league.inviteCode);
        await refreshLeagues();
      }
    } finally {
      setBusy(false);
    }
  };

  const syncDailyScoresToLeague = async (code: string) => {
    const todayEntries = dailyProgress[today] ?? {};
    const scores: Record<string, number> = {};
    for (const [gId, entry] of Object.entries(todayEntries)) {
      if (entry.status === 'completed') scores[gId] = entry.score;
    }
    await fetch(`/api/v1/leagues/${code}/sync-score`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: profile.userId,
        displayName: profile.displayName,
        avatarColor: profile.avatarColor,
        date: today,
        scores,
      }),
    });
    await refreshLeagues();
  };

  const handleRegenerateCode = async () => {
    if (!activeMatch) return;
    const res = await fetch(`/api/v1/matches/${activeMatch.joinCode}/regenerate-code`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hostId: profile.userId }),
    });
    if (res.ok) {
      const updated = (await res.json()) as MatchRecord;
      setRecentMatchCodes(addRecentMatchCode(updated.joinCode));
      setActiveMatch(updated);
    }
  };

  const handleKick = async (targetUserId: string) => {
    if (!activeMatch) return;
    const res = await fetch(`/api/v1/matches/${activeMatch.joinCode}/kick`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hostId: profile.userId, targetUserId }),
    });
    if (res.ok) {
      setActiveMatch((await res.json()) as MatchRecord);
    }
  };

  // Compute sorted leaderboard for active match
  const sortedParticipants = useMemo(() => {
    if (!activeMatch) return [];
    return [...activeMatch.participants].sort((a, b) => b.totalScore - a.totalScore);
  }, [activeMatch]);

  // -------------------------------------------------------------------------
  // ACTIVE MATCH VIEW (ASYNC OR LIVE LOBBY)
  // -------------------------------------------------------------------------
  if (activeMatch) {
    const isHost = activeMatch.hostId === profile.userId;
    const activeRoundIndex =
      activeMatch.mode === 'live' ? activeMatch.currentRound : asyncRoundIdx;
    const activeRound = activeMatch.rounds[activeRoundIndex];
    const currentRoundSubs = activeMatch.submissions.filter(
      (s) => s.roundIndex === activeRoundIndex
    );
    const iSubmittedThisRound = currentRoundSubs.some((s) => s.userId === profile.userId);
    const myAllAsyncDone =
      activeMatch.mode === 'async' &&
      activeMatch.submissions.filter((s) => s.userId === profile.userId).length >=
        activeMatch.rounds.length;

    const showRevealVisual =
      (activeMatch.mode === 'live' && activeMatch.roundPhase === 'reveal') ||
      (activeMatch.mode === 'async' && (asyncRoundSubmitted || iSubmittedThisRound));

    return (
      <div className="mx-auto w-full max-w-[1140px] px-4 pb-16 pt-6 sm:px-6">
        {/* Room Header */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D4DCE6] bg-white p-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-[#526075]">
              <span>
                {activeMatch.mode === 'live' ? t.createLive : t.createAsync} ·{' '}
                {activeMatch.config.gameSelection === 'party_mix'
                  ? 'Party Mix'
                  : activeMatch.config.gameSelection}{' '}
                · {activeMatch.rounds.length} {lang === 'nl' ? 'rondes' : 'rounds'}
              </span>
              {activeMatch.mode === 'live' && (
                <span>
                  · {wsConnected ? 'WebSocket live' : 'Reconnecting...'}
                </span>
              )}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-3">
              <h1 className="font-mono text-2xl font-bold tracking-wider text-[#003082]">
                {activeMatch.joinCode}
              </h1>
              <button
                type="button"
                onClick={() => handleCopyInvite(activeMatch.joinCode)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-[#F7F8FA] px-3 text-xs font-semibold text-[#0F1B2D] hover:bg-[#EEF3FA]"
              >
                {copiedCode ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedCode ? t.copied : t.copyInviteLink}</span>
              </button>
              {isHost && activeMatch.status === 'waiting' && (
                <button
                  type="button"
                  onClick={handleRegenerateCode}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-white px-3 text-xs font-medium text-[#526075] hover:bg-[#F1F4F8]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>{lang === 'nl' ? 'Nieuwe code' : 'New code'}</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {liveSecondsLeft !== null && (
              <div className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFFBEB] px-3 py-2 font-mono text-sm font-bold text-[#B45309] tabular-nums border border-[#F5B700]">
                <Clock className="h-4 w-4" />
                <span>{liveSecondsLeft}s</span>
              </div>
            )}
            <button
              type="button"
              onClick={() => setActiveMatch(null)}
              className="h-10 rounded-lg border border-[#D4DCE6] bg-white px-4 text-sm font-medium text-[#0F1B2D] hover:bg-[#F1F4F8]"
            >
              {lang === 'nl' ? 'Verlaat kamer' : 'Leave Match'}
            </button>
          </div>
        </div>

        {/* LIVE WAITING ROOM */}
        {activeMatch.mode === 'live' && activeMatch.status === 'waiting' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-2xl border border-[#D4DCE6] bg-white p-6 lg:col-span-7">
              <h2 className="font-display text-xl font-bold text-[#0F1B2D]">{t.waitingRoom}</h2>
              <p className="mt-1 text-sm text-[#526075]">
                {lang === 'nl'
                  ? 'Deel de 6-tekencode of link met vrienden. Zodra iedereen er is, start de host de wedstrijd.'
                  : 'Share the 6-character code or link with friends. Once everyone joins, the host starts the match.'}
              </p>

              <div className="mt-5 space-y-2.5">
                {activeMatch.participants.map((p) => (
                  <div
                    key={p.userId}
                    className="flex items-center justify-between rounded-xl border border-[#E2E7EE] bg-[#F7F8FA] px-4 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold text-white"
                        style={{ backgroundColor: p.avatarColor }}
                      >
                        {p.displayName.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-[#0F1B2D]">
                          {p.displayName}
                          {p.userId === activeMatch.hostId ? ' (Host)' : ''}
                        </div>
                        <div className="text-xs text-[#64748B]">
                          {p.online ? 'Connected' : 'Offline'}
                        </div>
                      </div>
                    </div>

                    {isHost && p.userId !== profile.userId && (
                      <button
                        type="button"
                        onClick={() => handleKick(p.userId)}
                        className="inline-flex h-8 items-center gap-1 rounded-md border border-[#DCE3EC] bg-white px-2.5 text-xs font-medium text-[#B91C1C] hover:bg-[#FEF2F2]"
                      >
                        <UserX className="h-3.5 w-3.5" />
                        <span>Kick</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {isHost && (
                <div className="mt-6">
                  <button
                    type="button"
                    onClick={() => wsRef.current?.send(JSON.stringify({ type: 'START_MATCH' }))}
                    className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#003082] px-6 text-sm font-semibold text-white hover:bg-[#002366]"
                  >
                    <span>{t.startMatch}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-[#D4DCE6] bg-white p-6 lg:col-span-5">
              <h3 className="font-display text-base font-bold text-[#0F1B2D]">
                {lang === 'nl' ? 'Wedstrijdinstellingen' : 'Match Settings'}
              </h3>
              <dl className="mt-4 space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-[#64748B]">{lang === 'nl' ? 'Spelmodus' : 'Game'}</dt>
                  <dd className="font-semibold text-[#0F1B2D]">{activeMatch.config.gameSelection}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#64748B]">{lang === 'nl' ? 'Rondes' : 'Rounds'}</dt>
                  <dd className="font-mono font-semibold text-[#0F1B2D]">{activeMatch.config.roundCount}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#64748B]">Timer</dt>
                  <dd className="font-mono font-semibold text-[#0F1B2D]">
                    {activeMatch.config.timerSeconds === 0
                      ? 'Unlimited'
                      : `${activeMatch.config.timerSeconds}s`}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#64748B]">{lang === 'nl' ? 'Regio' : 'Region'}</dt>
                  <dd className="font-semibold text-[#0F1B2D]">{activeMatch.config.region}</dd>
                </div>
              </dl>
            </div>
          </div>
        )}

        {/* MATCH FINISHED OR ASYNC COMPLETED SCOREBOARD */}
        {(activeMatch.status === 'finished' || (myAllAsyncDone && !showRevealVisual)) && (
          <div className="rounded-2xl border border-[#D4DCE6] bg-white p-6">
            <h2 className="font-display text-2xl font-bold text-[#0F1B2D]">
              {lang === 'nl' ? 'Privé Scorebord' : 'Private Match Scoreboard'}
            </h2>
            <p className="mt-1 text-sm text-[#526075]">
              {lang === 'nl'
                ? 'Vrienden die de code openen spelen exact dezelfde rondes en verschijnen hier.'
                : 'Friends who open this code play the exact same seed rounds and appear here.'}
            </p>
            <div className="mt-5 space-y-2.5">
              {sortedParticipants.map((p, idx) => (
                <div
                  key={p.userId}
                  className="flex items-center justify-between rounded-xl border border-[#E2E7EE] bg-[#F7F8FA] px-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 font-mono text-sm font-bold text-[#64748B] tabular-nums">
                      #{idx + 1}
                    </span>
                    <div
                      className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white"
                      style={{ backgroundColor: p.avatarColor }}
                    >
                      {p.displayName.slice(0, 2).toUpperCase()}
                    </div>
                    <span className="font-semibold text-[#0F1B2D]">{p.displayName}</span>
                  </div>
                  <div className="flex items-center gap-4 font-mono text-sm tabular-nums">
                    <span className="text-xs text-[#64748B]">
                      {p.completedRounds}/{activeMatch.rounds.length}
                    </span>
                    <span className="font-bold text-[#003082]">{p.totalScore} pts</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ACTIVE ROUND PLAY + LIVE/ASYNC REVEAL */}
        {activeMatch.status === 'active' && activeRound && !myAllAsyncDone && (
          <div className="space-y-6">
            {/* Round presence strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCE3EC] bg-white px-5 py-3 text-sm">
              <span className="font-semibold text-[#0F1B2D]">
                {t.roundOf} {activeRoundIndex + 1} / {activeMatch.rounds.length} ·{' '}
                {activeRound.gameId}
              </span>
              <div className="flex flex-wrap items-center gap-3 text-xs">
                {activeMatch.participants.map((p) => {
                  const hasSub = currentRoundSubs.some((s) => s.userId === p.userId);
                  return (
                    <span key={p.userId} className="inline-flex items-center gap-1.5 font-medium text-[#334155]">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: p.avatarColor }}
                      />
                      <span>{p.displayName}</span>
                      {hasSub && <Check className="h-3.5 w-3.5 text-[#0D9488]" />}
                    </span>
                  );
                })}
              </div>
            </div>

            {!showRevealVisual ? (
              iSubmittedThisRound && activeMatch.mode === 'live' ? (
                <div className="rounded-2xl border border-[#D4DCE6] bg-white p-8 text-center">
                  <h3 className="font-display text-lg font-bold text-[#0F1B2D]">
                    {lang === 'nl' ? 'Antwoord ingediend!' : 'Answer locked in!'}
                  </h3>
                  <p className="mt-1 text-sm text-[#526075]">
                    {lang === 'nl'
                      ? 'Wachten op de andere spelers of het aflopen van de timer...'
                      : 'Waiting for other friends to submit or the round timer to finish...'}
                  </p>
                </div>
              ) : (
                <div key={`${activeMatch.joinCode}-${activeRoundIndex}`}>
                  {activeRound.gameId === 'spoordle' && (
                    <SpoordleGame
                      seed={activeRound.roundSeed}
                      modeLabel={`Match ${activeMatch.joinCode}`}
                      lang={lang}
                      colorblind={colorblind}
                      soundEnabled={soundEnabled}
                      onBack={() => setActiveMatch(null)}
                      singleRoundMode
                      onMultiplayerSubmit={(payload) =>
                        handleSubmitMultiplayerRound(activeRoundIndex, payload.score, payload)
                      }
                    />
                  )}
                  {activeRound.gameId === 'pinpointer' && (
                    <MapPinpointerGame
                      seed={activeRound.roundSeed}
                      modeLabel={`Match ${activeMatch.joinCode}`}
                      region={activeMatch.config.region}
                      lang={lang}
                      colorblind={colorblind}
                      soundEnabled={soundEnabled}
                      onBack={() => setActiveMatch(null)}
                      singleRoundMode
                      onMultiplayerSubmit={(payload) =>
                        handleSubmitMultiplayerRound(activeRoundIndex, payload.score, payload)
                      }
                    />
                  )}
                  {activeRound.gameId === 'silhouette' && (
                    <SilhouetteGame
                      seed={activeRound.roundSeed}
                      modeLabel={`Match ${activeMatch.joinCode}`}
                      region={activeMatch.config.region}
                      lang={lang}
                      colorblind={colorblind}
                      soundEnabled={soundEnabled}
                      onBack={() => setActiveMatch(null)}
                      singleRoundMode
                      onMultiplayerSubmit={(payload) =>
                        handleSubmitMultiplayerRound(activeRoundIndex, payload.score, payload)
                      }
                    />
                  )}
                  {activeRound.gameId === 'flagreveal' && (
                    <FlagRevealGame
                      seed={activeRound.roundSeed}
                      modeLabel={`Match ${activeMatch.joinCode}`}
                      region={activeMatch.config.region}
                      lang={lang}
                      colorblind={colorblind}
                      soundEnabled={soundEnabled}
                      onBack={() => setActiveMatch(null)}
                      singleRoundMode
                      onMultiplayerSubmit={(payload) =>
                        handleSubmitMultiplayerRound(activeRoundIndex, payload.score, payload)
                      }
                    />
                  )}
                </div>
              )
            ) : (
              /* MULTIPLAYER ROUND REVEAL VISUALS */
              <div className="space-y-5 rounded-2xl border border-[#D4DCE6] bg-white p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-display text-xl font-bold text-[#0F1B2D]">
                    {t.roundOf} {activeRoundIndex + 1} ·{' '}
                    {lang === 'nl' ? 'Uitslag' : 'Round Reveal'}
                  </h3>

                  {activeMatch.mode === 'live' && isHost && (
                    <button
                      type="button"
                      onClick={() => wsRef.current?.send(JSON.stringify({ type: 'NEXT_ROUND' }))}
                      className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#003082] px-5 text-sm font-semibold text-white hover:bg-[#002366]"
                    >
                      <span>
                        {activeRoundIndex + 1 >= activeMatch.rounds.length
                          ? t.finishGame
                          : t.nextRound}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}

                  {activeMatch.mode === 'async' && (
                    <button
                      type="button"
                      onClick={() => {
                        if (activeRoundIndex + 1 < activeMatch.rounds.length) {
                          setAsyncRoundIdx(activeRoundIndex + 1);
                          setAsyncRoundSubmitted(false);
                          setRoundStartMs(Date.now());
                        } else {
                          setAsyncRoundSubmitted(false);
                        }
                      }}
                      className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#003082] px-5 text-sm font-semibold text-white hover:bg-[#002366]"
                    >
                      <span>
                        {activeRoundIndex + 1 >= activeMatch.rounds.length
                          ? t.finishGame
                          : t.nextRound}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {activeRound.gameId === 'spoordle' && (
                  <SpoordleMultiAvatarReveal
                    roundSeed={activeRound.roundSeed}
                    submissions={currentRoundSubs}
                    lang={lang}
                  />
                )}

                {activeRound.gameId === 'pinpointer' && (
                  <PinpointerMultiPinReveal
                    roundSeed={activeRound.roundSeed}
                    region={activeMatch.config.region}
                    submissions={currentRoundSubs}
                    lang={lang}
                  />
                )}

                {/* Round leaderboard breakdown */}
                <div className="space-y-2">
                  {[...currentRoundSubs]
                    .sort((a, b) => b.score - a.score || a.timeTakenMs - b.timeTakenMs)
                    .map((sub, i) => (
                      <div
                        key={sub.userId}
                        className="flex items-center justify-between rounded-lg border border-[#E2E7EE] bg-[#F7F8FA] px-4 py-2.5 text-sm"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-xs text-[#64748B]">#{i + 1}</span>
                          <span
                            className="h-3 w-3 rounded-full"
                            style={{ backgroundColor: sub.avatarColor }}
                          />
                          <span className="font-semibold text-[#0F1B2D]">{sub.displayName}</span>
                        </div>
                        <div className="flex items-center gap-4 font-mono text-xs tabular-nums">
                          <span className="text-[#64748B]">
                            {(sub.timeTakenMs / 1000).toFixed(1)}s
                          </span>
                          <span className="font-bold text-[#003082]">+{sub.score} pts</span>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // FRIENDS HUB (CREATE / JOIN / PRIVATE DAILY LEAGUES)
  // -------------------------------------------------------------------------
  const last7Dates = Array.from({ length: 7 }, (_, i) => addDaysToDateString(today, -i));

  return (
    <div className="mx-auto w-full max-w-[1140px] px-4 pb-16 pt-8 sm:px-6">
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-[#E2E7EE] pb-6 md:flex-row md:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F1B2D]">
            {t.friendsTitle}
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#526075]">{t.friendsSubtitle}</p>
        </div>

        {/* Zero-Signup Guest Display Name Inline Form */}
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#D4DCE6] bg-white px-3.5 py-2.5">
          <div className="flex items-center gap-1.5">
            {AVATAR_COLORS.map((col) => (
              <button
                key={col}
                type="button"
                aria-label={`Select avatar color ${col}`}
                onClick={() => onUpdateProfile({ ...profile, avatarColor: col })}
                className={`h-5 w-5 rounded-full transition-transform ${
                  profile.avatarColor === col ? 'scale-110 ring-2 ring-[#0F1B2D] ring-offset-1' : ''
                }`}
                style={{ backgroundColor: col }}
              />
            ))}
          </div>
          <input
            type="text"
            aria-label={t.guestProfile}
            value={nameInput}
            maxLength={24}
            onChange={(e) => setNameInput(e.target.value)}
            onBlur={() => {
              const trimmed = nameInput.trim();
              if (trimmed && trimmed !== profile.displayName) {
                onUpdateProfile({ ...profile, displayName: trimmed });
              }
            }}
            className="h-9 w-36 rounded-md border border-[#D4DCE6] bg-[#F7F8FA] px-2.5 text-sm font-medium text-[#0F1B2D] focus:border-[#003082] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Quick Join by 6-Character Code */}
      <div className="mb-8 rounded-2xl border border-[#D4DCE6] bg-white p-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleJoinByCode(joinCodeInput);
          }}
          className="flex flex-col gap-3 sm:flex-row sm:items-end"
        >
          <div className="flex-1">
            <label htmlFor="join-code-input" className="mb-1.5 block text-xs font-semibold text-[#526075]">
              {t.joinCodeLabel}
            </label>
            <input
              id="join-code-input"
              type="text"
              maxLength={6}
              value={joinCodeInput}
              onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase().replace(/[^A-Z2-9]/g, ''))}
              placeholder="SPOOR7"
              className="h-11 w-full rounded-lg border border-[#D4DCE6] bg-[#F7F8FA] px-4 font-mono text-base font-bold tracking-[0.2em] text-[#0F1B2D] uppercase placeholder:tracking-normal placeholder:font-normal placeholder:text-[#94A3B8] focus:border-[#003082] focus:bg-white focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={busy || joinCodeInput.trim().length < 6}
            className="h-11 shrink-0 rounded-lg bg-[#003082] px-6 text-sm font-semibold text-white hover:bg-[#002366] disabled:opacity-45"
          >
            {t.joinButton}
          </button>
        </form>
        {joinError && (
          <p className="mt-2 text-xs font-medium text-[#B91C1C]" role="alert">
            {joinError}
          </p>
        )}
        {recentMatchCodes.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[#526075]">
            <span>{lang === 'nl' ? 'Recente kamers:' : 'Recent rooms:'}</span>
            {recentMatchCodes.slice(0, 4).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => handleJoinByCode(c)}
                className="font-mono font-semibold text-[#003082] underline underline-offset-2 hover:text-[#002366]"
              >
                {c}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Mode Switcher Tabs */}
      <div className="mb-6 inline-flex rounded-xl bg-[#E8EEF5] p-1">
        {(
          [
            { id: 'async', label: t.createAsync, icon: Users },
            { id: 'live', label: t.createLive, icon: Radio },
            { id: 'leagues', label: t.privateLeagues, icon: Trophy },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                active
                  ? 'bg-white text-[#003082] shadow-xs'
                  : 'text-[#526075] hover:text-[#0F1B2D]'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ASYNC OR LIVE HOST CONFIGURATOR */}
      {(subTab === 'async' || subTab === 'live') && (
        <div className="rounded-2xl border border-[#D4DCE6] bg-white p-6">
          <h2 className="font-display text-xl font-bold text-[#0F1B2D]">
            {subTab === 'live' ? t.createLive : t.createAsync}
          </h2>
          <p className="mt-1 text-sm text-[#526075]">
            {subTab === 'live'
              ? lang === 'nl'
                ? 'Speel gelijktijdig met vrienden tegen een gedeelde rondetimer via WebSockets.'
                : 'Play simultaneously with friends against a shared round countdown timer over WebSockets.'
              : lang === 'nl'
                ? 'Speel eerst zelf en deel daarna de link; vrienden spelen exact dezelfde rondes op hun eigen tempo.'
                : 'Play first and share your link; friends play the exact same rounds on their own schedule.'}
          </p>

          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="host-game-select" className="mb-1.5 block text-xs font-semibold text-[#526075]">
                {lang === 'nl' ? 'Spel of Mix' : 'Game or Mix'}
              </label>
              <select
                id="host-game-select"
                value={gameSelection}
                onChange={(e) => setGameSelection(e.target.value as MatchGameSelection)}
                className="h-11 w-full rounded-lg border border-[#D4DCE6] bg-[#F7F8FA] px-3 text-sm font-medium text-[#0F1B2D]"
              >
                <option value="spoordle">Spoor-dle (Dutch Rail)</option>
                <option value="party_mix">Party Mix (Spoor-dle + Pin + Silhouette + Flag)</option>
                <option value="pinpointer">Map Pinpointer</option>
                <option value="silhouette">Silhouette Guesser</option>
                <option value="flagreveal">Flag Reveal</option>
              </select>
            </div>

            <div>
              <label htmlFor="host-rounds-select" className="mb-1.5 block text-xs font-semibold text-[#526075]">
                {lang === 'nl' ? 'Aantal rondes' : 'Round Count'}
              </label>
              <select
                id="host-rounds-select"
                value={roundCount}
                onChange={(e) => setRoundCount(Number(e.target.value) as 3 | 5 | 10)}
                className="h-11 w-full rounded-lg border border-[#D4DCE6] bg-[#F7F8FA] px-3 text-sm font-medium text-[#0F1B2D]"
              >
                <option value={3}>3 rounds</option>
                <option value={5}>5 rounds</option>
                <option value={10}>10 rounds</option>
              </select>
            </div>

            <div>
              <label htmlFor="host-region-select" className="mb-1.5 block text-xs font-semibold text-[#526075]">
                {lang === 'nl' ? 'Regiofilter' : 'Region Filter'}
              </label>
              <select
                id="host-region-select"
                value={region}
                onChange={(e) => setRegion(e.target.value as RegionFilter)}
                className="h-11 w-full rounded-lg border border-[#D4DCE6] bg-[#F7F8FA] px-3 text-sm font-medium text-[#0F1B2D]"
              >
                <option value="World">World</option>
                <option value="Europe">Europe</option>
                <option value="Netherlands">Netherlands (Spoor-dle)</option>
              </select>
            </div>

            {subTab === 'live' && (
              <div>
                <label htmlFor="host-timer-select" className="mb-1.5 block text-xs font-semibold text-[#526075]">
                  {lang === 'nl' ? 'Rondetimer' : 'Round Timer'}
                </label>
                <select
                  id="host-timer-select"
                  value={timerSeconds}
                  onChange={(e) => setTimerSeconds(Number(e.target.value) as 0 | 15 | 30 | 60)}
                  className="h-11 w-full rounded-lg border border-[#D4DCE6] bg-[#F7F8FA] px-3 text-sm font-medium text-[#0F1B2D]"
                >
                  <option value={15}>15 seconds</option>
                  <option value={30}>30 seconds</option>
                  <option value={60}>60 seconds</option>
                  <option value={0}>Unlimited</option>
                </select>
              </div>
            )}
          </div>

          <div className="mt-6">
            <button
              type="button"
              disabled={busy}
              onClick={() => handleCreateMatch(subTab)}
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#003082] px-6 text-sm font-semibold text-white hover:bg-[#002366] disabled:opacity-45"
            >
              <span>{t.createMatch}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* PRIVATE DAILY LEAGUES */}
      {subTab === 'leagues' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#D4DCE6] bg-white p-6">
            <h2 className="font-display text-lg font-bold text-[#0F1B2D]">
              {lang === 'nl' ? 'Nieuwe Privé Dagcompetitie' : 'Create Private Daily League'}
            </h2>
            <form onSubmit={handleCreateLeague} className="mt-3 flex flex-col gap-3 sm:flex-row">
              <input
                type="text"
                value={leagueNameInput}
                maxLength={36}
                onChange={(e) => setLeagueNameInput(e.target.value)}
                placeholder={lang === 'nl' ? 'bijv. Utrecht Forensen' : 'e.g. Utrecht Commuters'}
                aria-label="League name"
                className="h-11 flex-1 rounded-lg border border-[#D4DCE6] bg-[#F7F8FA] px-4 text-sm text-[#0F1B2D] focus:border-[#003082] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={busy || !leagueNameInput.trim()}
                className="h-11 shrink-0 rounded-lg bg-[#003082] px-5 text-sm font-semibold text-white hover:bg-[#002366] disabled:opacity-45"
              >
                {lang === 'nl' ? 'Maak Competitie' : 'Create League'}
              </button>
            </form>
          </div>

          {leagues.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-8 text-center text-sm text-[#64748B]">
              {lang === 'nl'
                ? 'Nog geen privé-competities. Maak er een aan of voer een 6-tekencode hierboven in.'
                : 'No private daily leagues yet. Create a friend group above or join one with a 6-character code.'}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-end gap-2">
                <div className="inline-flex rounded-lg bg-[#E8EEF5] p-1 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setLeagueView('daily')}
                    className={`rounded-md px-3 py-1.5 ${
                      leagueView === 'daily' ? 'bg-white text-[#003082] shadow-xs' : 'text-[#526075]'
                    }`}
                  >
                    {lang === 'nl' ? 'Vandaag' : 'Today'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setLeagueView('weekly')}
                    className={`rounded-md px-3 py-1.5 ${
                      leagueView === 'weekly' ? 'bg-white text-[#003082] shadow-xs' : 'text-[#526075]'
                    }`}
                  >
                    {lang === 'nl' ? '7 Dagen' : '7-Day Total'}
                  </button>
                </div>
              </div>

              {leagues.map((league) => {
                const ranked = league.members
                  .map((m) => {
                    const score =
                      leagueView === 'daily'
                        ? Object.values(m.dailyScores[today] ?? {}).reduce((a, b) => a + b, 0)
                        : last7Dates.reduce(
                            (acc, d) =>
                              acc + Object.values(m.dailyScores[d] ?? {}).reduce((a, b) => a + b, 0),
                            0
                          );
                    return { ...m, computedScore: score };
                  })
                  .sort((a, b) => b.computedScore - a.computedScore);

                return (
                  <div
                    key={league.inviteCode}
                    className="rounded-2xl border border-[#D4DCE6] bg-white p-6"
                  >
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="font-display text-lg font-bold text-[#0F1B2D]">
                          {league.name}
                        </h3>
                        <p className="text-xs text-[#526075]">
                          Invite code:{' '}
                          <span className="font-mono font-bold text-[#003082]">
                            {league.inviteCode}
                          </span>{' '}
                          · {league.members.length}{' '}
                          {lang === 'nl' ? 'leden' : 'members'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => syncDailyScoresToLeague(league.inviteCode)}
                          className="h-9 rounded-lg border border-[#D4DCE6] bg-[#F7F8FA] px-3 text-xs font-semibold text-[#0F1B2D] hover:bg-[#EEF3FA]"
                        >
                          {lang === 'nl' ? 'Synchroniseer dagscores' : 'Sync Today’s Scores'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopyInvite(league.inviteCode)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-white px-3 text-xs font-semibold text-[#003082] hover:bg-[#F7F8FA]"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          <span>{lang === 'nl' ? 'Deel link' : 'Share Link'}</span>
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      {ranked.map((m, idx) => (
                        <div
                          key={m.userId}
                          className="flex items-center justify-between rounded-lg border border-[#E2E7EE] bg-[#F7F8FA] px-4 py-2.5 text-sm"
                        >
                          <div className="flex items-center gap-3">
                            <span className="w-5 font-mono text-xs font-bold text-[#64748B]">
                              #{idx + 1}
                            </span>
                            <span
                              className="flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold text-white"
                              style={{ backgroundColor: m.avatarColor }}
                            >
                              {m.displayName.slice(0, 2).toUpperCase()}
                            </span>
                            <span className="font-semibold text-[#0F1B2D]">{m.displayName}</span>
                          </div>
                          <span className="font-mono font-bold text-[#003082] tabular-nums">
                            {m.computedScore} pts
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
