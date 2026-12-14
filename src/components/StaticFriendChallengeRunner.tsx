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
  RefreshCw,
  Share2,
  Sparkles,
  Swords,
  Trophy,
} from 'lucide-react';
import { GAMES_CATALOG, GameId, Lang, getGameName } from '../data/i18n';
import { RegionFilter } from '../engine/hubHelpers';
import {
  CustomPlaylistChallenge,
  MatchGameSelection,
  StaticFriendChallenge,
  buildCustomPlaylistRounds,
  buildCustomPlaylistUrl,
  buildStaticChallengeRounds,
  buildStaticChallengeUrl,
} from '../engine/multiplayerTypes';
import { recordPlaylistCompleted } from '../engine/progressionLogic';
import { PlayerProfile } from '../utils/storage';
import { downloadOrShareScoreCardPng } from '../utils/scoreCardPng';
import { canNativeShareText, copyTextToClipboard, shareTextNatively } from '../utils/shareUtils';
import { useGameHotkeys } from '../hooks/useGameHotkeys';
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

function getChallengeTitle(selection: MatchGameSelection, lang: Lang): string {
  if (selection === 'party_mix') {
    return lang === 'nl'
      ? `Party Mix (alle ${GAMES_CATALOG.length} spellen)`
      : `Party Mix (all ${GAMES_CATALOG.length} games)`;
  }
  const meta = GAMES_CATALOG.find((g) => g.id === selection);
  return meta ? getGameName(meta, lang) : selection;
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
  onExit,
}) => {
  const isPlaylist = Boolean(playlist);
  const seed = playlist?.seed ?? challenge?.seed ?? 'dg-default';
  const region: RegionFilter = playlist?.region ?? challenge?.region ?? 'World';
  const hardMode = Boolean(playlist?.hardMode ?? challenge?.hardMode);
  const hostName = playlist?.hostName ?? challenge?.hostName ?? 'Host';
  const hostColor = playlist?.hostColor ?? challenge?.hostColor ?? '#003082';
  const hostScore = playlist?.hostScore ?? challenge?.hostScore;
  const hostMaxScore = playlist?.hostMaxScore ?? challenge?.hostMaxScore;
  const hostRoundScores = playlist?.hostRoundScores ?? challenge?.hostRoundScores;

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

  const isIncomingChallenge = typeof hostScore === 'number';
  const [introAccepted, setIntroAccepted] = useState(!isIncomingChallenge);
  const [guestNameDraft, setGuestNameDraft] = useState(profile.displayName);
  const [roundIdx, setRoundIdx] = useState(0);
  const [playedRounds, setPlayedRounds] = useState<PlayedChallengeRound[]>([]);
  const [roundCompleted, setRoundCompleted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const recordedPlaylistRef = useRef(false);

  useEffect(() => {
    setGuestNameDraft(profile.displayName);
  }, [profile.displayName]);

  useEffect(() => {
    setRoundIdx(0);
    setPlayedRounds([]);
    setRoundCompleted(false);
    setFinished(false);
    setIntroAccepted(!isIncomingChallenge);
    recordedPlaylistRef.current = false;
  }, [seed, isIncomingChallenge]);

  const activeRound = rounds[roundIdx];

  const myTotalScore = playedRounds.reduce((s, r) => s + r.score, 0);
  const myMaxScore = playedRounds.reduce((s, r) => s + r.maxScore, 0);

  const runTitle = playlist
    ? playlist.title
    : challenge
      ? getChallengeTitle(challenge.gameSelection, lang)
      : '';

  const handleRoundComplete = (score: number, maxScore: number) => {
    setPlayedRounds((prev) => {
      if (prev.length > roundIdx) return prev;
      return [...prev, { gameId: activeRound.gameId, score, maxScore }];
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

  // Shareable static URL with our finished score embedded
  const shareUrl = useMemo(() => {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://dailyglobe.nl';
    if (playlist) {
      const nextPlaylist: CustomPlaylistChallenge = {
        ...playlist,
        hostName: profile.displayName,
        hostColor: profile.avatarColor,
        hostScore: myTotalScore,
        hostMaxScore: myMaxScore,
        hostRoundScores: playedRounds.map((r) => r.score),
      };
      return buildCustomPlaylistUrl(nextPlaylist, origin);
    }
    if (challenge) {
      const nextChallenge: StaticFriendChallenge = {
        ...challenge,
        hostName: profile.displayName,
        hostColor: profile.avatarColor,
        hostScore: myTotalScore,
        hostMaxScore: myMaxScore,
        hostRoundScores: playedRounds.map((r) => r.score),
      };
      return buildStaticChallengeUrl(nextChallenge, origin);
    }
    return origin;
  }, [
    playlist,
    challenge,
    profile.displayName,
    profile.avatarColor,
    myTotalScore,
    myMaxScore,
    playedRounds,
  ]);

  const handleCopyShareUrl = async () => {
    const ok = await copyTextToClipboard(shareUrl);
    if (ok) {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    }
  };

  const handleNativeShareChallenge = async () => {
    const locale = lang === 'nl' ? 'nl-NL' : 'en-US';
    const text =
      lang === 'nl'
        ? `Ik scoorde ${myTotalScore.toLocaleString(locale)}/${myMaxScore.toLocaleString(locale)} bij ${runTitle} op dailyglobe.nl — speel dezelfde puzzels en versla mij!\n${shareUrl}`
        : `I scored ${myTotalScore.toLocaleString(locale)}/${myMaxScore.toLocaleString(locale)} on ${runTitle} at dailyglobe.nl — play the exact same seeds and beat me!\n${shareUrl}`;
    const status = await shareTextNatively({ title: `${runTitle} · dailyglobe.nl`, text });
    if (status === 'unsupported') {
      await handleCopyShareUrl();
    }
  };

  // Pre-flight Incoming Challenge Intro Card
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
                {hostName.slice(0, 2).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white/80">
                  {lang === 'nl'
                    ? `${hostName} daagt je uit`
                    : `${hostName} challenged you`}
                  {hardMode ? ' · Hard Mode' : ''}
                </p>
                <h1 className="truncate font-display text-2xl font-extrabold text-[#FFC917] sm:text-3xl">
                  {runTitle}
                </h1>
              </div>
            </div>
          </div>

          <div className="space-y-5 p-6 sm:p-8">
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
                  {rounds.length} {rounds.length === 1 ? (lang === 'nl' ? 'spel' : 'game') : (lang === 'nl' ? 'spellen' : 'games')}
                </div>
                <div>{lang === 'nl' ? 'Exact dezelfde puzzels' : 'Exact same seeded puzzles'}</div>
              </div>
            </div>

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

  if (finished) {
    const won = typeof hostScore === 'number' ? myTotalScore > hostScore : null;
    const tied = typeof hostScore === 'number' ? myTotalScore === hostScore : false;

    return (
      <div className="mx-auto w-full max-w-[900px] px-4 pb-16 pt-6 sm:px-6">
        <button
          type="button"
          onClick={onExit}
          className="mb-5 inline-flex h-10 items-center gap-2 rounded-lg border border-[#D4DCE6] bg-white px-3.5 text-sm font-medium text-[#0F1B2D] hover:bg-[#F1F4F8] dark:border-[#334155] dark:bg-[#151F32] dark:text-[#F1F5F9] dark:hover:bg-[#1E293B]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{lang === 'nl' ? 'Terug naar Vrienden' : 'Back to Friends'}</span>
        </button>

        <section
          data-testid="static-challenge-summary"
          className="overflow-hidden rounded-2xl border border-[#D4DCE6] bg-white shadow-sm dark:border-[#243247] dark:bg-[#111B2E]"
        >
          <div className="bg-[#003082] px-6 py-7 text-white sm:px-8">
            <p className="flex flex-wrap items-center gap-2 text-xs font-semibold text-white/75">
              <span>
                {isPlaylist
                  ? lang === 'nl'
                    ? 'Aangepaste Afspeellijst'
                    : 'Custom Multi-Game Playlist'
                  : lang === 'nl'
                    ? 'Vriendenuitdaging (100% statische link)'
                    : 'Static Friend Challenge'}{' '}
                · {runTitle}
              </span>
              {hardMode && (
                <span className="inline-flex items-center gap-1 rounded bg-[#DC2626] px-2 py-0.5 text-[11px] font-bold text-white">
                  <Flame className="h-3 w-3" aria-hidden="true" />
                  Hard Mode
                </span>
              )}
            </p>
            <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="font-display text-3xl font-extrabold text-[#FFC917]">
                  {isIncomingChallenge
                    ? won
                      ? lang === 'nl'
                        ? `Gewonnen van ${hostName}!`
                        : `You beat ${hostName}!`
                      : tied
                        ? lang === 'nl'
                          ? `Gelijkspel tegen ${hostName}!`
                          : `Exact tie with ${hostName}!`
                        : lang === 'nl'
                          ? `${hostName} won deze ronde`
                          : `${hostName} took the win`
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
                      ? 'Jullie speelden exact dezelfde zaden en spellen.'
                      : 'You both played the exact same seeded games.'
                    : lang === 'nl'
                      ? 'Stuur de link naar vrienden of je klas — iedereen speelt exact dezelfde reeks zonder inloggen.'
                      : 'Send this link to friends or students — everyone plays the exact same seeded run with zero login.'}
                </p>
              </div>
              <div className="text-right">
                <div className="font-mono text-3xl font-bold tabular-nums">
                  {myTotalScore.toLocaleString('nl-NL')}{' '}
                  <span className="text-base font-normal text-white/70">
                    / {myMaxScore.toLocaleString('nl-NL')} {lang === 'nl' ? 'pt' : 'pts'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-6 p-6 sm:p-8">
            {/* Head-to-Head Comparison */}
            {isIncomingChallenge && typeof hostScore === 'number' && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[
                  {
                    name: profile.displayName,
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
                        <span className="font-mono text-sm font-bold text-[#64748B] dark:text-[#94A3B8]">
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
                            <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#B45309] dark:text-[#FCD34D]">
                              <span>{lang === 'nl' ? 'Gelijkspel' : 'Tie'}</span>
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
                        {p.score.toLocaleString('nl-NL')} {lang === 'nl' ? 'pt' : 'pts'}
                      </span>
                    </div>
                  ))}
              </div>
            )}

            {/* Round Breakdown */}
            <div className="space-y-2">
              {playedRounds.map((r, i) => {
                const meta = GAMES_CATALOG.find((g) => g.id === r.gameId);
                const hostR = hostRoundScores?.[i];
                return (
                  <div
                    key={`${r.gameId}-${i}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E7EE] bg-[#F8FAFC] px-4 py-3 text-sm dark:border-[#243247] dark:bg-[#0B1220]"
                  >
                    <span className="font-semibold text-[#0F1B2D] dark:text-white">
                      {i + 1}. {meta ? getGameName(meta, lang) : r.gameId}
                    </span>
                    <div className="flex items-center gap-4 font-mono text-xs tabular-nums">
                      <span className="font-bold text-[#003082] dark:text-[#93C5FD]">
                        {profile.displayName}: {r.score.toLocaleString('nl-NL')} / {r.maxScore}
                      </span>
                      {typeof hostR === 'number' && (
                        <span className="text-[#526075] dark:text-[#94A3B8]">
                          {hostName}: {hostR.toLocaleString('nl-NL')}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Shareable Static URL Box */}
            <div className="rounded-xl border border-[#003082]/25 bg-[#EEF3FA] p-4 dark:border-[#3B82F6]/40 dark:bg-[#1E3A5F]/35">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm font-bold text-[#003082] dark:text-[#93C5FD]">
                  <Link2 className="h-4 w-4" />
                  <span>
                    {isPlaylist
                      ? lang === 'nl'
                        ? 'Deel deze afspeellijst-link met jouw score (100% statisch)'
                        : 'Share this playlist link with your benchmark score (100% static)'
                      : lang === 'nl'
                        ? 'Deel deze uitdagingslink (werkt 100% zonder server)'
                        : 'Share this challenge link (100% static)'}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    data-testid="copy-static-challenge-link-btn"
                    onClick={handleCopyShareUrl}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#003082] px-4 text-xs font-bold text-white hover:bg-[#002366] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
                  >
                    {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>
                      {copiedLink
                        ? lang === 'nl'
                          ? 'Link gekopieerd!'
                          : 'Link copied!'
                        : isIncomingChallenge
                          ? lang === 'nl'
                            ? 'Kopieer tegenscore-link'
                            : 'Copy counter-score link'
                          : isPlaylist
                            ? lang === 'nl'
                              ? 'Kopieer afspeellijst-link'
                              : 'Copy playlist link'
                            : lang === 'nl'
                              ? 'Kopieer uitdagingslink'
                              : 'Copy challenge link'}
                    </span>
                  </button>
                  {canNativeShareText() && (
                    <button
                      type="button"
                      onClick={handleNativeShareChallenge}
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
                            ? `${lang === 'nl' ? 'Afspeellijst' : 'Playlist'}${hardMode ? ' · Hard' : ''}`
                            : lang === 'nl'
                              ? 'Vriendenuitdaging'
                              : 'Friend Challenge',
                          badge: hardMode ? 'HARD MODE' : isIncomingChallenge ? 'HEAD-TO-HEAD' : 'CHALLENGE',
                          score: myTotalScore,
                          maxScore: myMaxScore,
                          playerName: profile.displayName,
                          comparison:
                            isIncomingChallenge && typeof hostScore === 'number'
                              ? {
                                  playerName: profile.displayName,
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
                  {onStartRematch && (
                    <button
                      type="button"
                      data-testid="challenge-rematch-btn"
                      onClick={onStartRematch}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#FFC917] px-4 text-xs font-bold text-[#0F1B2D] hover:bg-[#eab60e]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>{lang === 'nl' ? 'Wraakwedstrijd' : 'Rematch (New Seed)'}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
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
            playerName={profile.displayName}
            autoStartPlay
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

  return (
    <div>
      {/* Challenge / Playlist Status Header Banner */}
      <div className="mx-auto max-w-[1140px] px-4 pt-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#003082]/25 bg-[#EEF3FA] px-4 py-2.5 text-xs dark:border-[#3B82F6]/40 dark:bg-[#1E3A5F]/40">
          <div className="flex flex-wrap items-center gap-2 font-semibold text-[#003082] dark:text-[#93C5FD]">
            {isPlaylist ? (
              <ListMusic className="h-4 w-4 text-[#D97706] dark:text-[#FFC917]" />
            ) : (
              <Sparkles className="h-4 w-4 text-[#D97706] dark:text-[#FFC917]" />
            )}
            <span>
              {isIncomingChallenge
                ? lang === 'nl'
                  ? `${runTitle} van ${hostName} · Te verslaan: ${hostScore?.toLocaleString('nl-NL')} pt (${roundIdx + 1}/${rounds.length})`
                  : `${runTitle} by ${hostName} · Score to beat: ${hostScore?.toLocaleString('nl-NL')} pts (${roundIdx + 1}/${rounds.length})`
                : `${runTitle} (${roundIdx + 1}/${rounds.length})`}
            </span>
            {hardMode && (
              <span className="inline-flex items-center gap-1 rounded bg-[#FEF2F2] px-1.5 py-0.5 text-[11px] font-bold text-[#B91C1C] dark:bg-[#2A150E] dark:text-[#FDBA74]">
                <Flame className="h-3 w-3" aria-hidden="true" />
                Hard
              </span>
            )}
          </div>
          {roundCompleted && (
            <button
              type="button"
              onClick={handleAdvanceRound}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#003082] px-3 py-1.5 font-bold text-white hover:bg-[#002366] dark:bg-[#2563EB]"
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
            playerName: profile.displayName,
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
