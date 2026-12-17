import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Download,
  Flame,
  Link2,
  ListMusic,
  QrCode,
  RefreshCw,
  Share2,
  Sparkles,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import { GAMES_CATALOG, GameId, Lang, getGameName } from '../data/i18n';
import { DAILY_GAME_MAX_SCORE, RegionFilter, normalizeDailyScore } from '../engine/hubHelpers';
import {
  ChallengeParticipantEntry,
  CustomPlaylistChallenge,
  MAX_GROUP_CHAIN_ENTRIES,
  StaticFriendChallenge,
  appendChallengeEntry,
  buildChallengeInviteMessage,
  buildCustomPlaylistRounds,
  buildCustomPlaylistUrl,
  buildStaticChallengeRounds,
  buildStaticChallengeUrl,
  getChallengeDisplayTitle,
  getChallengeEntries,
} from '../engine/multiplayerTypes';
import { recordPlaylistCompleted } from '../engine/progressionLogic';
import { ChallengeOutcome, recordChallengeHistory } from '../utils/challengeHistory';
import { PlayerProfile } from '../utils/storage';
import { downloadOrShareScoreCardPng } from '../utils/scoreCardPng';
import { canNativeShareText, copyTextToClipboard, shareTextNatively } from '../utils/shareUtils';
import { useGameHotkeys } from '../hooks/useGameHotkeys';
import { ChallengeShareModal, ChallengeShareModalPayload } from './ChallengeShareModal';
import { GameSessionProvider } from './GameSessionContext';

// Lazy-load all 20 games on demand so static challenges & playlists stay lightweight
const SpoordleGame = lazy(() =>
  import('./games/SpoordleGame').then((m) => ({ default: m.SpoordleGame }))
);
const SilhouetteGame = lazy(() =>
  import('./games/SilhouetteGame').then((m) => ({ default: m.SilhouetteGame }))
);
const HeatMapGame = lazy(() =>
  import('./games/HeatMapGame').then((m) => ({ default: m.HeatMapGame }))
);
const BorderRouteGame = lazy(() =>
  import('./games/BorderRouteGame').then((m) => ({ default: m.BorderRouteGame }))
);
const FlagRevealGame = lazy(() =>
  import('./games/FlagRevealGame').then((m) => ({ default: m.FlagRevealGame }))
);
const MapPinpointerGame = lazy(() =>
  import('./games/MapPinpointerGame').then((m) => ({ default: m.MapPinpointerGame }))
);
const GeoGridGame = lazy(() =>
  import('./games/GeoGridGame').then((m) => ({ default: m.GeoGridGame }))
);
const CapitalDeductionGame = lazy(() =>
  import('./games/CapitalDeductionGame').then((m) => ({ default: m.CapitalDeductionGame }))
);
const HigherLowerGame = lazy(() =>
  import('./games/HigherLowerGame').then((m) => ({ default: m.HigherLowerGame }))
);
const NeighborRushGame = lazy(() =>
  import('./games/NeighborRushGame').then((m) => ({ default: m.NeighborRushGame }))
);
const DistanceDuelGame = lazy(() =>
  import('./games/DistanceDuelGame').then((m) => ({ default: m.DistanceDuelGame }))
);
const CapitalSprintGame = lazy(() =>
  import('./games/CapitalSprintGame').then((m) => ({ default: m.CapitalSprintGame }))
);
const StationPinpointerGame = lazy(() =>
  import('./games/StationPinpointerGame').then((m) => ({ default: m.StationPinpointerGame }))
);
const CoordDuelGame = lazy(() =>
  import('./games/CoordDuelGame').then((m) => ({ default: m.CoordDuelGame }))
);
const ClimateDetectiveGame = lazy(() =>
  import('./games/ClimateDetectiveGame').then((m) => ({ default: m.ClimateDetectiveGame }))
);
const PhysicalAtlasGame = lazy(() =>
  import('./games/PhysicalAtlasGame').then((m) => ({ default: m.PhysicalAtlasGame }))
);
const AntipodeGame = lazy(() =>
  import('./games/AntipodeGame').then((m) => ({ default: m.AntipodeGame }))
);
const NlWaterGame = lazy(() =>
  import('./games/NlWaterGame').then((m) => ({ default: m.NlWaterGame }))
);
const NlProvincesGame = lazy(() =>
  import('./games/NlProvincesGame').then((m) => ({ default: m.NlProvincesGame }))
);
const WorldLandmarksGame = lazy(() =>
  import('./games/WorldLandmarksGame').then((m) => ({ default: m.WorldLandmarksGame }))
);

interface StaticFriendChallengeRunnerProps {
  challenge?: StaticFriendChallenge | null;
  playlist?: CustomPlaylistChallenge | null;
  lang: Lang;
  colorblind: boolean;
  soundEnabled: boolean;
  profile: PlayerProfile;
  onUpdateProfile?: (next: PlayerProfile) => void;
  onStartRematch?: () => void;
  onPlaylistCompleted?: () => void;
  onHistoryRecorded?: () => void;
  onExit: () => void;
}

interface PlayedChallengeRound {
  gameId: GameId;
  score: number;
  maxScore: number;
}

function getGameRegion(gameId: GameId, defaultRegion: RegionFilter): RegionFilter {
  if (
    gameId === 'spoordle' ||
    gameId === 'stationpinpointer' ||
    gameId === 'nlwater' ||
    gameId === 'nlprovinces'
  ) {
    return 'Netherlands';
  }
  return defaultRegion;
}

function getRegionLabel(region: RegionFilter, lang: Lang): string {
  if (lang === 'en') return region;
  if (region === 'Europe') return 'Europa';
  if (region === 'Netherlands') return 'Nederland';
  return 'Wereld';
}

