import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Link2,
  Radio,
  Trophy,
  RefreshCw,
  UserX,
  ArrowRight,
  Clock,
  Eye,
} from 'lucide-react';
import { GAMES_CATALOG, Lang, UI_TEXT, getGameName } from '../data/i18n';
import { RegionFilter } from '../engine/gameLogic';
import {
  LIVE_SINGLE_ROUND_GAME_IDS,
  MULTIPLAYER_GAME_IDS,
  MatchConfig,
  MatchGameSelection,
  MatchRecord,
  MultiplayerGameId,
  MultiplayerMode,
  PrivateLeague,
  StaticFriendChallenge,
  decodeStaticChallenge,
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
import { PhysicalAtlasGame } from './games/PhysicalAtlasGame';
import { AntipodeGame } from './games/AntipodeGame';
import { ClimateDetectiveGame } from './games/ClimateDetectiveGame';
import { CoordDuelGame } from './games/CoordDuelGame';
import { NlWaterGame } from './games/NlWaterGame';
import {
  PinpointerMultiPinReveal,
  SpoordleMultiAvatarReveal,
} from './MultiplayerRevealVisuals';
import { StaticFriendChallengeRunner } from './StaticFriendChallengeRunner';

interface MultiplayerHubProps {
  lang: Lang;
  colorblind: boolean;
  soundEnabled: boolean;
  profile: PlayerProfile;
  onUpdateProfile: (next: PlayerProfile) => void;
  dailyProgress: DailyProgressMap;
  initialJoinCode?: string | null;
  onClearInitialJoinCode?: () => void;
  initialStaticChallengeToken?: string | null;
  onClearInitialStaticChallenge?: () => void;
}

function getSelectionLabel(sel: MatchGameSelection, lang: Lang, totalCount = 18): string {
  if (sel === 'party_mix') {
    return lang === 'nl'
      ? `Party Mix (alle ${totalCount} spellen)`
      : `Party Mix (all ${totalCount} games)`;
  }
  const meta = GAMES_CATALOG.find((g) => g.id === sel);
  return meta ? getGameName(meta, lang) : sel;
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
  initialStaticChallengeToken,
  onClearInitialStaticChallenge,
}) => {
  const t = UI_TEXT[lang];
  const [subTab, setSubTab] = useState<'static' | 'live' | 'leagues'>('static');

  // 100% Static 18-Game Challenge State
  const [staticSelection, setStaticSelection] = useState<MatchGameSelection>('party_mix');
  const [staticRoundCount, setStaticRoundCount] = useState<1 | 3 | 5>(3);
  const [staticRegion, setStaticRegion] = useState<RegionFilter>('World');
  const [activeStaticChallenge, setActiveStaticChallenge] = useState<StaticFriendChallenge | null>(
    () => (initialStaticChallengeToken ? decodeStaticChallenge(initialStaticChallengeToken) : null)
  );
  const [pasteChallengeInput, setPasteChallengeInput] = useState('');
  const [pasteChallengeError, setPasteChallengeError] = useState<string | null>(null);

  // Guest name editor
  const [nameInput, setNameInput] = useState(profile.displayName);

  // Join by code
  const [joinCodeInput, setJoinCodeInput] = useState(initialJoinCode ?? '');
  const [joinError, setJoinError] = useState<string | null>(null);
  const [matchActionError, setMatchActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Host Live Match Config
  const [gameSelection, setGameSelection] = useState<MatchGameSelection>('spoordle');
  const [roundCount, setRoundCount] = useState<3 | 5 | 10>(3);
  const [timerSeconds, setTimerSeconds] = useState<0 | 15 | 30 | 60>(30);
  const [region, setRegion] = useState<RegionFilter>('World');

  // Active Match (Live)
  const [activeMatch, setActiveMatch] = useState<MatchRecord | null>(null);
  const [asyncRoundIdx, setAsyncRoundIdx] = useState(0);
  const [asyncRoundSubmitted, setAsyncRoundSubmitted] = useState(false);
  const [asyncViewingScoreboard, setAsyncViewingScoreboard] = useState(false);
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

  // Keep nameInput synced if profile updates externally
  useEffect(() => {
    setNameInput(profile.displayName);
  }, [profile.displayName]);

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

  // Fetch latest match state over HTTP (reliable fallback when WS is proxied or on async scoreboard)
  const fetchMatchState = useCallback(async (joinCode: string) => {
    try {
      const res = await fetch(`/api/v1/matches/${joinCode}`);
      if (res.ok) {
        const latest = (await res.json()) as MatchRecord;
        setActiveMatch((prev) => {
          if (
            prev &&
            prev.joinCode === latest.joinCode &&
            (prev.currentRound !== latest.currentRound ||
              (prev.status === 'waiting' && latest.status === 'active'))
          ) {
            setRoundStartMs(Date.now());
          }
          return latest;
        });
      }
    } catch {
      // ignore transient network glitches
    }
  }, []);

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
      try {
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

        ws.onerror = () => {
          setWsConnected(false);
        };

        ws.onclose = () => {
          setWsConnected(false);
          if (!cancelled) {
            reconnectTimer = setTimeout(connect, 2500);
          }
        };
      } catch {
        setWsConnected(false);
      }
    };

    connect();
    return () => {
      cancelled = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, [activeMatch?.joinCode, activeMatch?.mode, profile.userId, profile.displayName, profile.avatarColor]);

  // Reliable HTTP polling fallback for Live rooms (2s) and Async Scoreboard (5s)
  useEffect(() => {
    if (!activeMatch) return;
    const shouldPollLive =
      activeMatch.mode === 'live' && activeMatch.status !== 'finished';
    const shouldPollAsyncBoard =
      activeMatch.mode === 'async' && asyncViewingScoreboard;

    if (!shouldPollLive && !shouldPollAsyncBoard) return;

    const intervalMs = shouldPollLive ? 2000 : 5000;
    const code = activeMatch.joinCode;
    const id = setInterval(() => {
      fetchMatchState(code);
    }, intervalMs);

    return () => clearInterval(id);
  }, [
    activeMatch?.joinCode,
    activeMatch?.mode,
    activeMatch?.status,
    asyncViewingScoreboard,
    fetchMatchState,
  ]);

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
      setMatchActionError(null);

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
          const allDone = match.mode === 'async' && myCompleted >= match.rounds.length;
          setAsyncRoundIdx(Math.min(myCompleted, Math.max(0, match.rounds.length - 1)));
          setAsyncRoundSubmitted(false);
          setAsyncViewingScoreboard(allDone);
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
    setMatchActionError(null);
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
      setAsyncViewingScoreboard(false);
      setRoundStartMs(Date.now());
    } catch {
      setJoinError(lang === 'nl' ? 'Kon wedstrijd niet aanmaken.' : 'Could not create match.');
    } finally {
      setBusy(false);
    }
  };

  // Always submit via reliable HTTP endpoint (server saves, triggers reveal if all submitted, and broadcasts to WS)
  const handleSubmitMultiplayerRound = async (
    roundIndex: number,
    score: number,
    guessPayload: Record<string, unknown>
  ) => {
    if (!activeMatch) return;
    setMatchActionError(null);
    const timeTakenMs = Math.max(100, Date.now() - roundStartMs);

    try {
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
      if (!res.ok) throw new Error('Submit failed');
      const updated = (await res.json()) as MatchRecord;
      setActiveMatch(updated);
      if (updated.mode === 'async') {
        setAsyncRoundSubmitted(true);
      }
    } catch {
      setMatchActionError(
        lang === 'nl'
          ? 'Kon antwoord niet versturen. Probeer het opnieuw.'
          : 'Could not submit answer. Please try again.'
      );
    }
  };

  const handleStartLiveMatch = async () => {
    if (!activeMatch) return;
    setBusy(true);
    setMatchActionError(null);
    try {
      const res = await fetch(`/api/v1/matches/${activeMatch.joinCode}/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hostId: profile.userId }),
      });
      if (!res.ok) throw new Error('Start failed');
      const updated = (await res.json()) as MatchRecord;
      setActiveMatch(updated);
      setRoundStartMs(Date.now());
    } catch {
      setMatchActionError(
        lang === 'nl' ? 'Kon live wedstrijd niet starten.' : 'Could not start live match.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleNextLiveRound = async () => {
    if (!activeMatch) return;
    setBusy(true);
    setMatchActionError(null);
    try {
      const res = await fetch(`/api/v1/matches/${activeMatch.joinCode}/next`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hostId: profile.userId }),
      });
      if (!res.ok) throw new Error('Next round failed');
      const updated = (await res.json()) as MatchRecord;
      setActiveMatch(updated);
      setRoundStartMs(Date.now());
    } catch {
      setMatchActionError(
        lang === 'nl' ? 'Kon niet naar volgende ronde.' : 'Could not advance to next round.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleForceReveal = async () => {
    if (!activeMatch) return;
    setBusy(true);
    setMatchActionError(null);
    try {
      const res = await fetch(`/api/v1/matches/${activeMatch.joinCode}/reveal`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hostId: profile.userId }),
      });
      if (res.ok) {
        setActiveMatch((await res.json()) as MatchRecord);
      }
    } finally {
      setBusy(false);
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

  // Sync incoming static challenge token from URL (?challenge=...)
  useEffect(() => {
    if (initialStaticChallengeToken) {
      const parsed = decodeStaticChallenge(initialStaticChallengeToken);
      if (parsed) {
        setActiveStaticChallenge(parsed);
        onClearInitialStaticChallenge?.();
      }
    }
  }, [initialStaticChallengeToken, onClearInitialStaticChallenge]);

  const handleStartNewStaticChallenge = () => {
    const seed = `dg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    setActiveStaticChallenge({
      v: 1,
      seed,
      gameSelection: staticSelection,
      roundCount: staticRoundCount,
      region: staticRegion,
      hostName: profile.displayName,
      hostColor: profile.avatarColor,
    });
  };

  const handleOpenPastedChallenge = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = pasteChallengeInput.trim();
    if (!raw) return;
    let token = raw;
    try {
      if (raw.includes('challenge=')) {
        const u = new URL(raw.startsWith('http') ? raw : `https://dailyglobe.nl/${raw}`);
        token = u.searchParams.get('challenge') || raw;
      }
    } catch {
      // treat raw as token
    }
    const decoded = decodeStaticChallenge(token);
    if (!decoded) {
      setPasteChallengeError(
        lang === 'nl'
          ? 'Ongeldige uitdagingslink of code. Plak de volledige link van je vriend.'
          : 'Invalid challenge link or token. Paste the full link from your friend.'
      );
      return;
    }
    setPasteChallengeError(null);
    setPasteChallengeInput('');
    setActiveStaticChallenge(decoded);
  };

  // Compute sorted leaderboard for active match
  const sortedParticipants = useMemo(() => {
    if (!activeMatch) return [];
    return [...activeMatch.participants].sort((a, b) => b.totalScore - a.totalScore);
  }, [activeMatch]);

  // -------------------------------------------------------------------------
  // ACTIVE 100% STATIC 18-GAME FRIEND CHALLENGE
  // -------------------------------------------------------------------------
  if (activeStaticChallenge) {
    return (
      <StaticFriendChallengeRunner
        challenge={activeStaticChallenge}
        lang={lang}
        colorblind={colorblind}
        soundEnabled={soundEnabled}
        profile={profile}
        onExit={() => setActiveStaticChallenge(null)}
      />
    );
  }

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
    const showScoreboard =
      activeMatch.status === 'finished' ||
      (activeMatch.mode === 'async' && asyncViewingScoreboard);

    const showRevealVisual =
      (activeMatch.mode === 'live' && activeMatch.roundPhase === 'reveal') ||
      (activeMatch.mode === 'async' && (asyncRoundSubmitted || iSubmittedThisRound));

    const roundGameName = activeRound
      ? getSelectionLabel(activeRound.gameId, lang)
      : '';

    const revealAnswerLabel = currentRoundSubs.find((s) => s.guessPayload.label)?.guessPayload.label;

    return (
      <div className="mx-auto w-full max-w-[1140px] px-4 pb-16 pt-6 sm:px-6">
        {/* Room Header */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D4DCE6] bg-white p-5 dark:border-[#243248] dark:bg-[#111B2E]">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#526075] dark:text-[#94A3B8]">
              <span>
                {activeMatch.mode === 'live' ? t.createLive : t.createAsync} ·{' '}
                {getSelectionLabel(activeMatch.config.gameSelection, lang)} ·{' '}
                {activeMatch.rounds.length} {lang === 'nl' ? 'rondes' : 'rounds'}
              </span>
              {activeMatch.mode === 'live' && (
                <span className="inline-flex items-center gap-1 font-semibold text-[#0D9488] dark:text-[#2DD4BF]">
                  ·{' '}
                  {wsConnected
                    ? lang === 'nl'
                      ? 'Realtime verbonden'
                      : 'Realtime connected'
                    : lang === 'nl'
                      ? 'Live sync actief'
                      : 'Live sync active'}
                </span>
              )}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-3">
              <h1
                data-testid="active-room-code"
                className="font-mono text-2xl font-bold tracking-wider text-[#003082] dark:text-[#FFC917]"
              >
                {activeMatch.joinCode}
              </h1>
              <button
                type="button"
                onClick={() => handleCopyInvite(activeMatch.joinCode)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-[#F7F8FA] px-3 text-xs font-semibold text-[#0F1B2D] hover:bg-[#EEF3FA] dark:border-[#243248] dark:bg-[#162238] dark:text-[#E2E8F0] dark:hover:bg-[#1E2E4A]"
              >
                {copiedCode ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedCode ? t.copied : t.copyInviteLink}</span>
              </button>
              {isHost && activeMatch.status === 'waiting' && (
                <button
                  type="button"
                  onClick={handleRegenerateCode}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-white px-3 text-xs font-medium text-[#526075] hover:bg-[#F1F4F8] dark:border-[#243248] dark:bg-[#111B2E] dark:text-[#94A3B8] dark:hover:bg-[#162238]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>{lang === 'nl' ? 'Nieuwe code' : 'New code'}</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {liveSecondsLeft !== null && (
              <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#F5B700] bg-[#FFFBEB] px-3 py-2 font-mono text-sm font-bold text-[#B45309] tabular-nums dark:bg-[#2A2210] dark:text-[#FFC917]">
                <Clock className="h-4 w-4" />
                <span>{liveSecondsLeft}s</span>
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                setActiveMatch(null);
                setAsyncViewingScoreboard(false);
                setAsyncRoundSubmitted(false);
                setMatchActionError(null);
              }}
              className="h-10 rounded-lg border border-[#D4DCE6] bg-white px-4 text-sm font-medium text-[#0F1B2D] hover:bg-[#F1F4F8] dark:border-[#243248] dark:bg-[#162238] dark:text-[#E2E8F0] dark:hover:bg-[#1E2E4A]"
            >
              {lang === 'nl' ? 'Verlaat kamer' : 'Leave Match'}
            </button>
          </div>
        </div>

        {matchActionError && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs font-semibold text-[#B91C1C] dark:border-[#7F1D1D] dark:bg-[#2D1418] dark:text-[#FCA5A5]"
          >
            {matchActionError}
          </div>
        )}

        {/* LIVE WAITING ROOM */}
        {activeMatch.mode === 'live' && activeMatch.status === 'waiting' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-2xl border border-[#D4DCE6] bg-white p-6 lg:col-span-7 dark:border-[#243248] dark:bg-[#111B2E]">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-xl font-bold text-[#0F1B2D] dark:text-[#F1F5F9]">
                  {t.waitingRoom}
                </h2>
                <button
                  type="button"
                  onClick={() => fetchMatchState(activeMatch.joinCode)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#D4DCE6] px-2.5 text-xs font-medium text-[#526075] hover:bg-[#F1F4F8] dark:border-[#243248] dark:text-[#94A3B8] dark:hover:bg-[#162238]"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>{lang === 'nl' ? 'Vernieuw' : 'Refresh'}</span>
                </button>
              </div>
              <p className="mt-1 text-sm text-[#526075] dark:text-[#94A3B8]">
                {lang === 'nl'
                  ? 'Deel de 6-tekencode of link met vrienden. Zodra iedereen er is, start de host de wedstrijd.'
                  : 'Share the 6-character code or link with friends. Once everyone joins, the host starts the match.'}
              </p>

              <div className="mt-5 space-y-2.5">
                {activeMatch.participants.map((p) => (
                  <div
                    key={p.userId}
                    className="flex items-center justify-between rounded-xl border border-[#E2E7EE] bg-[#F7F8FA] px-4 py-3 dark:border-[#243248] dark:bg-[#162238]"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold text-white"
                        style={{ backgroundColor: p.avatarColor }}
                      >
                        {p.displayName.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-[#0F1B2D] dark:text-[#F1F5F9]">
                          {p.displayName}
                          {p.userId === activeMatch.hostId ? ' (Host)' : ''}
                        </div>
                        <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                          {p.online
                            ? lang === 'nl'
                              ? 'Verbonden'
                              : 'Connected'
                            : lang === 'nl'
                              ? 'In lobby'
                              : 'In lobby'}
                        </div>
                      </div>
                    </div>

                    {isHost && p.userId !== profile.userId && (
                      <button
                        type="button"
                        onClick={() => handleKick(p.userId)}
                        className="inline-flex h-8 items-center gap-1 rounded-md border border-[#DCE3EC] bg-white px-2.5 text-xs font-medium text-[#B91C1C] hover:bg-[#FEF2F2] dark:border-[#243248] dark:bg-[#111B2E] dark:text-[#F87171] dark:hover:bg-[#2D1418]"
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
                    disabled={busy}
                    onClick={handleStartLiveMatch}
                    data-testid="start-live-match-btn"
                    className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#003082] px-6 text-sm font-semibold text-white hover:bg-[#002366] disabled:opacity-50 dark:bg-[#FFC917] dark:text-[#0F1B2D] dark:hover:bg-[#eab60e]"
                  >
                    <span>{t.startMatch}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-[#D4DCE6] bg-white p-6 lg:col-span-5 dark:border-[#243248] dark:bg-[#111B2E]">
              <h3 className="font-display text-base font-bold text-[#0F1B2D] dark:text-[#F1F5F9]">
                {lang === 'nl' ? 'Wedstrijdinstellingen' : 'Match Settings'}
              </h3>
              <dl className="mt-4 space-y-2.5 text-sm">
                <div className="flex justify-between gap-2">
                  <dt className="text-[#64748B] dark:text-[#94A3B8]">
                    {lang === 'nl' ? 'Spelmodus' : 'Game'}
                  </dt>
                  <dd className="font-semibold text-[#0F1B2D] dark:text-[#F1F5F9]">
                    {getSelectionLabel(activeMatch.config.gameSelection, lang)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#64748B] dark:text-[#94A3B8]">
                    {lang === 'nl' ? 'Rondes' : 'Rounds'}
                  </dt>
                  <dd className="font-mono font-semibold text-[#0F1B2D] dark:text-[#F1F5F9]">
                    {activeMatch.config.roundCount}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#64748B] dark:text-[#94A3B8]">Timer</dt>
                  <dd className="font-mono font-semibold text-[#0F1B2D] dark:text-[#F1F5F9]">
                    {activeMatch.config.timerSeconds === 0
                      ? lang === 'nl'
                        ? 'Onbeperkt'
                        : 'Unlimited'
                      : `${activeMatch.config.timerSeconds}s`}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#64748B] dark:text-[#94A3B8]">
                    {lang === 'nl' ? 'Regio' : 'Region'}
                  </dt>
                  <dd className="font-semibold text-[#0F1B2D] dark:text-[#F1F5F9]">
                    {activeMatch.config.region === 'World'
                      ? lang === 'nl'
                        ? 'Wereldwijd'
                        : 'World'
                      : activeMatch.config.region === 'Europe'
                        ? lang === 'nl'
                          ? 'Europa'
                          : 'Europe'
                        : lang === 'nl'
                          ? 'Nederland'
                          : 'Netherlands'}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        )}

        {/* MATCH FINISHED OR ASYNC COMPLETED SCOREBOARD */}
        {showScoreboard && (
          <div
            data-testid="private-match-scoreboard"
            className="rounded-2xl border border-[#D4DCE6] bg-white p-6 dark:border-[#243248] dark:bg-[#111B2E]"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#0F1B2D] dark:text-[#F1F5F9]">
                  {lang === 'nl' ? 'Privé Scorebord' : 'Private Match Scoreboard'}
                </h2>
                <p className="mt-1 text-sm text-[#526075] dark:text-[#94A3B8]">
                  {lang === 'nl'
                    ? 'Vrienden die de code openen spelen exact dezelfde rondes en verschijnen hier.'
                    : 'Friends who open this code play the exact same seed rounds and appear here.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => fetchMatchState(activeMatch.joinCode)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-[#F7F8FA] px-3 text-xs font-semibold text-[#0F1B2D] hover:bg-[#EEF3FA] dark:border-[#243248] dark:bg-[#162238] dark:text-[#E2E8F0] dark:hover:bg-[#1E2E4A]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>{lang === 'nl' ? 'Ververs scores' : 'Refresh Scores'}</span>
              </button>
            </div>

            <div className="mt-5 space-y-2.5">
              {sortedParticipants.map((p, idx) => (
                <div
                  key={p.userId}
                  className="flex items-center justify-between rounded-xl border border-[#E2E7EE] bg-[#F7F8FA] px-4 py-3 dark:border-[#243248] dark:bg-[#162238]"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 font-mono text-sm font-bold text-[#64748B] tabular-nums dark:text-[#94A3B8]">
                      #{idx + 1}
                    </span>
                    <div
                      className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white"
                      style={{ backgroundColor: p.avatarColor }}
                    >
                      {p.displayName.slice(0, 2).toUpperCase()}
                    </div>
                    <span className="font-semibold text-[#0F1B2D] dark:text-[#F1F5F9]">
                      {p.displayName}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 font-mono text-sm tabular-nums">
                    <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {p.completedRounds}/{activeMatch.rounds.length}
                    </span>
                    <span className="font-bold text-[#003082] dark:text-[#FFC917]">
                      {p.totalScore} pts
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ACTIVE ROUND PLAY + LIVE/ASYNC REVEAL */}
        {activeMatch.status === 'active' && activeRound && !showScoreboard && (
          <div className="space-y-6">
            {/* Round presence strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCE3EC] bg-white px-5 py-3 text-sm dark:border-[#243248] dark:bg-[#111B2E]">
              <span className="font-semibold text-[#0F1B2D] dark:text-[#F1F5F9]">
                {t.roundOf} {activeRoundIndex + 1} / {activeMatch.rounds.length} · {roundGameName}
              </span>
              <div className="flex flex-wrap items-center gap-3 text-xs">
                {activeMatch.participants.map((p) => {
                  const hasSub = currentRoundSubs.some((s) => s.userId === p.userId);
                  return (
                    <span
                      key={p.userId}
                      className="inline-flex items-center gap-1.5 font-medium text-[#334155] dark:text-[#CBD5E1]"
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: p.avatarColor }}
                      />
                      <span>{p.displayName}</span>
                      {hasSub && <Check className="h-3.5 w-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />}
                    </span>
                  );
                })}
              </div>
            </div>

            {!showRevealVisual ? (
              iSubmittedThisRound && activeMatch.mode === 'live' ? (
                <div className="rounded-2xl border border-[#D4DCE6] bg-white p-8 text-center dark:border-[#243248] dark:bg-[#111B2E]">
                  <h3 className="font-display text-lg font-bold text-[#0F1B2D] dark:text-[#F1F5F9]">
                    {lang === 'nl' ? 'Antwoord ingediend!' : 'Answer locked in!'}
                  </h3>
                  <p className="mt-1 text-sm text-[#526075] dark:text-[#94A3B8]">
                    {lang === 'nl'
                      ? 'Wachten op de andere spelers of het aflopen van de timer...'
                      : 'Waiting for other friends to submit or the round timer to finish...'}
                  </p>
                  {isHost && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleForceReveal}
                      className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg border border-[#D4DCE6] bg-[#F7F8FA] px-4 text-xs font-semibold text-[#003082] hover:bg-[#EEF3FA] dark:border-[#243248] dark:bg-[#162238] dark:text-[#FFC917] dark:hover:bg-[#1E2E4A]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>{lang === 'nl' ? 'Toon uitslag nu' : 'Reveal Results Now'}</span>
                    </button>
                  )}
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
                  {activeRound.gameId === 'physicalatlas' && (
                    <PhysicalAtlasGame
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
                  {activeRound.gameId === 'antipode' && (
                    <AntipodeGame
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
                  {activeRound.gameId === 'climatedetective' && (
                    <ClimateDetectiveGame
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
                  {activeRound.gameId === 'coordduel' && (
                    <CoordDuelGame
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
                  {activeRound.gameId === 'nlwater' && (
                    <NlWaterGame
                      seed={activeRound.roundSeed}
                      modeLabel={`Match ${activeMatch.joinCode}`}
                      lang={lang}
                      colorblind={colorblind}
                      soundEnabled={soundEnabled}
                      onBack={() => setActiveMatch(null)}
                      singleRoundMode
                      onMultiplayerSubmit={(score, detail) =>
                        handleSubmitMultiplayerRound(activeRoundIndex, score, {
                          label: detail,
                        })
                      }
                    />
                  )}
                </div>
              )
            ) : (
              /* MULTIPLAYER ROUND REVEAL VISUALS */
              <div
                data-testid="multiplayer-round-reveal"
                className="space-y-5 rounded-2xl border border-[#D4DCE6] bg-white p-6 dark:border-[#243248] dark:bg-[#111B2E]"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-xl font-bold text-[#0F1B2D] dark:text-[#F1F5F9]">
                      {t.roundOf} {activeRoundIndex + 1} ·{' '}
                      {lang === 'nl' ? 'Uitslag' : 'Round Reveal'}
                    </h3>
                    {revealAnswerLabel && (
                      <p className="mt-0.5 text-xs font-medium text-[#526075] dark:text-[#94A3B8]">
                        {lang === 'nl' ? 'Juiste antwoord:' : 'Correct answer:'}{' '}
                        <strong className="text-[#003082] dark:text-[#FFC917]">
                          {revealAnswerLabel}
                        </strong>
                      </p>
                    )}
                  </div>

                  {activeMatch.mode === 'live' && isHost && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleNextLiveRound}
                      data-testid="live-next-round-btn"
                      className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#003082] px-5 text-sm font-semibold text-white hover:bg-[#002366] disabled:opacity-50 dark:bg-[#FFC917] dark:text-[#0F1B2D] dark:hover:bg-[#eab60e]"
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
                      data-testid="async-next-round-btn"
                      onClick={() => {
                        if (activeRoundIndex + 1 < activeMatch.rounds.length) {
                          setAsyncRoundIdx(activeRoundIndex + 1);
                          setAsyncRoundSubmitted(false);
                          setRoundStartMs(Date.now());
                        } else {
                          setAsyncRoundSubmitted(false);
                          setAsyncViewingScoreboard(true);
                          fetchMatchState(activeMatch.joinCode);
                        }
                      }}
                      className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#003082] px-5 text-sm font-semibold text-white hover:bg-[#002366] dark:bg-[#FFC917] dark:text-[#0F1B2D] dark:hover:bg-[#eab60e]"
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

                {(activeRound.gameId === 'pinpointer' ||
                  activeRound.gameId === 'physicalatlas' ||
                  activeRound.gameId === 'antipode') && (
                  <PinpointerMultiPinReveal
                    roundSeed={activeRound.roundSeed}
                    region={activeMatch.config.region}
                    submissions={currentRoundSubs}
                    lang={lang}
                    variant={activeRound.gameId}
                  />
                )}

                {/* Round leaderboard breakdown */}
                <div className="space-y-2">
                  {[...currentRoundSubs]
                    .sort((a, b) => b.score - a.score || a.timeTakenMs - b.timeTakenMs)
                    .map((sub, i) => (
                      <div
                        key={sub.userId}
                        className="flex items-center justify-between rounded-lg border border-[#E2E7EE] bg-[#F7F8FA] px-4 py-2.5 text-sm dark:border-[#243248] dark:bg-[#162238]"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-xs text-[#64748B] dark:text-[#94A3B8]">
                            #{i + 1}
                          </span>
                          <span
                            className="h-3 w-3 rounded-full"
                            style={{ backgroundColor: sub.avatarColor }}
                          />
                          <span className="font-semibold text-[#0F1B2D] dark:text-[#F1F5F9]">
                            {sub.displayName}
                          </span>
                          {typeof sub.guessPayload.distanceKm === 'number' && (
                            <span className="font-mono text-xs text-[#64748B] tabular-nums dark:text-[#94A3B8]">
                              ({sub.guessPayload.distanceKm.toLocaleString()} km)
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-4 font-mono text-xs tabular-nums">
                          <span className="text-[#64748B] dark:text-[#94A3B8]">
                            {(sub.timeTakenMs / 1000).toFixed(1)}s
                          </span>
                          <span className="font-bold text-[#003082] dark:text-[#FFC917]">
                            +{sub.score} pts
                          </span>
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
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-[#E2E7EE] pb-6 md:flex-row md:items-end dark:border-[#243248]">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F1B2D] dark:text-[#F1F5F9]">
            {t.friendsTitle}
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#526075] dark:text-[#94A3B8]">
            {t.friendsSubtitle}
          </p>
        </div>

        {/* Zero-Signup Guest Display Name Inline Form */}
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#D4DCE6] bg-white px-3.5 py-2.5 dark:border-[#243248] dark:bg-[#111B2E]">
          <div className="flex items-center gap-1.5">
            {AVATAR_COLORS.map((col) => (
              <button
                key={col}
                type="button"
                aria-label={`Select avatar color ${col}`}
                onClick={() => onUpdateProfile({ ...profile, avatarColor: col })}
                className={`h-5 w-5 rounded-full transition-transform ${
                  profile.avatarColor === col
                    ? 'scale-110 ring-2 ring-[#0F1B2D] ring-offset-1 dark:ring-[#FFC917] dark:ring-offset-[#111B2E]'
                    : ''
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
            className="h-9 w-36 rounded-md border border-[#D4DCE6] bg-[#F7F8FA] px-2.5 text-sm font-medium text-[#0F1B2D] focus:border-[#003082] focus:bg-white focus:outline-none dark:border-[#243248] dark:bg-[#162238] dark:text-[#F1F5F9] dark:focus:border-[#FFC917]"
          />
        </div>
      </div>

      {/* Quick Join by 6-Character Code */}
      <div className="mb-8 rounded-2xl border border-[#D4DCE6] bg-white p-5 dark:border-[#243248] dark:bg-[#111B2E]">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleJoinByCode(joinCodeInput);
          }}
          className="flex flex-col gap-3 sm:flex-row sm:items-end"
        >
          <div className="flex-1">
            <label
              htmlFor="join-code-input"
              className="mb-1.5 block text-xs font-semibold text-[#526075] dark:text-[#94A3B8]"
            >
              {t.joinCodeLabel}
            </label>
            <input
              id="join-code-input"
              type="text"
              maxLength={6}
              value={joinCodeInput}
              onChange={(e) =>
                setJoinCodeInput(e.target.value.toUpperCase().replace(/[^A-Z2-9]/g, ''))
              }
              placeholder="GEO7X2"
              className="h-11 w-full rounded-lg border border-[#D4DCE6] bg-[#F7F8FA] px-4 font-mono text-base font-bold tracking-[0.2em] text-[#0F1B2D] uppercase placeholder:font-normal placeholder:tracking-normal placeholder:text-[#94A3B8] focus:border-[#003082] focus:bg-white focus:outline-none dark:border-[#243248] dark:bg-[#162238] dark:text-[#F1F5F9] dark:focus:border-[#FFC917]"
            />
          </div>
          <button
            type="submit"
            disabled={busy || joinCodeInput.trim().length < 6}
            className="h-11 shrink-0 rounded-lg bg-[#003082] px-6 text-sm font-semibold text-white hover:bg-[#002366] disabled:opacity-45 dark:bg-[#FFC917] dark:text-[#0F1B2D] dark:hover:bg-[#eab60e]"
          >
            {t.joinButton}
          </button>
        </form>
        {joinError && (
          <p className="mt-2 text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5]" role="alert">
            {joinError}
          </p>
        )}
        {recentMatchCodes.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[#526075] dark:text-[#94A3B8]">
            <span>{lang === 'nl' ? 'Recente kamers:' : 'Recent rooms:'}</span>
            {recentMatchCodes.slice(0, 4).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => handleJoinByCode(c)}
                className="font-mono font-semibold text-[#003082] underline underline-offset-2 hover:text-[#002366] dark:text-[#FFC917] dark:hover:text-[#fde047]"
              >
                {c}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Mode Switcher Tabs */}
      <div className="mb-6 inline-flex flex-wrap rounded-xl bg-[#E8EEF5] p-1 dark:bg-[#162238]">
        {(
          [
            {
              id: 'static',
              label:
                lang === 'nl'
                  ? 'Uitdagingslink (Alle 18 spellen)'
                  : 'Challenge Link (All 18 Games)',
              icon: Link2,
            },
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
              data-testid={`friends-tab-${tab.id}`}
              onClick={() => setSubTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors ${
                active
                  ? 'bg-white text-[#003082] shadow-xs dark:bg-[#003082] dark:text-[#FFC917]'
                  : 'text-[#526075] hover:text-[#0F1B2D] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9]'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 100% STATIC 18-GAME FRIEND CHALLENGE CONFIGURATOR */}
      {subTab === 'static' && (
        <div
          data-testid="static-challenge-configurator"
          className="space-y-6"
        >
          <div className="rounded-2xl border border-[#D4DCE6] bg-white p-6 dark:border-[#243248] dark:bg-[#111B2E]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-[#0F1B2D] dark:text-[#F1F5F9]">
                {lang === 'nl'
                  ? 'Daag vrienden uit — Alle 18 spellen (100% statisch)'
                  : 'Challenge Friends — All 18 Games (100% Static)'}
              </h2>
              <span className="rounded-md bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-bold text-[#047857] dark:bg-[#0D2A29] dark:text-[#5EEAD4]">
                {lang === 'nl' ? 'Zonder server of account' : 'No server or login required'}
              </span>
            </div>
            <p className="mt-1 text-sm text-[#526075] dark:text-[#94A3B8]">
              {lang === 'nl'
                ? 'Kies één van de 18 spellen of Party Mix, speel eerst jouw rondes en deel de gegenereerde link. Je vriend speelt exact dezelfde puzzels en ziet direct wie wint.'
                : 'Pick any of the 18 games or Party Mix, play your rounds first, and share the generated link. Your friend plays the exact same seeded puzzles and sees the head-to-head winner.'}
            </p>

            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="static-game-select"
                  className="mb-1.5 block text-xs font-semibold text-[#526075] dark:text-[#94A3B8]"
                >
                  {lang === 'nl' ? 'Spel of Mix (alle 18 spellen)' : 'Game or Mix (all 18 games)'}
                </label>
                <select
                  id="static-game-select"
                  value={staticSelection}
                  onChange={(e) => setStaticSelection(e.target.value as MatchGameSelection)}
                  className="h-11 w-full rounded-lg border border-[#D4DCE6] bg-[#F7F8FA] px-3 text-sm font-medium text-[#0F1B2D] dark:border-[#243248] dark:bg-[#162238] dark:text-[#F1F5F9]"
                >
                  <option value="party_mix">
                    {getSelectionLabel('party_mix', lang, MULTIPLAYER_GAME_IDS.length)}
                  </option>
                  {MULTIPLAYER_GAME_IDS.map((gid) => (
                    <option key={gid} value={gid}>
                      {getSelectionLabel(gid, lang)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="static-rounds-select"
                  className="mb-1.5 block text-xs font-semibold text-[#526075] dark:text-[#94A3B8]"
                >
                  {lang === 'nl' ? 'Aantal spellen / rondes' : 'Games / Rounds'}
                </label>
                <select
                  id="static-rounds-select"
                  value={staticRoundCount}
                  onChange={(e) => setStaticRoundCount(Number(e.target.value) as 1 | 3 | 5)}
                  className="h-11 w-full rounded-lg border border-[#D4DCE6] bg-[#F7F8FA] px-3 text-sm font-medium text-[#0F1B2D] dark:border-[#243248] dark:bg-[#162238] dark:text-[#F1F5F9]"
                >
                  <option value={1}>{lang === 'nl' ? '1 spel (snel duel)' : '1 game (quick duel)'}</option>
                  <option value={3}>{lang === 'nl' ? '3 spellen' : '3 games'}</option>
                  <option value={5}>{lang === 'nl' ? '5 spellen (mini-toernooi)' : '5 games (mini tournament)'}</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="static-region-select"
                  className="mb-1.5 block text-xs font-semibold text-[#526075] dark:text-[#94A3B8]"
                >
                  {lang === 'nl' ? 'Regiofilter' : 'Region Filter'}
                </label>
                <select
                  id="static-region-select"
                  value={staticRegion}
                  onChange={(e) => setStaticRegion(e.target.value as RegionFilter)}
                  className="h-11 w-full rounded-lg border border-[#D4DCE6] bg-[#F7F8FA] px-3 text-sm font-medium text-[#0F1B2D] dark:border-[#243248] dark:bg-[#162238] dark:text-[#F1F5F9]"
                >
                  <option value="World">{lang === 'nl' ? 'Wereldwijd' : 'World'}</option>
                  <option value="Europe">{lang === 'nl' ? 'Europa' : 'Europe'}</option>
                  <option value="Netherlands">{lang === 'nl' ? 'Nederland' : 'Netherlands'}</option>
                </select>
              </div>
            </div>

            <div className="mt-6">
              <button
                type="button"
                data-testid="start-static-challenge-btn"
                onClick={handleStartNewStaticChallenge}
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#003082] px-6 text-sm font-semibold text-white hover:bg-[#002366] dark:bg-[#FFC917] dark:text-[#0F1B2D] dark:hover:bg-[#eab60e]"
              >
                <span>
                  {lang === 'nl' ? 'Start vriendenuitdaging' : 'Start Friend Challenge'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Open Received Static Challenge Link */}
          <div className="rounded-2xl border border-[#D4DCE6] bg-white p-5 dark:border-[#243248] dark:bg-[#111B2E]">
            <form onSubmit={handleOpenPastedChallenge} className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label
                  htmlFor="paste-static-challenge"
                  className="mb-1.5 block text-xs font-semibold text-[#526075] dark:text-[#94A3B8]"
                >
                  {lang === 'nl'
                    ? 'Uitdagingslink ontvangen? Plak de link of code hier'
                    : 'Received a challenge link? Paste link or token here'}
                </label>
                <input
                  id="paste-static-challenge"
                  type="text"
                  value={pasteChallengeInput}
                  onChange={(e) => setPasteChallengeInput(e.target.value)}
                  placeholder="https://dailyglobe.nl/vrienden?challenge=..."
                  className="h-11 w-full rounded-lg border border-[#D4DCE6] bg-[#F7F8FA] px-3.5 text-sm text-[#0F1B2D] focus:border-[#003082] focus:bg-white focus:outline-none dark:border-[#243248] dark:bg-[#162238] dark:text-[#F1F5F9]"
                />
              </div>
              <button
                type="submit"
                disabled={!pasteChallengeInput.trim()}
                className="h-11 shrink-0 rounded-lg border border-[#003082] bg-white px-5 text-sm font-semibold text-[#003082] hover:bg-[#EEF3FA] disabled:opacity-45 dark:border-[#60A5FA] dark:bg-[#151F32] dark:text-[#93C5FD]"
              >
                {lang === 'nl' ? 'Open uitdaging' : 'Open Challenge'}
              </button>
            </form>
            {pasteChallengeError && (
              <p className="mt-2 text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5]" role="alert">
                {pasteChallengeError}
              </p>
            )}
          </div>
        </div>
      )}

      {/* LIVE HOST CONFIGURATOR */}
      {subTab === 'live' && (
        <div className="rounded-2xl border border-[#D4DCE6] bg-white p-6 dark:border-[#243248] dark:bg-[#111B2E]">
          <h2 className="font-display text-xl font-bold text-[#0F1B2D] dark:text-[#F1F5F9]">
            {t.createLive}
          </h2>
          <p className="mt-1 text-sm text-[#526075] dark:text-[#94A3B8]">
            {lang === 'nl'
              ? 'Speel gelijktijdig met vrienden tegen een gedeelde rondetimer (vereist een live-server; gebruik anders de statische Uitdagingslink hiernaast).'
              : 'Play simultaneously against a shared round countdown timer (requires a live server; otherwise use the 100% static Challenge Link tab).'}
          </p>

          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="host-game-select"
                className="mb-1.5 block text-xs font-semibold text-[#526075] dark:text-[#94A3B8]"
              >
                {lang === 'nl'
                  ? `Spel of Mix (${LIVE_SINGLE_ROUND_GAME_IDS.length} live spellen)`
                  : `Game or Mix (${LIVE_SINGLE_ROUND_GAME_IDS.length} live games)`}
              </label>
              <select
                id="host-game-select"
                value={gameSelection}
                onChange={(e) => setGameSelection(e.target.value as MatchGameSelection)}
                className="h-11 w-full rounded-lg border border-[#D4DCE6] bg-[#F7F8FA] px-3 text-sm font-medium text-[#0F1B2D] dark:border-[#243248] dark:bg-[#162238] dark:text-[#F1F5F9]"
              >
                <option value="party_mix">
                  {getSelectionLabel('party_mix', lang, LIVE_SINGLE_ROUND_GAME_IDS.length)}
                </option>
                {LIVE_SINGLE_ROUND_GAME_IDS.map((gid: MultiplayerGameId) => (
                  <option key={gid} value={gid}>
                    {getSelectionLabel(gid, lang)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="host-rounds-select"
                className="mb-1.5 block text-xs font-semibold text-[#526075] dark:text-[#94A3B8]"
              >
                {lang === 'nl' ? 'Aantal rondes' : 'Round Count'}
              </label>
              <select
                id="host-rounds-select"
                value={roundCount}
                onChange={(e) => setRoundCount(Number(e.target.value) as 3 | 5 | 10)}
                className="h-11 w-full rounded-lg border border-[#D4DCE6] bg-[#F7F8FA] px-3 text-sm font-medium text-[#0F1B2D] dark:border-[#243248] dark:bg-[#162238] dark:text-[#F1F5F9]"
              >
                <option value={3}>{lang === 'nl' ? '3 rondes' : '3 rounds'}</option>
                <option value={5}>{lang === 'nl' ? '5 rondes' : '5 rounds'}</option>
                <option value={10}>{lang === 'nl' ? '10 rondes' : '10 rounds'}</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="host-region-select"
                className="mb-1.5 block text-xs font-semibold text-[#526075] dark:text-[#94A3B8]"
              >
                {lang === 'nl' ? 'Regiofilter' : 'Region Filter'}
              </label>
              <select
                id="host-region-select"
                value={region}
                onChange={(e) => setRegion(e.target.value as RegionFilter)}
                className="h-11 w-full rounded-lg border border-[#D4DCE6] bg-[#F7F8FA] px-3 text-sm font-medium text-[#0F1B2D] dark:border-[#243248] dark:bg-[#162238] dark:text-[#F1F5F9]"
              >
                <option value="World">{lang === 'nl' ? 'Wereldwijd' : 'World'}</option>
                <option value="Europe">{lang === 'nl' ? 'Europa' : 'Europe'}</option>
                <option value="Netherlands">
                  {lang === 'nl' ? 'Nederland (Spoor-dle / NL Wateren)' : 'Netherlands'}
                </option>
              </select>
            </div>

            <div>
              <label
                htmlFor="host-timer-select"
                className="mb-1.5 block text-xs font-semibold text-[#526075] dark:text-[#94A3B8]"
              >
                {lang === 'nl' ? 'Rondetimer' : 'Round Timer'}
              </label>
              <select
                id="host-timer-select"
                value={timerSeconds}
                onChange={(e) => setTimerSeconds(Number(e.target.value) as 0 | 15 | 30 | 60)}
                className="h-11 w-full rounded-lg border border-[#D4DCE6] bg-[#F7F8FA] px-3 text-sm font-medium text-[#0F1B2D] dark:border-[#243248] dark:bg-[#162238] dark:text-[#F1F5F9]"
              >
                <option value={15}>{lang === 'nl' ? '15 seconden' : '15 seconds'}</option>
                <option value={30}>{lang === 'nl' ? '30 seconden' : '30 seconds'}</option>
                <option value={60}>{lang === 'nl' ? '60 seconden' : '60 seconds'}</option>
                <option value={0}>{lang === 'nl' ? 'Onbeperkt' : 'Unlimited'}</option>
              </select>
            </div>
          </div>

          <div className="mt-6">
            <button
              type="button"
              disabled={busy}
              data-testid="create-match-btn"
              onClick={() => handleCreateMatch('live')}
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#003082] px-6 text-sm font-semibold text-white hover:bg-[#002366] disabled:opacity-45 dark:bg-[#FFC917] dark:text-[#0F1B2D] dark:hover:bg-[#eab60e]"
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
          <div className="rounded-2xl border border-[#D4DCE6] bg-white p-6 dark:border-[#243248] dark:bg-[#111B2E]">
            <h2 className="font-display text-lg font-bold text-[#0F1B2D] dark:text-[#F1F5F9]">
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
                className="h-11 flex-1 rounded-lg border border-[#D4DCE6] bg-[#F7F8FA] px-4 text-sm text-[#0F1B2D] focus:border-[#003082] focus:bg-white focus:outline-none dark:border-[#243248] dark:bg-[#162238] dark:text-[#F1F5F9] dark:focus:border-[#FFC917]"
              />
              <button
                type="submit"
                disabled={busy || !leagueNameInput.trim()}
                className="h-11 shrink-0 rounded-lg bg-[#003082] px-5 text-sm font-semibold text-white hover:bg-[#002366] disabled:opacity-45 dark:bg-[#FFC917] dark:text-[#0F1B2D] dark:hover:bg-[#eab60e]"
              >
                {lang === 'nl' ? 'Maak Competitie' : 'Create League'}
              </button>
            </form>
          </div>

          {leagues.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-8 text-center text-sm text-[#64748B] dark:border-[#243248] dark:bg-[#111B2E] dark:text-[#94A3B8]">
              {lang === 'nl'
                ? 'Nog geen privé-competities. Maak er een aan of voer een 6-tekencode hierboven in.'
                : 'No private daily leagues yet. Create a friend group above or join one with a 6-character code.'}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-end gap-2">
                <div className="inline-flex rounded-lg bg-[#E8EEF5] p-1 text-xs font-semibold dark:bg-[#162238]">
                  <button
                    type="button"
                    onClick={() => setLeagueView('daily')}
                    className={`rounded-md px-3 py-1.5 ${
                      leagueView === 'daily'
                        ? 'bg-white text-[#003082] shadow-xs dark:bg-[#003082] dark:text-[#FFC917]'
                        : 'text-[#526075] dark:text-[#94A3B8]'
                    }`}
                  >
                    {lang === 'nl' ? 'Vandaag' : 'Today'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setLeagueView('weekly')}
                    className={`rounded-md px-3 py-1.5 ${
                      leagueView === 'weekly'
                        ? 'bg-white text-[#003082] shadow-xs dark:bg-[#003082] dark:text-[#FFC917]'
                        : 'text-[#526075] dark:text-[#94A3B8]'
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
                    className="rounded-2xl border border-[#D4DCE6] bg-white p-6 dark:border-[#243248] dark:bg-[#111B2E]"
                  >
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="font-display text-lg font-bold text-[#0F1B2D] dark:text-[#F1F5F9]">
                          {league.name}
                        </h3>
                        <p className="text-xs text-[#526075] dark:text-[#94A3B8]">
                          {lang === 'nl' ? 'Uitnodigingscode:' : 'Invite code:'}{' '}
                          <span className="font-mono font-bold text-[#003082] dark:text-[#FFC917]">
                            {league.inviteCode}
                          </span>{' '}
                          · {league.members.length} {lang === 'nl' ? 'leden' : 'members'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => syncDailyScoresToLeague(league.inviteCode)}
                          className="h-9 rounded-lg border border-[#D4DCE6] bg-[#F7F8FA] px-3 text-xs font-semibold text-[#0F1B2D] hover:bg-[#EEF3FA] dark:border-[#243248] dark:bg-[#162238] dark:text-[#E2E8F0] dark:hover:bg-[#1E2E4A]"
                        >
                          {lang === 'nl' ? 'Synchroniseer dagscores' : 'Sync Today’s Scores'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopyInvite(league.inviteCode)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-white px-3 text-xs font-semibold text-[#003082] hover:bg-[#F7F8FA] dark:border-[#243248] dark:bg-[#162238] dark:text-[#FFC917] dark:hover:bg-[#1E2E4A]"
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
                          className="flex items-center justify-between rounded-lg border border-[#E2E7EE] bg-[#F7F8FA] px-4 py-2.5 text-sm dark:border-[#243248] dark:bg-[#162238]"
                        >
                          <div className="flex items-center gap-3">
                            <span className="w-5 font-mono text-xs font-bold text-[#64748B] dark:text-[#94A3B8]">
                              #{idx + 1}
                            </span>
                            <span
                              className="flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold text-white"
                              style={{ backgroundColor: m.avatarColor }}
                            >
                              {m.displayName.slice(0, 2).toUpperCase()}
                            </span>
                            <span className="font-semibold text-[#0F1B2D] dark:text-[#F1F5F9]">
                              {m.displayName}
                            </span>
                          </div>
                          <span className="font-mono font-bold text-[#003082] tabular-nums dark:text-[#FFC917]">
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