export const StaticFriendChallengeRunner: React.FC<StaticFriendChallengeRunnerProps> = ({
  challenge,
  playlist,
  lang,
  colorblind,
  soundEnabled,
  profile,
  onUpdateProfile,
  onStartRematch,
  onPlaylistCompleted,
  onHistoryRecorded,
  onExit,
}) => {
  const isPlaylist = Boolean(playlist);
  const seed = playlist?.seed ?? challenge?.seed ?? 'dg-default';
  const region: RegionFilter = playlist?.region ?? challenge?.region ?? 'World';
  const hardMode = Boolean(playlist?.hardMode ?? challenge?.hardMode);

  const incomingEntries = useMemo<ChallengeParticipantEntry[]>(() => {
    if (playlist) return getChallengeEntries(playlist);
    if (challenge) return getChallengeEntries(challenge);
    return [];
  }, [playlist, challenge]);

  const primaryOpponent = incomingEntries[0] ?? null;
  const hostName = primaryOpponent?.name ?? playlist?.hostName ?? challenge?.hostName ?? 'Host';
  const hostColor = primaryOpponent?.color ?? playlist?.hostColor ?? challenge?.hostColor ?? '#003082';
  const hostScore = primaryOpponent?.score;
  const hostMaxScore = primaryOpponent?.maxScore;
  const hostRoundScores = primaryOpponent?.roundScores;

  const isIncomingChallenge = incomingEntries.length > 0;
  const isIncomingGroupChain = incomingEntries.length >= 2;

  const rounds = useMemo(() => {
    if (playlist) return buildCustomPlaylistRounds(playlist);
    if (challenge) {
      return buildStaticChallengeRounds(
        challenge.seed,
        challenge.gameSelection,
        challenge.roundCount,
        Boolean(challenge.exactSeed)
      );
    }
    return [];
  }, [playlist, challenge]);

  const [introAccepted, setIntroAccepted] = useState(!isIncomingChallenge);
  const [guestNameDraft, setGuestNameDraft] = useState(profile.displayName);
  const [roundIdx, setRoundIdx] = useState(0);
  const [playedRounds, setPlayedRounds] = useState<PlayedChallengeRound[]>([]);
  const [roundCompleted, setRoundCompleted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [copiedKey, setCopiedKey] = useState<'single' | 'group' | null>(null);
  const [qrModalPayload, setQrModalPayload] = useState<ChallengeShareModalPayload | null>(null);
  const recordedPlaylistRef = useRef(false);
  const recordedHistoryRef = useRef(false);

  useEffect(() => {
    setGuestNameDraft(profile.displayName);
  }, [profile.displayName]);

  useEffect(() => {
    setRoundIdx(0);
    setPlayedRounds([]);
    setRoundCompleted(false);
    setFinished(false);
    setIntroAccepted(!isIncomingChallenge);
    setQrModalPayload(null);
    recordedPlaylistRef.current = false;
    recordedHistoryRef.current = false;
  }, [seed, isIncomingChallenge]);

  const activeRound = rounds[roundIdx];

  const myTotalScore = playedRounds.reduce((s, r) => s + r.score, 0);
  const myMaxScore = playedRounds.reduce((s, r) => s + r.maxScore, 0);

  const runTitle = playlist
    ? playlist.title
    : challenge
      ? getChallengeDisplayTitle(challenge.gameSelection, lang)
      : '';

  const effectivePlayerName = useMemo(() => {
    const base = profile.displayName.trim() || 'Explorer';
    if (!isIncomingChallenge) return base;
    const existing = new Set(incomingEntries.map((e) => e.name.trim().toLowerCase()));
    if (!existing.has(base.toLowerCase())) return base;
    let suffix = 2;
    while (existing.has(`${base} (${suffix})`.toLowerCase())) {
      suffix += 1;
    }
    return `${base} (${suffix})`;
  }, [profile.displayName, isIncomingChallenge, incomingEntries]);

  const myEntry = useMemo<ChallengeParticipantEntry>(
    () => ({
      name: effectivePlayerName,
      color: profile.avatarColor,
      score: myTotalScore,
      maxScore: Math.max(1, myMaxScore),
      roundScores: playedRounds.map((r) => r.score),
    }),
    [effectivePlayerName, profile.avatarColor, myTotalScore, myMaxScore, playedRounds]
  );

  // Full ranked group leaderboard (appends player to incoming entries, sorted descending, <= 8)
  const groupLeaderboard = useMemo(
    () => appendChallengeEntry(incomingEntries, myEntry, MAX_GROUP_CHAIN_ENTRIES),
    [incomingEntries, myEntry]
  );

  const buildUrlForEntries = (entries: ChallengeParticipantEntry[]): string => {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://dailyglobe.nl';
    const top = entries[0] ?? myEntry;
    if (playlist) {
      const nextPlaylist: CustomPlaylistChallenge = {
        ...playlist,
        v: 4,
        hostName: top.name,
        hostColor: top.color,
        hostScore: top.score,
        hostMaxScore: top.maxScore,
        hostRoundScores: top.roundScores,
        entries,
      };
      return buildCustomPlaylistUrl(nextPlaylist, origin);
    }
    if (challenge) {
      const nextChallenge: StaticFriendChallenge = {
        ...challenge,
        v: 3,
        hostName: top.name,
        hostColor: top.color,
        hostScore: top.score,
        hostMaxScore: top.maxScore,
        hostRoundScores: top.roundScores,
        entries,
      };
      return buildStaticChallengeUrl(nextChallenge, origin);
    }
    return origin;
  };

  // Single-player / 1v1 share URL (just my score) vs Group Chain URL (all friends <= 8)
  const soloShareUrl = useMemo(
    () => buildUrlForEntries([myEntry]),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [playlist, challenge, myEntry]
  );

  const groupShareUrl = useMemo(
    () => buildUrlForEntries(groupLeaderboard),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [playlist, challenge, groupLeaderboard]
  );

  // Persist completed challenge/duel into local Challenge History & Rivals once
  useEffect(() => {
    if (!finished || recordedHistoryRef.current || playedRounds.length === 0) return;
    recordedHistoryRef.current = true;

    const otherOpponents = incomingEntries;

    let outcome: ChallengeOutcome = 'host';
    if (otherOpponents.length > 0) {
      const topOppScore = Math.max(...otherOpponents.map((o) => o.score));
      outcome = myTotalScore > topOppScore ? 'win' : myTotalScore < topOppScore ? 'loss' : 'tie';
    }

    const bestShareUrl = otherOpponents.length > 0 ? groupShareUrl : soloShareUrl;
    recordChallengeHistory({
      id: `${isPlaylist ? 'pl' : 'ch'}:${seed}:${Date.now().toString(36)}`,
      createdAt: Date.now(),
      kind: isPlaylist ? 'playlist' : 'challenge',
      title: runTitle,
      seed,
      selection: challenge?.gameSelection,
      roundCount: challenge?.roundCount,
      games: playlist?.games,
      region,
      hardMode,
      myScore: myTotalScore,
      myMaxScore,
      opponents: otherOpponents.map((o) => ({
        name: o.name,
        color: o.color,
        score: o.score,
      })),
      outcome,
      shareUrl: bestShareUrl,
    });
    onHistoryRecorded?.();
  }, [
    finished,
    playedRounds.length,
    profile.displayName,
    incomingEntries,
    myTotalScore,
    myMaxScore,
    groupShareUrl,
    soloShareUrl,
    isPlaylist,
    seed,
    runTitle,
    challenge?.gameSelection,
    challenge?.roundCount,
    playlist?.games,
    region,
    hardMode,
    onHistoryRecorded,
  ]);

  const shouldNormalizeTo1000 =
    isPlaylist || challenge?.gameSelection === 'party_mix' || rounds.length > 1;

  const handleRoundComplete = (score: number, maxScore: number) => {
    const storedScore = shouldNormalizeTo1000 ? normalizeDailyScore(score, maxScore) : score;
    const storedMax = shouldNormalizeTo1000 ? DAILY_GAME_MAX_SCORE : maxScore;
    setPlayedRounds((prev) => {
      if (prev.length > roundIdx) return prev;
      return [...prev, { gameId: activeRound.gameId, score: storedScore, maxScore: storedMax }];
    });
    setRoundCompleted(true);
    if (roundIdx + 1 >= rounds.length && isPlaylist && !recordedPlaylistRef.current) {
      recordedPlaylistRef.current = true;
      recordPlaylistCompleted();
      onPlaylistCompleted?.();
    }
  };

  const handleAdvanceRound = () => {
    if (roundIdx + 1 >= rounds.length) {
      setFinished(true);
      return;
    }
    setRoundIdx((i) => i + 1);
    setRoundCompleted(false);
  };

  useGameHotkeys({
    enabled: roundCompleted && !finished,
    onEnter: handleAdvanceRound,
  });

  const copyInviteFor = async (mode: 'single' | 'group') => {
    const url = mode === 'group' ? groupShareUrl : soloShareUrl;
    const msg = buildChallengeInviteMessage({
      title: runTitle,
      shareUrl: url,
      lang,
      score: myTotalScore,
      maxScore: myMaxScore,
      hardMode,
      groupCount: mode === 'group' ? groupLeaderboard.length : 1,
    });
    const ok = await copyTextToClipboard(msg);
    if (ok) {
      setCopiedKey(mode);
      setTimeout(() => setCopiedKey(null), 2200);
    }
  };

  const openQrFor = (mode: 'single' | 'group', defaultClassroomMode = false) => {
    const url = mode === 'group' ? groupShareUrl : soloShareUrl;
    const locale = lang === 'nl' ? 'nl-NL' : 'en-US';
    const inviteMessage = buildChallengeInviteMessage({
      title: runTitle,
      shareUrl: url,
      lang,
      score: myTotalScore,
      maxScore: myMaxScore,
      hardMode,
      groupCount: mode === 'group' ? groupLeaderboard.length : 1,
    });
    setQrModalPayload({
      title: runTitle,
      subtitle: `${rounds.length} ${rounds.length === 1 ? (lang === 'nl' ? 'spel' : 'game') : (lang === 'nl' ? 'spellen' : 'games')} · ${getRegionLabel(region, lang)}`,
      shareUrl: url,
      inviteMessage,
      lang,
      hardMode,
      groupCount: mode === 'group' ? groupLeaderboard.length : undefined,
      scoreLabel: `${effectivePlayerName}: ${myTotalScore.toLocaleString(locale)} / ${myMaxScore.toLocaleString(locale)} ${lang === 'nl' ? 'pt' : 'pts'}`,
      defaultClassroomMode,
    });
  };

  const handleNativeShare = async (mode: 'single' | 'group') => {
    const url = mode === 'group' ? groupShareUrl : soloShareUrl;
    const text = buildChallengeInviteMessage({
      title: runTitle,
      shareUrl: url,
      lang,
      score: myTotalScore,
      maxScore: myMaxScore,
      hardMode,
      groupCount: mode === 'group' ? groupLeaderboard.length : 1,
    });
    const status = await shareTextNatively({ title: `${runTitle} · dailyglobe.nl`, text });
    if (status === 'unsupported') {
      await copyInviteFor(mode);
    }
  };

  // Pre-flight Incoming Challenge Intro Card (1-on-1 Duel OR Group Chain Preview)
  if (!introAccepted && isIncomingChallenge && !finished) {
    const locale = lang === 'nl' ? 'nl-NL' : 'en-US';
    const acceptAndStart = () => {
      const trimmed = guestNameDraft.trim();
      if (trimmed && trimmed !== profile.displayName && onUpdateProfile) {
        onUpdateProfile({ ...profile, displayName: trimmed });
      }
      setIntroAccepted(true);
    };

    return (
      <div className="mx-auto w-full max-w-[680px] px-4 pb-16 pt-6 sm:px-6">
        <button
          type="button"
          onClick={onExit}
          className="mb-5 inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#D4DCE6] bg-white px-3.5 text-sm font-medium text-[#0F1B2D] hover:bg-[#F1F4F8] dark:border-[#334155] dark:bg-[#151F32] dark:text-[#F1F5F9] dark:hover:bg-[#1E293B]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{lang === 'nl' ? 'Terug naar Vrienden' : 'Back to Friends'}</span>
        </button>

        <section
          data-testid="incoming-challenge-intro"
          className="overflow-hidden rounded-2xl border border-[#D4DCE6] bg-white shadow-sm dark:border-[#243247] dark:bg-[#111B2E]"
        >
          <div className="bg-[#003082] px-6 py-7 text-white sm:px-8">
            <div className="flex items-center gap-3">
              <span
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white ring-2 ring-white/30"
                style={{ backgroundColor: hostColor }}
              >
                {isIncomingGroupChain ? (
                  <Users className="h-5 w-5" />
                ) : (
                  hostName.slice(0, 2).toUpperCase()
                )}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white/80">
                  {isIncomingGroupChain
                    ? lang === 'nl'
                      ? `Groepsuitdaging · ${incomingEntries.length} spelers al op het bord`
                      : `Group Leaderboard Challenge · ${incomingEntries.length} players ranked`
                    : lang === 'nl'
                      ? `${hostName} daagt je uit (1-op-1 duel)`
                      : `${hostName} challenged you (1-on-1 duel)`}
                  {hardMode ? (lang === 'nl' ? ' · Moeilijke modus' : ' · Hard Mode') : ''}
                </p>
                <h1 className="truncate font-display text-2xl font-extrabold text-[#FFC917] sm:text-3xl">
                  {runTitle}
                </h1>
              </div>
            </div>
          </div>

          <div className="space-y-5 p-6 sm:p-8">
            {/* Score to beat OR Top 3 Group Leaderboard Preview */}
            {isIncomingGroupChain ? (
              <div className="space-y-2 rounded-xl border border-[#E2E7EE] bg-[#F8FAFC] p-4 dark:border-[#243247] dark:bg-[#0D1627]">
                <div className="flex items-center justify-between text-xs font-semibold text-[#526075] dark:text-[#94A3B8]">
                  <span>{lang === 'nl' ? 'Huidige kopgroep' : 'Current Leaderboard'}</span>
                  <span>
                    {rounds.length}{' '}
                    {rounds.length === 1
                      ? lang === 'nl'
                        ? 'spel'
                        : 'game'
                      : lang === 'nl'
                        ? 'spellen'
                        : 'games'}{' '}
                    · {getRegionLabel(region, lang)}
                  </span>
                </div>
                {incomingEntries.slice(0, 4).map((entry, idx) => (
                  <div
                    key={`${entry.name}-${idx}`}
                    className="flex items-center justify-between border-t border-[#E2E7EE] pt-2 text-sm dark:border-[#243247]"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-5 font-mono text-xs font-bold text-[#64748B] tabular-nums">
                        #{idx + 1}
                      </span>
                      <span
                        className="flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold text-white"
                        style={{ backgroundColor: entry.color }}
                      >
                        {entry.name.slice(0, 2).toUpperCase()}
                      </span>
                      <span className="font-semibold text-[#0F1B2D] dark:text-white">
                        {entry.name}
                      </span>
                    </div>
                    <span className="font-mono text-sm font-bold text-[#003082] tabular-nums dark:text-[#FFC917]">
                      {entry.score.toLocaleString(locale)} {lang === 'nl' ? 'pt' : 'pts'}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E2E7EE] bg-[#F8FAFC] px-4 py-3.5 dark:border-[#243247] dark:bg-[#0D1627]">
                <div>
                  <div className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                    {lang === 'nl' ? 'Te verslaan score' : 'Score to beat'}
                  </div>
                  <div className="font-mono text-2xl font-bold text-[#003082] tabular-nums dark:text-[#FFC917]">
                    {hostScore?.toLocaleString(locale)}
                    {typeof hostMaxScore === 'number' && hostMaxScore > 0 ? (
                      <span className="ml-1 text-sm font-normal text-[#64748B] dark:text-[#94A3B8]">
                        / {hostMaxScore.toLocaleString(locale)} {lang === 'nl' ? 'pt' : 'pts'}
                      </span>
                    ) : (
                      <span className="ml-1 text-sm font-normal text-[#64748B] dark:text-[#94A3B8]">
                        {lang === 'nl' ? 'pt' : 'pts'}
                      </span>
                    )}
                  </div>
                </div>
                <div className="text-right text-xs font-medium text-[#526075] dark:text-[#94A3B8]">
                  <div className="font-semibold text-[#0F1B2D] dark:text-white">
                    {rounds.length}{' '}
                    {rounds.length === 1
                      ? lang === 'nl'
                        ? 'spel'
                        : 'game'
                      : lang === 'nl'
                        ? 'spellen'
                        : 'games'}{' '}
                    · {getRegionLabel(region, lang)}
                  </div>
                  <div>{lang === 'nl' ? 'Exact dezelfde puzzels' : 'Exact same seeded puzzles'}</div>
                </div>
              </div>
            )}

            {onUpdateProfile && (
              <div>
                <label
                  htmlFor="challenge-guest-name"
                  className="mb-1.5 block text-xs font-semibold text-[#526075] dark:text-[#94A3B8]"
                >
                  {lang === 'nl' ? 'Jouw naam op de uitslagkaart' : 'Your name on the scorecard'}
                </label>
                <input
                  id="challenge-guest-name"
                  type="text"
                  maxLength={24}
                  value={guestNameDraft}
                  onChange={(e) => setGuestNameDraft(e.target.value)}
                  className="h-12 w-full rounded-lg border border-[#D4DCE6] bg-[#F7F8FA] px-3.5 text-base font-medium text-[#0F1B2D] focus:border-[#003082] focus:bg-white focus:outline-none sm:h-11 sm:text-sm dark:border-[#243247] dark:bg-[#162238] dark:text-[#F1F5F9]"
                />
              </div>
            )}

            <button
              type="button"
              data-testid="accept-challenge-btn"
              onClick={acceptAndStart}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#003082] px-6 text-sm font-bold text-white transition-colors hover:bg-[#002366] dark:bg-[#FFC917] dark:text-[#0F1B2D] dark:hover:bg-[#eab60e]"
            >
              <Swords className="h-4 w-4" aria-hidden="true" />
              <span>{lang === 'nl' ? 'Accepteer uitdaging & start' : 'Accept Challenge & Play'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      </div>
    );
  }

  // Post-Challenge Verdict Screen (Strict 1-on-1 Duel OR Group Podium)
  if (finished) {
    const locale = lang === 'nl' ? 'nl-NL' : 'en-US';
    const myRankIndex = groupLeaderboard.findIndex(
      (e) => e.name.trim().toLowerCase() === effectivePlayerName.trim().toLowerCase()
    );
    const won = typeof hostScore === 'number' ? myTotalScore > hostScore : null;
    const tied = typeof hostScore === 'number' ? myTotalScore === hostScore : false;
    const margin = typeof hostScore === 'number' ? myTotalScore - hostScore : 0;

    return (
      <div className="mx-auto w-full max-w-[900px] px-4 pb-16 pt-6 sm:px-6">
        <button
          type="button"
          onClick={onExit}
          className="mb-5 inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#D4DCE6] bg-white px-3.5 text-sm font-medium text-[#0F1B2D] hover:bg-[#F1F4F8] dark:border-[#334155] dark:bg-[#151F32] dark:text-[#F1F5F9] dark:hover:bg-[#1E293B]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{lang === 'nl' ? 'Terug naar Vrienden' : 'Back to Friends'}</span>
        </button>

        <section
          data-testid="static-challenge-summary"
          className="overflow-hidden rounded-2xl border border-[#D4DCE6] bg-white shadow-sm dark:border-[#243247] dark:bg-[#111B2E]"
        >
          <div className="bg-[#003082] px-6 py-7 text-white sm:px-8">
            <p className="text-xs font-medium text-white/80">
              {isPlaylist
                ? lang === 'nl'
                  ? 'Afspeellijst'
                  : 'Custom Playlist'
                : isIncomingGroupChain
                  ? lang === 'nl'
                    ? 'Groepsuitdaging'
                    : 'Group Leaderboard'
                  : lang === 'nl'
                    ? '1-op-1 Vriendenduel'
                    : '1-on-1 Friend Duel'}{' '}
              · {runTitle}
              {hardMode ? (lang === 'nl' ? ' · Moeilijke modus' : ' · Hard Mode') : ''}
            </p>
            <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="font-display text-3xl font-extrabold text-[#FFC917]">
                  {isIncomingGroupChain
                    ? myRankIndex === 0
                      ? lang === 'nl'
                        ? `Nieuwe #1 van de groep (${groupLeaderboard.length} spelers)!`
                        : `New #1 on the leaderboard (${groupLeaderboard.length} players)!`
                      : lang === 'nl'
                        ? `Plek #${myRankIndex + 1} van ${groupLeaderboard.length} spelers`
                        : `Ranked #${myRankIndex + 1} of ${groupLeaderboard.length} players`
                    : isIncomingChallenge
                      ? won
                        ? lang === 'nl'
                          ? `Gewonnen van ${hostName}! (+${margin.toLocaleString(locale)} pt)`
                          : `You beat ${hostName}! (+${margin.toLocaleString(locale)} pts)`
                        : tied
                          ? lang === 'nl'
                            ? `Gelijkspel tegen ${hostName}!`
                            : `Exact tie with ${hostName}!`
                          : lang === 'nl'
                            ? `${hostName} won met ${Math.abs(margin).toLocaleString(locale)} pt`
                            : `${hostName} won by ${Math.abs(margin).toLocaleString(locale)} pts`
                      : isPlaylist
                        ? lang === 'nl'
                          ? 'Afspeellijst voltooid — klaar om te delen!'
                          : 'Playlist complete — ready to share!'
                        : lang === 'nl'
                          ? 'Uitdaging klaar om te delen!'
                          : 'Challenge ready to share!'}
                </h1>
                <p className="mt-1 text-sm text-white/85">
                  {isIncomingChallenge
                    ? lang === 'nl'
                      ? 'Jullie speelden exact dezelfde puzzels. Opgeslagen in je rivalenoverzicht.'
                      : 'You played the exact same seeded puzzles. Saved to your local Rivals history.'
                    : lang === 'nl'
                      ? 'Deel de korte link of toon de QR-code — iedereen speelt exact dezelfde reeks zonder inloggen.'
                      : 'Share the short link or show the QR code — everyone plays the exact same puzzles with zero login.'}
                </p>
              </div>
              <div className="text-right">
                <div className="font-mono text-3xl font-bold tabular-nums">
                  {myTotalScore.toLocaleString(locale)}{' '}
                  <span className="text-base font-normal text-white/70">
                    / {myMaxScore.toLocaleString(locale)} {lang === 'nl' ? 'pt' : 'pts'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-6 p-6 sm:p-8">
            {/* Group Leaderboard Podium (2+ prior players) OR Strict 1-on-1 Comparison */}
            {isIncomingGroupChain ? (
              <div data-testid="group-leaderboard-podium" className="space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-[#526075] dark:text-[#94A3B8]">
                  <span>{lang === 'nl' ? 'Groepsklassement' : 'Group Leaderboard'}</span>
                  <span>
                    {groupLeaderboard.length}/{MAX_GROUP_CHAIN_ENTRIES}{' '}
                    {lang === 'nl' ? 'spelers' : 'players'}
                  </span>
                </div>
                {groupLeaderboard.map((entry, idx) => {
                  const isMe =
                    entry.name.trim().toLowerCase() === effectivePlayerName.trim().toLowerCase();
                  return (
                    <div
                      key={`${entry.name}-${idx}`}
                      className={`flex items-center justify-between rounded-xl border px-4 py-3 ${
                        isMe
                          ? 'border-[#003082]/45 bg-[#EEF3FA] dark:border-[#FFC917]/50 dark:bg-[#1E3A5F]/45'
                          : idx === 0
                            ? 'border-[#0D9488]/40 bg-[#F2FBF7] dark:border-[#14B8A6]/35 dark:bg-[#0D2A29]'
                            : 'border-[#E2E7EE] bg-[#F8FAFC] dark:border-[#243247] dark:bg-[#0B1220]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-6 font-mono text-sm font-bold text-[#64748B] tabular-nums dark:text-[#94A3B8]">
                          #{idx + 1}
                        </span>
                        <span
                          className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white"
                          style={{ backgroundColor: entry.color }}
                        >
                          {entry.name.slice(0, 2).toUpperCase()}
                        </span>
                        <div>
                          <div className="text-sm font-bold text-[#0F1B2D] dark:text-white">
                            {entry.name} {isMe ? (lang === 'nl' ? '(Jij)' : '(You)') : ''}
                          </div>
                          {idx === 0 && (
                            <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#047857] dark:text-[#5EEAD4]">
                              <Trophy className="h-3 w-3" />
                              <span>{lang === 'nl' ? 'Koploper' : 'Leader'}</span>
                            </div>
                          )}
                        </div>
                      </div>
                      <span className="font-mono text-base font-bold text-[#003082] tabular-nums dark:text-[#FFC917]">
                        {entry.score.toLocaleString(locale)} {lang === 'nl' ? 'pt' : 'pts'}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              isIncomingChallenge &&
              typeof hostScore === 'number' && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {[
                    {
                      name: effectivePlayerName,
                      color: profile.avatarColor,
                      score: myTotalScore,
                      isMe: true,
                    },
                    {
                      name: hostName,
                      color: hostColor,
                      score: hostScore,
                      isMe: false,
                    },
                  ]
                    .sort((a, b) => b.score - a.score)
                    .map((p, idx) => (
                      <div
                        key={`${p.name}-${idx}`}
                        className={`flex items-center justify-between rounded-xl border p-4 ${
                          tied
                            ? 'border-[#F59E0B]/45 bg-[#FFFBEB] dark:border-[#FBBF24]/40 dark:bg-[#2A2210]'
                            : idx === 0
                              ? 'border-[#0D9488]/45 bg-[#F2FBF7] dark:border-[#14B8A6]/40 dark:bg-[#0D2A29]'
                              : 'border-[#E2E7EE] bg-[#F8FAFC] dark:border-[#243247] dark:bg-[#0B1220]'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-sm font-bold text-[#64748B] tabular-nums dark:text-[#94A3B8]">
                            #{tied ? 1 : idx + 1}
                          </span>
                          <span
                            className="flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold text-white"
                            style={{ backgroundColor: p.color }}
                          >
                            {p.name.slice(0, 2).toUpperCase()}
                          </span>
                          <div>
                            <div className="text-sm font-bold text-[#0F1B2D] dark:text-white">
                              {p.name} {p.isMe ? (lang === 'nl' ? '(Jij)' : '(You)') : ''}
                            </div>
                            {tied ? (
                              <div className="text-[11px] font-semibold text-[#B45309] dark:text-[#FCD34D]">
                                {lang === 'nl' ? 'Gelijkspel' : 'Tie'}
                              </div>
                            ) : (
                              idx === 0 && (
                                <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#047857] dark:text-[#5EEAD4]">
                                  <Trophy className="h-3 w-3" />
                                  <span>{lang === 'nl' ? 'Winnaar' : 'Winner'}</span>
                                </div>
                              )
                            )}
                          </div>
                        </div>
                        <span className="font-mono text-lg font-bold text-[#003082] tabular-nums dark:text-[#FFC917]">
                          {p.score.toLocaleString(locale)} {lang === 'nl' ? 'pt' : 'pts'}
                        </span>
                      </div>
                    ))}
                </div>
              )
            )}

            {/* Round-by-Round Breakdown with Per-Round Delta */}
            <div className="space-y-2">
              {playedRounds.map((r, i) => {
                const meta = GAMES_CATALOG.find((g) => g.id === r.gameId);
                const hostR = hostRoundScores?.[i];
                const diff = typeof hostR === 'number' ? r.score - hostR : null;
                return (
                  <div
                    key={`${r.gameId}-${i}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E7EE] bg-[#F8FAFC] px-4 py-3 text-sm dark:border-[#243247] dark:bg-[#0B1220]"
                  >
                    <span className="font-semibold text-[#0F1B2D] dark:text-white">
                      {i + 1}. {meta ? getGameName(meta, lang) : r.gameId}
                    </span>
                    <div className="flex flex-wrap items-center gap-3 font-mono text-xs tabular-nums">
                      <span className="font-bold text-[#003082] dark:text-[#93C5FD]">
                        {effectivePlayerName}: {r.score.toLocaleString(locale)} / {r.maxScore}
                      </span>
                      {typeof hostR === 'number' && (
                        <span className="text-[#526075] dark:text-[#94A3B8]">
                          {hostName}: {hostR.toLocaleString(locale)}
                        </span>
                      )}
                      {diff !== null && (
                        <span
                          className={`font-bold ${
                            diff > 0
                              ? 'text-[#047857] dark:text-[#5EEAD4]'
                              : diff < 0
                                ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                                : 'text-[#64748B] dark:text-[#94A3B8]'
                          }`}
                        >
                          {diff > 0 ? `+${diff}` : diff === 0 ? '±0' : diff}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Action Panel: Strict 1v1 Rematch + Short Links + Group Chain + Classroom QR */}
            <div className="space-y-4 rounded-xl border border-[#003082]/25 bg-[#EEF3FA] p-4 sm:p-5 dark:border-[#3B82F6]/40 dark:bg-[#1E3A5F]/35">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-[#003082] dark:text-[#93C5FD]">
                  <Link2 className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {isIncomingGroupChain
                      ? lang === 'nl'
                        ? 'Geef de groepslink door (jouw score is toegevoegd)'
                        : 'Pass the group link on (your score is appended)'
                      : isIncomingChallenge
                        ? lang === 'nl'
                          ? 'Speel een wraakwedstrijd of geef de link door aan meer vrienden'
                          : 'Start a fresh rematch or pass this link on as a group leaderboard'
                        : lang === 'nl'
                          ? 'Deel je korte uitdagingslink of toon de QR-code'
                          : 'Share your short challenge link or present the QR code'}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {/* Primary CTA: Rematch on incoming 1v1 duels; Copy Group Chain on multi-player chains; Copy Invite on brand-new host runs */}
                {isIncomingChallenge && !isIncomingGroupChain && onStartRematch && (
                  <button
                    type="button"
                    data-testid="challenge-rematch-btn"
                    onClick={onStartRematch}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#FFC917] px-5 text-sm font-bold text-[#0F1B2D] transition-colors hover:bg-[#eab60e]"
                  >
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    <span>{lang === 'nl' ? 'Wraakwedstrijd (nieuwe puzzels)' : 'Rematch (New Seed)'}</span>
                  </button>
                )}

                {isIncomingChallenge ? (
                  <button
                    type="button"
                    data-testid="copy-group-chain-link-btn"
                    onClick={() => copyInviteFor('group')}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#003082] px-4 text-xs font-bold text-white transition-colors hover:bg-[#002366] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
                  >
                    {copiedKey === 'group' ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Users className="h-4 w-4" />
                    )}
                    <span>
                      {copiedKey === 'group'
                        ? lang === 'nl'
                          ? 'Groepslink gekopieerd!'
                          : 'Group link copied!'
                        : lang === 'nl'
                          ? `Deel groepslink (${groupLeaderboard.length} spelers)`
                          : `Share Group Link (${groupLeaderboard.length} players)`}
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    data-testid="copy-static-challenge-link-btn"
                    onClick={() => copyInviteFor('single')}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#003082] px-5 text-sm font-bold text-white transition-colors hover:bg-[#002366] dark:bg-[#FFC917] dark:text-[#0F1B2D] dark:hover:bg-[#eab60e]"
                  >
                    {copiedKey === 'single' ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                    <span>
                      {copiedKey === 'single'
                        ? lang === 'nl'
                          ? 'Uitnodiging gekopieerd!'
                          : 'Invite copied!'
                        : isPlaylist
                          ? lang === 'nl'
                            ? 'Kopieer afspeellijst-uitnodiging'
                            : 'Copy Playlist Invite'
                          : lang === 'nl'
                            ? 'Kopieer uitdagingslink'
                            : 'Copy Challenge Invite'}
                    </span>
                  </button>
                )}

                {/* Instant QR / Classroom View */}
                <button
                  type="button"
                  data-testid="challenge-show-qr-btn"
                  onClick={() => openQrFor(isIncomingChallenge ? 'group' : 'single', false)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-white px-4 text-xs font-semibold text-[#003082] transition-colors hover:bg-[#F8FAFC] dark:border-[#334155] dark:bg-[#111B2E] dark:text-[#93C5FD]"
                >
                  <QrCode className="h-4 w-4" aria-hidden="true" />
                  <span>{lang === 'nl' ? 'Toon QR-code' : 'Show QR'}</span>
                </button>

                {canNativeShareText() && (
                  <button
                    type="button"
                    onClick={() => handleNativeShare(isIncomingChallenge ? 'group' : 'single')}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-white px-4 text-xs font-semibold text-[#003082] hover:bg-[#F8FAFC] dark:border-[#334155] dark:bg-[#111B2E] dark:text-[#93C5FD]"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    <span>{lang === 'nl' ? 'Deel' : 'Share'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    void downloadOrShareScoreCardPng(
                      {
                        title: runTitle,
                        subtitle: isPlaylist
                          ? `${lang === 'nl' ? 'Afspeellijst' : 'Playlist'}${hardMode ? (lang === 'nl' ? ' · Moeilijk' : ' · Hard') : ''}`
                          : isIncomingGroupChain
                            ? `${lang === 'nl' ? 'Groepsklassement' : 'Group Leaderboard'} (${groupLeaderboard.length})`
                            : lang === 'nl'
                              ? 'Vriendenduel'
                              : 'Friend Duel',
                        badge: hardMode
                          ? lang === 'nl'
                            ? 'MOEILIJK'
                            : 'HARD MODE'
                          : isIncomingGroupChain
                            ? lang === 'nl'
                              ? `#${myRankIndex + 1} VAN ${groupLeaderboard.length}`
                              : `#${myRankIndex + 1} OF ${groupLeaderboard.length}`
                            : isIncomingChallenge
                              ? lang === 'nl'
                                ? '1-OP-1 DUEL'
                                : 'HEAD-TO-HEAD'
                              : lang === 'nl'
                                ? 'UITDAGING'
                                : 'CHALLENGE',
                        score: myTotalScore,
                        maxScore: myMaxScore,
                        playerName: effectivePlayerName,
                        comparison:
                          isIncomingChallenge && typeof hostScore === 'number'
                            ? {
                                playerName: effectivePlayerName,
                                playerScore: myTotalScore,
                                opponentName: hostName,
                                opponentScore: hostScore,
                              }
                            : undefined,
                        rows: playedRounds.map((r, idx) => {
                          const meta = GAMES_CATALOG.find((g) => g.id === r.gameId);
                          const pctR = r.maxScore > 0 ? r.score / r.maxScore : 0;
                          const tile = pctR >= 0.8 ? '🟩' : pctR >= 0.45 ? '🟨' : '⬜';
                          return `${tile} R${idx + 1} · ${meta ? getGameName(meta, lang) : r.gameId}: ${r.score} ${lang === 'nl' ? 'pt' : 'pts'}`;
                        }),
                        accentColor: '#FFC917',
                        lang,
                      },
                      `dailyglobe-${isPlaylist ? 'playlist' : 'challenge'}-${seed}.png`
                    );
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-white px-4 text-xs font-semibold text-[#003082] hover:bg-[#F8FAFC] dark:border-[#334155] dark:bg-[#111B2E] dark:text-[#93C5FD]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{lang === 'nl' ? 'Deel als PNG' : 'Save PNG'}</span>
                </button>

                {/* Rematch button also available on Group Chains and brand-new runs */}
                {(!isIncomingChallenge || isIncomingGroupChain) && onStartRematch && (
                  <button
                    type="button"
                    data-testid="challenge-rematch-btn"
                    onClick={onStartRematch}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-white px-4 text-xs font-semibold text-[#0F1B2D] hover:bg-[#F1F4F8] dark:border-[#334155] dark:bg-[#111B2E] dark:text-[#F1F5F9]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>{lang === 'nl' ? 'Nieuwe reeks' : 'Rematch (New Seed)'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        <ChallengeShareModal payload={qrModalPayload} onClose={() => setQrModalPayload(null)} />
      </div>
    );
  }

  if (!activeRound) return null;

  const roundRegion = getGameRegion(activeRound.gameId, region);
  const modeLabel = isPlaylist
    ? `${runTitle} · ${lang === 'nl' ? 'Spel' : 'Game'} ${roundIdx + 1}/${rounds.length}`
    : lang === 'nl'
      ? `Vriendenuitdaging · Spel ${roundIdx + 1}/${rounds.length}`
      : `Friend Challenge · Game ${roundIdx + 1}/${rounds.length}`;

  // Non-spoiler cumulative opponent comparison across completed rounds only
  const oppCumulativeThroughCompleted =
    hostRoundScores && playedRounds.length > 0 && hostRoundScores.length >= playedRounds.length
      ? hostRoundScores.slice(0, playedRounds.length).reduce((a, b) => a + b, 0)
      : null;
  const liveDelta =
    oppCumulativeThroughCompleted !== null ? myTotalScore - oppCumulativeThroughCompleted : null;

  const commonProps = {
    seed: activeRound.seed,
    modeLabel,
    region: roundRegion,
    lang,
    colorblind,
    soundEnabled,
    hardMode,
    onBack: onExit,
    onComplete: (score: number, maxScore: number) => handleRoundComplete(score, maxScore),
    onNextGauntlet: roundCompleted ? handleAdvanceRound : undefined,
    gauntletProgress: {
      current: roundIdx + 1,
      total: rounds.length,
      label: isPlaylist
        ? lang === 'nl'
          ? 'Afspeellijst'
          : 'Playlist'
        : lang === 'nl'
          ? 'Uitdaging'
          : 'Challenge',
      nextLabel:
        roundIdx + 1 >= rounds.length
          ? lang === 'nl'
            ? 'Bekijk einduitslag & deellink'
            : 'View Final Score & Share Link'
          : lang === 'nl'
            ? 'Volgende spel'
            : 'Next Game',
    },
  };

  const renderRoundGame = () => {
    const key = `static-${seed}-${roundIdx}-${activeRound.gameId}`;
    switch (activeRound.gameId) {
      case 'spoordle':
        return (
          <SpoordleGame
            key={key}
            {...commonProps}
            playerName={effectivePlayerName}
            autoStartPlay
            isFriendChallenge
          />
        );
      case 'silhouette':
        return <SilhouetteGame key={key} {...commonProps} />;
      case 'heatmap':
        return <HeatMapGame key={key} {...commonProps} />;
      case 'borderroute':
        return <BorderRouteGame key={key} {...commonProps} />;
      case 'flagreveal':
        return <FlagRevealGame key={key} {...commonProps} />;
      case 'pinpointer':
        return <MapPinpointerGame key={key} {...commonProps} />;
      case 'geogrid':
        return <GeoGridGame key={key} {...commonProps} />;
      case 'capitaldeduction':
        return <CapitalDeductionGame key={key} {...commonProps} />;
      case 'higherlower':
        return <HigherLowerGame key={key} {...commonProps} />;
      case 'neighborrush':
        return <NeighborRushGame key={key} {...commonProps} />;
      case 'distanceduel':
        return <DistanceDuelGame key={key} {...commonProps} />;
      case 'capitalsprint':
        return <CapitalSprintGame key={key} {...commonProps} />;
      case 'stationpinpointer':
        return <StationPinpointerGame key={key} {...commonProps} />;
      case 'coordduel':
        return <CoordDuelGame key={key} {...commonProps} />;
      case 'climatedetective':
        return <ClimateDetectiveGame key={key} {...commonProps} />;
      case 'physicalatlas':
        return <PhysicalAtlasGame key={key} {...commonProps} />;
      case 'antipode':
        return <AntipodeGame key={key} {...commonProps} />;
      case 'nlwater':
        return <NlWaterGame key={key} {...commonProps} />;
      case 'nlprovinces':
        return <NlProvincesGame key={key} {...commonProps} />;
      case 'landmarks':
        return <WorldLandmarksGame key={key} {...commonProps} />;
    }
  };

  const locale = lang === 'nl' ? 'nl-NL' : 'en-US';

  return (
    <div>
      {/* Challenge / Playlist Live Status Header Banner */}
      <div className="mx-auto max-w-[1140px] px-4 pt-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#003082]/25 bg-[#EEF3FA] px-4 py-2.5 text-xs dark:border-[#3B82F6]/40 dark:bg-[#1E3A5F]/40">
          <div className="flex flex-wrap items-center gap-2 font-semibold text-[#003082] dark:text-[#93C5FD]">
            {isPlaylist ? (
              <ListMusic className="h-4 w-4 text-[#D97706] dark:text-[#FFC917]" aria-hidden="true" />
            ) : (
              <Sparkles className="h-4 w-4 text-[#D97706] dark:text-[#FFC917]" aria-hidden="true" />
            )}
            <span>
              {isIncomingChallenge
                ? lang === 'nl'
                  ? `${runTitle} vs ${hostName} · Doel: ${hostScore?.toLocaleString(locale)} pt (${roundIdx + 1}/${rounds.length})`
                  : `${runTitle} vs ${hostName} · Target: ${hostScore?.toLocaleString(locale)} pts (${roundIdx + 1}/${rounds.length})`
                : `${runTitle} (${roundIdx + 1}/${rounds.length})`}
            </span>
            {playedRounds.length > 0 && (
              <span className="font-mono font-bold text-[#0F1B2D] tabular-nums dark:text-white">
                · {lang === 'nl' ? 'Stand' : 'Score'}: {myTotalScore.toLocaleString(locale)}
                {liveDelta !== null && (
                  <span
                    className={`ml-1.5 ${
                      liveDelta > 0
                        ? 'text-[#047857] dark:text-[#5EEAD4]'
                        : liveDelta < 0
                          ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                          : 'text-[#64748B] dark:text-[#94A3B8]'
                    }`}
                  >
                    ({liveDelta > 0 ? `+${liveDelta}` : liveDelta === 0 ? '±0' : liveDelta})
                  </span>
                )}
              </span>
            )}
            {hardMode && (
              <span className="inline-flex items-center gap-1 font-bold text-[#B91C1C] dark:text-[#FDBA74]">
                · <Flame className="h-3.5 w-3.5" aria-hidden="true" />{' '}
                {lang === 'nl' ? 'Moeilijk' : 'Hard'}
              </span>
            )}
          </div>
          {roundCompleted && (
            <button
              type="button"
              onClick={handleAdvanceRound}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#003082] px-3.5 font-bold text-white hover:bg-[#002366] dark:bg-[#2563EB]"
            >
              <span>
                {roundIdx + 1 >= rounds.length
                  ? lang === 'nl'
                    ? 'Bekijk einduitslag'
                    : 'View Final Score'
                  : lang === 'nl'
                    ? 'Volgende spel'
                    : 'Next Game'}
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      <Suspense
        fallback={
          <div className="mx-auto flex min-h-[45vh] max-w-[1140px] flex-col items-center justify-center gap-3 px-4 py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-3 border-[#DCE3EC] border-t-[#003082] dark:border-[#1E293B] dark:border-t-[#FFC917]" />
          </div>
        }
      >
        <GameSessionProvider
          value={{
            gameId: activeRound.gameId,
            seed: activeRound.seed,
            region: roundRegion,
            playerName: effectivePlayerName,
            avatarColor: profile.avatarColor,
            streak: 0,
            isFriendChallenge: true,
          }}
        >
          {renderRoundGame()}
        </GameSessionProvider>
      </Suspense>
    </div>
  );
};
