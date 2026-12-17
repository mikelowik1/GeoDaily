import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Flame,
  History,
  Link2,
  ListMusic,
  Plus,
  QrCode,
  RefreshCw,
  Sparkles,
  Swords,
  Trash2,
  Trophy,
} from 'lucide-react';
import { GAMES_CATALOG, GameId, Lang, UI_TEXT, getGameName } from '../data/i18n';
import { RegionFilter, generateMiniDailyGames } from '../engine/gameLogic';
import { getTodayDateString } from '../engine/geoMath';
import {
  CURATED_PLAYLIST_PRESETS,
  CustomPlaylistChallenge,
  MULTIPLAYER_GAME_IDS,
  MatchGameSelection,
  StaticFriendChallenge,
  buildChallengeInviteMessage,
  buildCustomPlaylistUrl,
  buildStaticChallengeUrl,
  decodeCustomPlaylist,
  decodeStaticChallenge,
  getChallengeDisplayTitle,
} from '../engine/multiplayerTypes';
import {
  ChallengeHistoryRecord,
  clearChallengeHistory,
  computeRivalSummaries,
  loadChallengeHistory,
} from '../utils/challengeHistory';
import { copyTextToClipboard } from '../utils/shareUtils';
import { AVATAR_COLORS, PlayerProfile } from '../utils/storage';
import { ChallengeShareModal, ChallengeShareModalPayload } from './ChallengeShareModal';
import { StaticFriendChallengeRunner } from './StaticFriendChallengeRunner';

interface MultiplayerHubProps {
  lang: Lang;
  colorblind: boolean;
  soundEnabled: boolean;
  profile: PlayerProfile;
  onUpdateProfile: (next: PlayerProfile) => void;
  initialStaticChallengeToken?: string | null;
  initialCustomPlaylistToken?: string | null;
  initialOpenPlaylistBuilder?: boolean;
  onClearInitialStaticChallenge?: () => void;
  onPlaylistCompleted?: () => void;
}

function getRegionLabel(region: RegionFilter, lang: Lang): string {
  if (lang === 'en') return region;
  if (region === 'Europe') return 'Europa';
  if (region === 'Netherlands') return 'Nederland';
  return 'Wereld';
}

function formatShortDate(ts: number, lang: Lang): string {
  try {
    return new Intl.DateTimeFormat(lang === 'nl' ? 'nl-NL' : 'en-US', {
      day: 'numeric',
      month: 'short',
    }).format(new Date(ts));
  } catch {
    return '';
  }
}

export const MultiplayerHub: React.FC<MultiplayerHubProps> = ({
  lang,
  colorblind,
  soundEnabled,
  profile,
  onUpdateProfile,
  initialStaticChallengeToken,
  initialCustomPlaylistToken,
  initialOpenPlaylistBuilder = false,
  onClearInitialStaticChallenge,
  onPlaylistCompleted,
}) => {
  const t = UI_TEXT[lang];
  const totalGames = GAMES_CATALOG.length;

  const [hubTab, setHubTab] = useState<'quick' | 'playlist' | 'history'>(
    initialOpenPlaylistBuilder ? 'playlist' : 'quick'
  );

  useEffect(() => {
    if (initialOpenPlaylistBuilder) {
      setHubTab('playlist');
    }
  }, [initialOpenPlaylistBuilder]);

  // Quick 1/3/5-Game Challenge State
  const [staticSelection, setStaticSelection] = useState<MatchGameSelection>('party_mix');
  const [staticRoundCount, setStaticRoundCount] = useState<1 | 3 | 5>(3);
  const [staticRegion, setStaticRegion] = useState<RegionFilter>('World');
  const [staticHardMode, setStaticHardMode] = useState(false);

  // Custom Multi-Game Playlist Builder State (2..10 ordered games)
  const [playlistTitle, setPlaylistTitle] = useState(
    lang === 'nl' ? 'Wereldkaarten Pro' : 'World Maps Pro'
  );
  const [playlistGames, setPlaylistGames] = useState<GameId[]>([
    'landmarks',
    'pinpointer',
    'physicalatlas',
    'antipode',
  ]);
  const [playlistRegion, setPlaylistRegion] = useState<RegionFilter>('World');
  const [playlistHardMode, setPlaylistHardMode] = useState(false);
  const [playlistExactDateSeed, setPlaylistExactDateSeed] = useState<string | null>(null);
  const [copiedInvite, setCopiedInvite] = useState(false);

  // Local History & Rivals
  const [history, setHistory] = useState<ChallengeHistoryRecord[]>(() => loadChallengeHistory());
  const [copiedHistoryId, setCopiedHistoryId] = useState<string | null>(null);
  const rivals = useMemo(() => computeRivalSummaries(history), [history]);

  // Classroom / Quick QR Modal
  const [shareModalPayload, setShareModalPayload] = useState<ChallengeShareModalPayload | null>(null);

  // Active Runners
  const [activeStaticChallenge, setActiveStaticChallenge] = useState<StaticFriendChallenge | null>(
    () => (initialStaticChallengeToken ? decodeStaticChallenge(initialStaticChallengeToken) : null)
  );
  const [activePlaylist, setActivePlaylist] = useState<CustomPlaylistChallenge | null>(() =>
    initialCustomPlaylistToken ? decodeCustomPlaylist(initialCustomPlaylistToken) : null
  );

  const [pasteChallengeInput, setPasteChallengeInput] = useState('');
  const [pasteChallengeError, setPasteChallengeError] = useState<string | null>(null);

  // Guest display name editor
  const [nameInput, setNameInput] = useState(profile.displayName);

  useEffect(() => {
    setNameInput(profile.displayName);
  }, [profile.displayName]);

  // Sync incoming ?c= / ?p= / ?challenge= / ?playlist= tokens from URL
  useEffect(() => {
    if (initialCustomPlaylistToken) {
      const parsed = decodeCustomPlaylist(initialCustomPlaylistToken);
      if (parsed) {
        setActivePlaylist(parsed);
        setActiveStaticChallenge(null);
        onClearInitialStaticChallenge?.();
        return;
      }
    }
    if (initialStaticChallengeToken) {
      const parsed = decodeStaticChallenge(initialStaticChallengeToken);
      if (parsed) {
        setActiveStaticChallenge(parsed);
        setActivePlaylist(null);
        onClearInitialStaticChallenge?.();
      }
    }
  }, [initialStaticChallengeToken, initialCustomPlaylistToken, onClearInitialStaticChallenge]);

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://dailyglobe.nl';

  const buildDraftQuickChallenge = (): StaticFriendChallenge => ({
    v: 3,
    seed: `dg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    gameSelection: staticSelection,
    roundCount: staticRoundCount,
    region: staticRegion,
    hardMode: staticHardMode || undefined,
    hostName: profile.displayName,
    hostColor: profile.avatarColor,
  });

  const handleStartNewStaticChallenge = () => {
    setActivePlaylist(null);
    setActiveStaticChallenge(buildDraftQuickChallenge());
  };

  const handleOpenInstantQuickQr = () => {
    const draft = buildDraftQuickChallenge();
    const title = getChallengeDisplayTitle(draft.gameSelection, lang);
    const shareUrl = buildStaticChallengeUrl(draft, origin);
    const inviteMessage = buildChallengeInviteMessage({
      title,
      shareUrl,
      lang,
      hardMode: Boolean(draft.hardMode),
    });
    setShareModalPayload({
      title,
      subtitle: `${draft.roundCount} ${draft.roundCount === 1 ? (lang === 'nl' ? 'spel' : 'game') : (lang === 'nl' ? 'spellen' : 'games')} · ${getRegionLabel(draft.region, lang)}`,
      shareUrl,
      inviteMessage,
      lang,
      hardMode: Boolean(draft.hardMode),
      defaultClassroomMode: true,
    });
  };

  const buildDraftPlaylist = (): CustomPlaylistChallenge => {
    const seed =
      playlistExactDateSeed ??
      `pl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    return {
      v: 4,
      title:
        playlistTitle.trim().slice(0, 48) ||
        (lang === 'nl' ? 'Eigen Afspeellijst' : 'Custom Playlist'),
      seed,
      games: playlistGames.slice(0, 10),
      region: playlistRegion,
      hardMode: playlistHardMode,
      exactSeed: Boolean(playlistExactDateSeed) || undefined,
      hostName: profile.displayName,
      hostColor: profile.avatarColor,
    };
  };

  const handleStartCustomPlaylist = () => {
    if (playlistGames.length < 2) return;
    setActiveStaticChallenge(null);
    setActivePlaylist(buildDraftPlaylist());
  };

  const handleOpenInstantPlaylistQr = () => {
    if (playlistGames.length < 2) return;
    const draft = buildDraftPlaylist();
    const shareUrl = buildCustomPlaylistUrl(draft, origin);
    const inviteMessage = buildChallengeInviteMessage({
      title: draft.title,
      shareUrl,
      lang,
      hardMode: draft.hardMode,
    });
    setShareModalPayload({
      title: draft.title,
      subtitle: `${draft.games.length} ${lang === 'nl' ? 'spellen' : 'games'} · ${getRegionLabel(draft.region, lang)}`,
      shareUrl,
      inviteMessage,
      lang,
      hardMode: draft.hardMode,
      defaultClassroomMode: true,
    });
  };

  const handleCopyUnplayedPlaylistLink = async () => {
    if (playlistGames.length < 2) return;
    const draft = buildDraftPlaylist();
    const shareUrl = buildCustomPlaylistUrl(draft, origin);
    const msg = buildChallengeInviteMessage({
      title: draft.title,
      shareUrl,
      lang,
      hardMode: draft.hardMode,
    });
    const ok = await copyTextToClipboard(msg);
    if (ok) {
      setCopiedInvite(true);
      setTimeout(() => setCopiedInvite(false), 2200);
    }
  };

  const handleAddGameToPlaylist = (gameId: GameId) => {
    setPlaylistExactDateSeed(null);
    setPlaylistGames((prev) => (prev.length >= 10 ? prev : [...prev, gameId]));
  };

  const handleRemovePlaylistIndex = (idx: number) => {
    setPlaylistExactDateSeed(null);
    setPlaylistGames((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleMovePlaylistItem = (idx: number, dir: -1 | 1) => {
    setPlaylistExactDateSeed(null);
    setPlaylistGames((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const handleApplyTodayDaily5Preset = () => {
    const today = getTodayDateString();
    const ids = generateMiniDailyGames(today);
    setPlaylistTitle(`Mini Daily 5 · ${today}`);
    setPlaylistGames(ids);
    setPlaylistRegion('World');
    setPlaylistHardMode(false);
    setPlaylistExactDateSeed(today);
  };

  const handleOpenPastedChallenge = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = pasteChallengeInput.trim();
    if (!raw) return;

    let playlistToken: string | null = null;
    let challengeToken: string | null = null;

    // Extract first URL if the user pasted a full WhatsApp invite message
    const urlMatch = raw.match(/https?:\/\/\S+/i);
    const candidate = urlMatch ? urlMatch[0] : raw;

    try {
      if (
        candidate.includes('playlist=') ||
        candidate.includes('challenge=') ||
        candidate.includes('?p=') ||
        candidate.includes('&p=') ||
        candidate.includes('?c=') ||
        candidate.includes('&c=')
      ) {
        const u = new URL(
          candidate.startsWith('http') ? candidate : `https://dailyglobe.nl/${candidate}`
        );
        playlistToken = u.searchParams.get('p') || u.searchParams.get('playlist');
        challengeToken = u.searchParams.get('c') || u.searchParams.get('challenge');
      }
    } catch {
      // treat raw as token below
    }

    const parsedPlaylist = decodeCustomPlaylist(playlistToken || candidate);
    if (parsedPlaylist) {
      setPasteChallengeError(null);
      setPasteChallengeInput('');
      setActiveStaticChallenge(null);
      setActivePlaylist(parsedPlaylist);
      return;
    }

    const parsedChallenge = decodeStaticChallenge(challengeToken || candidate);
    if (parsedChallenge) {
      setPasteChallengeError(null);
      setPasteChallengeInput('');
      setActivePlaylist(null);
      setActiveStaticChallenge(parsedChallenge);
      return;
    }

    setPasteChallengeError(
      lang === 'nl'
        ? 'Ongeldige link of code. Plak een uitdagings- of afspeellijstlink (of een heel WhatsApp-bericht).'
        : 'Invalid link or token. Paste a challenge/playlist link or the full invite message.'
    );
  };

  const handleRematch = () => {
    const freshSeed = `${activePlaylist ? 'pl' : 'dg'}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    if (activePlaylist) {
      setActivePlaylist({
        ...activePlaylist,
        v: 4,
        seed: freshSeed,
        exactSeed: false,
        hostName: profile.displayName,
        hostColor: profile.avatarColor,
        hostScore: undefined,
        hostMaxScore: undefined,
        hostRoundScores: undefined,
        entries: undefined,
      });
    } else if (activeStaticChallenge) {
      setActiveStaticChallenge({
        ...activeStaticChallenge,
        v: 3,
        seed: freshSeed,
        exactSeed: false,
        hostName: profile.displayName,
        hostColor: profile.avatarColor,
        hostScore: undefined,
        hostMaxScore: undefined,
        hostRoundScores: undefined,
        entries: undefined,
      });
    }
  };

  const handleRematchFromHistory = (rec: ChallengeHistoryRecord) => {
    const freshSeed = `${rec.kind === 'playlist' ? 'pl' : 'dg'}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    if (rec.kind === 'playlist' && rec.games && rec.games.length >= 2) {
      setActiveStaticChallenge(null);
      setActivePlaylist({
        v: 4,
        title: rec.title,
        seed: freshSeed,
        games: rec.games,
        region: rec.region,
        hardMode: rec.hardMode,
        hostName: profile.displayName,
        hostColor: profile.avatarColor,
      });
      return;
    }
    setActivePlaylist(null);
    setActiveStaticChallenge({
      v: 3,
      seed: freshSeed,
      gameSelection: rec.selection ?? 'party_mix',
      roundCount: rec.roundCount ?? 3,
      region: rec.region,
      hardMode: rec.hardMode || undefined,
      hostName: profile.displayName,
      hostColor: profile.avatarColor,
    });
  };

  if (activePlaylist || activeStaticChallenge) {
    return (
      <StaticFriendChallengeRunner
        challenge={activeStaticChallenge}
        playlist={activePlaylist}
        lang={lang}
        colorblind={colorblind}
        soundEnabled={soundEnabled}
        profile={profile}
        onUpdateProfile={onUpdateProfile}
        onStartRematch={handleRematch}
        onPlaylistCompleted={onPlaylistCompleted}
        onHistoryRecorded={() => setHistory(loadChallengeHistory())}
        onExit={() => {
          setActiveStaticChallenge(null);
          setActivePlaylist(null);
          setHistory(loadChallengeHistory());
        }}
      />
    );
  }

  const locale = lang === 'nl' ? 'nl-NL' : 'en-US';

  return (
    <div className="mx-auto w-full max-w-[1140px] px-4 pb-16 pt-6 sm:px-6 sm:pt-8">
      {/* Header + Guest Profile */}
      <div className="mb-6 flex flex-col justify-between gap-4 border-b border-[#E2E7EE] pb-6 md:flex-row md:items-end dark:border-[#243248]">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F1B2D] dark:text-[#F1F5F9]">
            {t.friendsTitle}
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#526075] dark:text-[#94A3B8]">
            {lang === 'nl'
              ? 'Korte uitdagingslinks, digibord QR-codes, 1-op-1 duels met wraakwedstrijd en groepsklassementen — 100% zonder account.'
              : 'Short challenge links, instant classroom QR codes, 1-on-1 duels with rematches, and group chains — 100% zero-login.'}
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
                className={`h-6 w-6 rounded-full transition-transform ${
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
            className="h-10 w-36 rounded-md border border-[#D4DCE6] bg-[#F7F8FA] px-2.5 text-base font-medium text-[#0F1B2D] focus:border-[#003082] focus:bg-white focus:outline-none sm:h-9 sm:text-sm dark:border-[#243248] dark:bg-[#162238] dark:text-[#F1F5F9] dark:focus:border-[#FFC917]"
          />
        </div>
      </div>

      {/* Mode Switcher: Quick Challenge | Playlist Builder | History & Rivals */}
      <div className="no-scrollbar mb-6 flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setHubTab('quick')}
          data-testid="friends-tab-quick"
          className={`inline-flex h-11 shrink-0 items-center gap-2 rounded-xl px-4 text-sm font-semibold whitespace-nowrap transition-colors ${
            hubTab === 'quick'
              ? 'bg-[#003082] text-white dark:bg-[#FFC917] dark:text-[#0F1B2D]'
              : 'border border-[#D4DCE6] bg-white text-[#334155] hover:bg-[#F1F4F8] dark:border-[#243248] dark:bg-[#111B2E] dark:text-[#CBD5E1]'
          }`}
        >
          <Swords className="h-4 w-4" aria-hidden="true" />
          <span>{lang === 'nl' ? 'Snelle Uitdaging & QR' : 'Quick Challenge & QR'}</span>
        </button>

        <button
          type="button"
          onClick={() => setHubTab('playlist')}
          data-testid="friends-tab-playlist"
          className={`inline-flex h-11 shrink-0 items-center gap-2 rounded-xl px-4 text-sm font-semibold whitespace-nowrap transition-colors ${
            hubTab === 'playlist'
              ? 'bg-[#003082] text-white dark:bg-[#FFC917] dark:text-[#0F1B2D]'
              : 'border border-[#D4DCE6] bg-white text-[#334155] hover:bg-[#F1F4F8] dark:border-[#243248] dark:bg-[#111B2E] dark:text-[#CBD5E1]'
          }`}
        >
          <ListMusic className="h-4 w-4" aria-hidden="true" />
          <span>{lang === 'nl' ? 'Afspeellijst (2–10 spellen)' : 'Playlist Builder (2–10)'}</span>
        </button>

        <button
          type="button"
          onClick={() => setHubTab('history')}
          data-testid="friends-tab-history"
          className={`inline-flex h-11 shrink-0 items-center gap-2 rounded-xl px-4 text-sm font-semibold whitespace-nowrap transition-colors ${
            hubTab === 'history'
              ? 'bg-[#003082] text-white dark:bg-[#FFC917] dark:text-[#0F1B2D]'
              : 'border border-[#D4DCE6] bg-white text-[#334155] hover:bg-[#F1F4F8] dark:border-[#243248] dark:bg-[#111B2E] dark:text-[#CBD5E1]'
          }`}
        >
          <History className="h-4 w-4" aria-hidden="true" />
          <span>
            {lang === 'nl' ? 'Rivalen & Geschiedenis' : 'Rivals & History'}
            {history.length > 0 ? ` (${history.length})` : ''}
          </span>
        </button>
      </div>

      <div className="space-y-6">
        {hubTab === 'quick' && (
          /* QUICK 20-GAME CHALLENGE & INSTANT CLASSROOM QR */
          <div
            data-testid="static-challenge-configurator"
            className="rounded-2xl border border-[#D4DCE6] bg-white p-6 dark:border-[#243248] dark:bg-[#111B2E]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-[#0F1B2D] dark:text-[#F1F5F9]">
                {lang === 'nl'
                  ? `Start een duel of digibord-uitdaging`
                  : `Start a Friend Duel or Classroom Challenge`}
              </h2>
              <span className="text-xs font-medium text-[#047857] dark:text-[#5EEAD4]">
                {lang === 'nl' ? `Alle ${totalGames} spellen · Korte links & QR` : `All ${totalGames} games · Short links & QR`}
              </span>
            </div>
            <p className="mt-1.5 text-sm text-[#526075] dark:text-[#94A3B8]">
              {lang === 'nl'
                ? 'Speel eerst jouw score om een 1-op-1 duel te starten, of maak direct een scanbare QR-code voor vrienden of je klas.'
                : 'Play your score first to set a 1-on-1 target, or open an instant QR code right away for your class or couch group.'}
            </p>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <label
                  htmlFor="static-game-select"
                  className="mb-1.5 block text-xs font-semibold text-[#526075] dark:text-[#94A3B8]"
                >
                  {lang === 'nl'
                    ? `Spel of Mix (alle ${totalGames} spellen)`
                    : `Game or Mix (all ${totalGames} games)`}
                </label>
                <select
                  id="static-game-select"
                  value={staticSelection}
                  onChange={(e) => setStaticSelection(e.target.value as MatchGameSelection)}
                  className="h-12 w-full rounded-lg border border-[#D4DCE6] bg-[#F7F8FA] px-3 text-base font-medium text-[#0F1B2D] sm:h-11 sm:text-sm dark:border-[#243248] dark:bg-[#162238] dark:text-[#F1F5F9]"
                >
                  <option value="party_mix">
                    {getChallengeDisplayTitle('party_mix', lang)}
                  </option>
                  {MULTIPLAYER_GAME_IDS.map((gid) => (
                    <option key={gid} value={gid}>
                      {getChallengeDisplayTitle(gid, lang)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="static-rounds-select"
                  className="mb-1.5 block text-xs font-semibold text-[#526075] dark:text-[#94A3B8]"
                >
                  {lang === 'nl' ? 'Rondes' : 'Rounds'}
                </label>
                <select
                  id="static-rounds-select"
                  value={staticRoundCount}
                  onChange={(e) => setStaticRoundCount(Number(e.target.value) as 1 | 3 | 5)}
                  className="h-12 w-full rounded-lg border border-[#D4DCE6] bg-[#F7F8FA] px-3 text-base font-medium text-[#0F1B2D] sm:h-11 sm:text-sm dark:border-[#243248] dark:bg-[#162238] dark:text-[#F1F5F9]"
                >
                  <option value={1}>{lang === 'nl' ? '1 spel' : '1 game'}</option>
                  <option value={3}>{lang === 'nl' ? '3 spellen' : '3 games'}</option>
                  <option value={5}>{lang === 'nl' ? '5 spellen' : '5 games'}</option>
                </select>
              </div>

              <div className="sm:col-span-3">
                <label
                  htmlFor="static-region-select"
                  className="mb-1.5 block text-xs font-semibold text-[#526075] dark:text-[#94A3B8]"
                >
                  {lang === 'nl' ? 'Regiofilter' : 'Region'}
                </label>
                <select
                  id="static-region-select"
                  value={staticRegion}
                  onChange={(e) => setStaticRegion(e.target.value as RegionFilter)}
                  className="h-12 w-full rounded-lg border border-[#D4DCE6] bg-[#F7F8FA] px-3 text-base font-medium text-[#0F1B2D] sm:h-11 sm:text-sm dark:border-[#243248] dark:bg-[#162238] dark:text-[#F1F5F9]"
                >
                  <option value="World">{lang === 'nl' ? 'Wereldwijd' : 'World'}</option>
                  <option value="Europe">{lang === 'nl' ? 'Europa' : 'Europe'}</option>
                  <option value="Netherlands">{lang === 'nl' ? 'Nederland' : 'Netherlands'}</option>
                </select>
              </div>

              <div className="flex flex-col justify-end sm:col-span-2">
                <button
                  type="button"
                  onClick={() => setStaticHardMode((v) => !v)}
                  aria-pressed={staticHardMode}
                  data-testid="quick-challenge-hardmode-toggle"
                  className={`inline-flex h-12 w-full items-center justify-center gap-1.5 rounded-lg border px-3 text-sm font-semibold transition-colors sm:h-11 ${
                    staticHardMode
                      ? 'border-[#DC2626] bg-[#FEF2F2] text-[#B91C1C] dark:border-[#F97316] dark:bg-[#2A150E] dark:text-[#FDBA74]'
                      : 'border-[#D4DCE6] bg-[#F7F8FA] text-[#334155] hover:bg-[#EEF3FA] dark:border-[#243248] dark:bg-[#162238] dark:text-[#CBD5E1]'
                  }`}
                >
                  <Flame className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {staticHardMode
                      ? lang === 'nl'
                        ? 'Moeilijk'
                        : 'Hard'
                      : lang === 'nl'
                        ? 'Normaal'
                        : 'Normal'}
                  </span>
                </button>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[#E2E7EE] pt-5 dark:border-[#243248]">
              <button
                type="button"
                data-testid="start-static-challenge-btn"
                onClick={handleStartNewStaticChallenge}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#003082] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#002366] dark:bg-[#FFC917] dark:text-[#0F1B2D] dark:hover:bg-[#eab60e]"
              >
                <span>{lang === 'nl' ? 'Speel & daag uit' : 'Play & Challenge'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                data-testid="instant-quick-qr-btn"
                onClick={handleOpenInstantQuickQr}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#003082] bg-white px-4 text-sm font-semibold text-[#003082] transition-colors hover:bg-[#EEF3FA] dark:border-[#60A5FA] dark:bg-[#151F32] dark:text-[#93C5FD]"
              >
                <QrCode className="h-4 w-4" aria-hidden="true" />
                <span>
                  {lang === 'nl' ? 'Directe QR-code (klas / bank)' : 'Instant QR Code (Class / Couch)'}
                </span>
              </button>
            </div>
          </div>
        )}

        {hubTab === 'playlist' && (
          <div
            data-testid="custom-playlist-builder"
            className="rounded-2xl border border-[#D4DCE6] bg-white p-6 dark:border-[#243248] dark:bg-[#111B2E]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-[#0F1B2D] dark:text-[#F1F5F9]">
                {lang === 'nl'
                  ? 'Stel je eigen afspeellijst samen'
                  : 'Build a Shareable Multi-Game Playlist'}
              </h2>
              <span className="text-xs font-medium text-[#047857] dark:text-[#5EEAD4]">
                {lang === 'nl' ? 'Ideaal voor vrienden & klaslokaal' : 'Great for friends & classrooms'}
              </span>
            </div>
            <p className="mt-1.5 text-sm text-[#526075] dark:text-[#94A3B8]">
              {lang === 'nl'
                ? 'Kies 2 tot 10 spellen in jouw volgorde, geef de reeks een naam en deel één korte link of QR-code.'
                : 'Pick 2 to 10 games in any order, name your playlist, and share one compact link or QR code.'}
            </p>

            {/* 1-Click Curated Presets + Today's Mini Daily 5 */}
            <div className="mt-5">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#526075] dark:text-[#94A3B8]">
                <Sparkles className="h-3.5 w-3.5 text-[#D97706] dark:text-[#FFC917]" aria-hidden="true" />
                <span>{lang === 'nl' ? 'Snelle voorinstellingen' : 'Quick Presets'}</span>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                <button
                  type="button"
                  data-testid="preset-today-daily5-btn"
                  onClick={handleApplyTodayDaily5Preset}
                  className="rounded-xl border border-[#003082]/35 bg-[#EEF3FA] p-3 text-left transition-colors hover:border-[#003082] dark:border-[#FFC917]/40 dark:bg-[#1E3A5F]/40 dark:hover:border-[#FFC917]"
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#003082] dark:text-[#FFC917]">
                    <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{lang === 'nl' ? 'Mini Daily 5' : "Today's Daily 5"}</span>
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-[11px] text-[#334155] dark:text-[#CBD5E1]">
                    {lang === 'nl'
                      ? 'De exacte 5 dagelijkse puzzels van vandaag.'
                      : "Today's exact 5 seeded daily puzzles."}
                  </p>
                </button>
                {CURATED_PLAYLIST_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setPlaylistExactDateSeed(null);
                      setPlaylistTitle(lang === 'nl' ? preset.titleNl : preset.titleEn);
                      setPlaylistGames([...preset.games]);
                      setPlaylistRegion(preset.region);
                      setPlaylistHardMode(preset.hardMode);
                    }}
                    className="rounded-xl border border-[#DCE3EC] bg-[#F8FAFC] p-3 text-left transition-colors hover:border-[#003082] hover:bg-[#EEF3FA] dark:border-[#243248] dark:bg-[#0D1627] dark:hover:border-[#FFC917]"
                  >
                    <div className="text-xs font-bold text-[#0F1B2D] dark:text-white">
                      {lang === 'nl' ? preset.titleNl : preset.titleEn}
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-[#526075] dark:text-[#94A3B8]">
                      {lang === 'nl' ? preset.descNl : preset.descEn}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* Playlist Settings Row */}
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-12">
              <div className="sm:col-span-6">
                <label
                  htmlFor="playlist-title-input"
                  className="mb-1.5 block text-xs font-semibold text-[#526075] dark:text-[#94A3B8]"
                >
                  {lang === 'nl' ? 'Titel van afspeellijst' : 'Playlist Title'}
                </label>
                <input
                  id="playlist-title-input"
                  type="text"
                  maxLength={48}
                  value={playlistTitle}
                  onChange={(e) => setPlaylistTitle(e.target.value)}
                  placeholder={lang === 'nl' ? 'bijv. Vrijdagmiddag Aardrijkskunde' : 'e.g. Friday Geography Night'}
                  className="h-12 w-full rounded-lg border border-[#D4DCE6] bg-[#F7F8FA] px-3.5 text-base font-medium text-[#0F1B2D] focus:border-[#003082] focus:bg-white focus:outline-none sm:h-11 sm:text-sm dark:border-[#243248] dark:bg-[#162238] dark:text-[#F1F5F9]"
                />
              </div>

              <div className="sm:col-span-3">
                <label
                  htmlFor="playlist-region-select"
                  className="mb-1.5 block text-xs font-semibold text-[#526075] dark:text-[#94A3B8]"
                >
                  {lang === 'nl' ? 'Regiofilter' : 'Region Filter'}
                </label>
                <select
                  id="playlist-region-select"
                  value={playlistRegion}
                  onChange={(e) => setPlaylistRegion(e.target.value as RegionFilter)}
                  className="h-12 w-full rounded-lg border border-[#D4DCE6] bg-[#F7F8FA] px-3 text-base font-medium text-[#0F1B2D] sm:h-11 sm:text-sm dark:border-[#243248] dark:bg-[#162238] dark:text-[#F1F5F9]"
                >
                  <option value="World">{lang === 'nl' ? 'Wereldwijd' : 'World'}</option>
                  <option value="Europe">{lang === 'nl' ? 'Europa' : 'Europe'}</option>
                  <option value="Netherlands">{lang === 'nl' ? 'Nederland' : 'Netherlands'}</option>
                </select>
              </div>

              <div className="flex flex-col justify-end sm:col-span-3">
                <button
                  type="button"
                  onClick={() => setPlaylistHardMode((v) => !v)}
                  aria-pressed={playlistHardMode}
                  className={`inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg border px-3 text-sm font-semibold transition-colors sm:h-11 ${
                    playlistHardMode
                      ? 'border-[#DC2626] bg-[#FEF2F2] text-[#B91C1C] dark:border-[#F97316] dark:bg-[#2A150E] dark:text-[#FDBA74]'
                      : 'border-[#D4DCE6] bg-[#F7F8FA] text-[#334155] hover:bg-[#EEF3FA] dark:border-[#243248] dark:bg-[#162238] dark:text-[#CBD5E1]'
                  }`}
                >
                  <Flame className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {playlistHardMode
                      ? lang === 'nl'
                        ? 'Moeilijk: AAN'
                        : 'Hard Mode: ON'
                      : lang === 'nl'
                        ? 'Moeilijke modus'
                        : 'Hard Mode'}
                  </span>
                </button>
              </div>
            </div>

            {/* Ordered Queue & 20-Game Picker */}
            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="rounded-xl border border-[#DCE3EC] bg-[#F8FAFC] p-4 lg:col-span-5 dark:border-[#243248] dark:bg-[#0D1627]">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#526075] dark:text-[#94A3B8]">
                    {lang === 'nl' ? 'Jouw volgorde' : 'Playlist Order'} ({playlistGames.length}/10)
                  </span>
                  {playlistGames.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setPlaylistExactDateSeed(null);
                        setPlaylistGames([]);
                      }}
                      className="text-xs font-semibold text-[#B91C1C] hover:underline dark:text-[#FCA5A5]"
                    >
                      {lang === 'nl' ? 'Wissen' : 'Clear'}
                    </button>
                  )}
                </div>

                {playlistGames.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-[#CBD5E1] px-3 py-6 text-center text-xs text-[#64748B] dark:border-[#334155] dark:text-[#94A3B8]">
                    {lang === 'nl'
                      ? 'Klik rechts op minstens 2 spellen om je afspeellijst te vullen.'
                      : 'Click at least 2 games on the right to build your playlist.'}
                  </p>
                ) : (
                  <ol className="space-y-1.5">
                    {playlistGames.map((gid, idx) => {
                      const meta = GAMES_CATALOG.find((g) => g.id === gid);
                      return (
                        <li
                          key={`${gid}-${idx}`}
                          className="flex items-center justify-between gap-2 rounded-lg border border-[#E2E7EE] bg-white px-3 py-2 text-xs dark:border-[#243248] dark:bg-[#111B2E]"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span className="font-mono font-bold text-[#003082] tabular-nums dark:text-[#FFC917]">
                              {idx + 1}.
                            </span>
                            <span className="truncate font-semibold text-[#0F1B2D] dark:text-[#F1F5F9]">
                              {meta ? getGameName(meta, lang) : gid}
                            </span>
                          </div>
                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMovePlaylistItem(idx, -1)}
                              aria-label="Move up"
                              className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#E2E7EE] text-[#526075] hover:bg-[#F1F4F8] disabled:opacity-35 sm:h-8 sm:w-8 dark:border-[#243248] dark:text-[#94A3B8]"
                            >
                              <ChevronUp className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === playlistGames.length - 1}
                              onClick={() => handleMovePlaylistItem(idx, 1)}
                              aria-label="Move down"
                              className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#E2E7EE] text-[#526075] hover:bg-[#F1F4F8] disabled:opacity-35 sm:h-8 sm:w-8 dark:border-[#243248] dark:text-[#94A3B8]"
                            >
                              <ChevronDown className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemovePlaylistIndex(idx)}
                              aria-label="Remove game"
                              className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#FECACA] text-[#B91C1C] hover:bg-[#FEF2F2] sm:h-8 sm:w-8 dark:border-[#7F1D1D] dark:text-[#FCA5A5]"
                            >
                              <Trash2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>

              {/* 20-Game Catalog Picker */}
              <div className="lg:col-span-7">
                <div className="mb-2 text-xs font-semibold text-[#526075] dark:text-[#94A3B8]">
                  {lang === 'nl'
                    ? `Voeg spellen toe (alle ${totalGames} spellen)`
                    : `Add Games (all ${totalGames} games)`}
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {GAMES_CATALOG.map((meta) => {
                    const countInQueue = playlistGames.filter((g) => g === meta.id).length;
                    return (
                      <button
                        key={meta.id}
                        type="button"
                        disabled={playlistGames.length >= 10}
                        onClick={() => handleAddGameToPlaylist(meta.id)}
                        className="flex min-h-[42px] items-center justify-between gap-2 rounded-lg border border-[#DCE3EC] bg-white px-3 py-2 text-left text-xs transition-colors hover:border-[#003082] hover:bg-[#EEF3FA] disabled:opacity-45 dark:border-[#243248] dark:bg-[#0D1627] dark:hover:border-[#FFC917]"
                      >
                        <span className="truncate font-semibold text-[#0F1B2D] dark:text-[#F1F5F9]">
                          {getGameName(meta, lang)}
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] font-bold text-[#003082] dark:text-[#93C5FD]">
                          {countInQueue > 0 && <span>{countInQueue}×</span>}
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[#E2E7EE] pt-5 dark:border-[#243248]">
              <button
                type="button"
                disabled={playlistGames.length < 2}
                data-testid="start-custom-playlist-btn"
                onClick={handleStartCustomPlaylist}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#003082] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#002366] disabled:cursor-not-allowed disabled:opacity-45 dark:bg-[#FFC917] dark:text-[#0F1B2D] dark:hover:bg-[#eab60e]"
              >
                <span>
                  {lang === 'nl'
                    ? `Speel & Deel (${playlistGames.length} spellen)`
                    : `Play & Share (${playlistGames.length} games)`}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                disabled={playlistGames.length < 2}
                data-testid="playlist-instant-qr-btn"
                onClick={handleOpenInstantPlaylistQr}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#003082] bg-white px-4 text-sm font-semibold text-[#003082] transition-colors hover:bg-[#EEF3FA] disabled:cursor-not-allowed disabled:opacity-45 dark:border-[#60A5FA] dark:bg-[#151F32] dark:text-[#93C5FD]"
              >
                <QrCode className="h-4 w-4" aria-hidden="true" />
                <span>{lang === 'nl' ? 'Toon QR-code (klas)' : 'Instant QR (Classroom)'}</span>
              </button>

              <button
                type="button"
                disabled={playlistGames.length < 2}
                data-testid="copy-unplayed-playlist-btn"
                onClick={handleCopyUnplayedPlaylistLink}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#D4DCE6] bg-white px-4 text-sm font-semibold text-[#0F1B2D] transition-colors hover:bg-[#F1F4F8] disabled:cursor-not-allowed disabled:opacity-45 dark:border-[#334155] dark:bg-[#151F32] dark:text-[#E2E8F0]"
              >
                {copiedInvite ? <Check className="h-4 w-4 text-[#0D9488]" /> : <Copy className="h-4 w-4" />}
                <span>
                  {copiedInvite
                    ? lang === 'nl'
                      ? 'Uitnodiging gekopieerd!'
                      : 'Invite copied!'
                    : lang === 'nl'
                      ? 'Kopieer link'
                      : 'Copy Invite'}
                </span>
              </button>
            </div>
          </div>
        )}

        {hubTab === 'history' && (
          <div data-testid="friends-history-panel" className="space-y-6">
            {/* Rival Win/Loss Records */}
            <section className="rounded-2xl border border-[#D4DCE6] bg-white p-6 dark:border-[#243248] dark:bg-[#111B2E]">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-[#0F1B2D] dark:text-[#F1F5F9]">
                  {lang === 'nl' ? 'Jouw Rivalen (W–G–V)' : 'Your Rivals (W–T–L)'}
                </h2>
                <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {lang === 'nl' ? 'Lokaal opgeslagen op dit apparaat' : 'Saved locally on this device'}
                </span>
              </div>

              {rivals.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[#CBD5E1] px-4 py-8 text-center text-sm text-[#64748B] dark:border-[#334155] dark:text-[#94A3B8]">
                  {lang === 'nl'
                    ? 'Speel een uitdagingslink van een vriend om hier jullie onderlinge stand (W–G–V) bij te houden.'
                    : 'Play a challenge link from a friend to automatically track your head-to-head W–T–L record here.'}
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {rivals.map((rival) => (
                    <div
                      key={rival.key}
                      data-testid={`rival-card-${rival.key}`}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-[#E2E7EE] bg-[#F8FAFC] p-4 dark:border-[#243248] dark:bg-[#0D1627]"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                          style={{ backgroundColor: rival.color }}
                        >
                          {rival.name.slice(0, 2).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-bold text-[#0F1B2D] dark:text-white">
                            {rival.name}
                          </div>
                          <div className="font-mono text-xs text-[#526075] tabular-nums dark:text-[#94A3B8]">
                            {rival.wins}W – {rival.ties}{lang === 'nl' ? 'G' : 'T'} – {rival.losses}{lang === 'nl' ? 'V' : 'L'} ·{' '}
                            <span
                              className={
                                rival.avgMargin > 0
                                  ? 'font-semibold text-[#047857] dark:text-[#5EEAD4]'
                                  : rival.avgMargin < 0
                                    ? 'font-semibold text-[#B91C1C] dark:text-[#FCA5A5]'
                                    : ''
                              }
                            >
                              {rival.avgMargin > 0 ? `+${rival.avgMargin}` : rival.avgMargin} {lang === 'nl' ? 'gem.' : 'avg'}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center justify-between border-t border-[#E2E7EE] pt-2.5 dark:border-[#243248]">
                        <span className="truncate text-xs text-[#64748B] dark:text-[#94A3B8]">
                          {rival.lastRecord.title}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRematchFromHistory(rival.lastRecord)}
                          className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg bg-[#003082] px-3 text-xs font-semibold text-white hover:bg-[#002366] dark:bg-[#FFC917] dark:text-[#0F1B2D]"
                        >
                          <RefreshCw className="h-3 w-3" aria-hidden="true" />
                          <span>{lang === 'nl' ? 'Wraak' : 'Rematch'}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Recent Challenges Log */}
            <section className="rounded-2xl border border-[#D4DCE6] bg-white p-6 dark:border-[#243248] dark:bg-[#111B2E]">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-[#0F1B2D] dark:text-[#F1F5F9]">
                  {lang === 'nl' ? 'Recente Uitdagingen' : 'Recent Challenges'}
                </h2>
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setHistory(clearChallengeHistory())}
                    className="text-xs font-semibold text-[#B91C1C] hover:underline dark:text-[#FCA5A5]"
                  >
                    {lang === 'nl' ? 'Geschiedenis wissen' : 'Clear history'}
                  </button>
                )}
              </div>

              {history.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[#CBD5E1] px-4 py-8 text-center text-sm text-[#64748B] dark:border-[#334155] dark:text-[#94A3B8]">
                  {lang === 'nl'
                    ? 'Nog geen uitdagingen gespeeld. Start een snelle uitdaging of speel een afspeellijst om hier je overzicht op te bouwen.'
                    : 'No challenges played yet. Start a quick challenge or playlist to build your local history.'}
                </p>
              ) : (
                <div className="divide-y divide-[#E2E7EE] dark:divide-[#243248]">
                  {history.map((rec) => {
                    const oppLabel =
                      rec.opponents.length === 0
                        ? lang === 'nl'
                          ? 'Aangemaakte uitdaging'
                          : 'Hosted challenge'
                        : rec.opponents.length === 1
                          ? `vs ${rec.opponents[0].name} (${rec.opponents[0].score.toLocaleString(locale)})`
                          : lang === 'nl'
                            ? `Groep (${rec.opponents.length + 1} spelers)`
                            : `Group (${rec.opponents.length + 1} players)`;

                    const outcomeText =
                      rec.outcome === 'win'
                        ? lang === 'nl'
                          ? 'Gewonnen'
                          : 'Won'
                        : rec.outcome === 'loss'
                          ? lang === 'nl'
                            ? 'Verloren'
                            : 'Lost'
                          : rec.outcome === 'tie'
                            ? lang === 'nl'
                              ? 'Gelijkspel'
                              : 'Tie'
                            : lang === 'nl'
                              ? 'Gedeeld'
                              : 'Hosted';

                    const outcomeColor =
                      rec.outcome === 'win'
                        ? 'text-[#047857] dark:text-[#5EEAD4]'
                        : rec.outcome === 'loss'
                          ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                          : rec.outcome === 'tie'
                            ? 'text-[#B45309] dark:text-[#FCD34D]'
                            : 'text-[#526075] dark:text-[#94A3B8]';

                    return (
                      <div
                        key={rec.id}
                        className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className="truncate text-sm font-bold text-[#0F1B2D] dark:text-white">
                              {rec.title}
                            </span>
                            <span className={`inline-flex items-center gap-1 text-xs font-semibold ${outcomeColor}`}>
                              {rec.outcome === 'win' && <Trophy className="h-3 w-3" aria-hidden="true" />}
                              <span>{outcomeText}</span>
                            </span>
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
                            <span className="font-mono font-semibold text-[#003082] tabular-nums dark:text-[#FFC917]">
                              {rec.myScore.toLocaleString(locale)} / {rec.myMaxScore.toLocaleString(locale)}
                            </span>
                            <span>·</span>
                            <span>{oppLabel}</span>
                            {rec.hardMode && (
                              <>
                                <span>·</span>
                                <span>{lang === 'nl' ? 'Moeilijke modus' : 'Hard Mode'}</span>
                              </>
                            )}
                            <span>·</span>
                            <span>{formatShortDate(rec.createdAt, lang)}</span>
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              const msg = buildChallengeInviteMessage({
                                title: rec.title,
                                shareUrl: rec.shareUrl,
                                lang,
                                score: rec.myScore,
                                maxScore: rec.myMaxScore,
                                hardMode: rec.hardMode,
                                groupCount: rec.opponents.length + 1,
                              });
                              const ok = await copyTextToClipboard(msg);
                              if (ok) {
                                setCopiedHistoryId(rec.id);
                                setTimeout(() => setCopiedHistoryId(null), 2000);
                              }
                            }}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-white px-3 text-xs font-semibold text-[#003082] hover:bg-[#EEF3FA] dark:border-[#334155] dark:bg-[#162238] dark:text-[#93C5FD]"
                          >
                            {copiedHistoryId === rec.id ? (
                              <Check className="h-3.5 w-3.5 text-[#0D9488]" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                            <span>{copiedHistoryId === rec.id ? (lang === 'nl' ? 'Gekopieerd' : 'Copied') : (lang === 'nl' ? 'Kopieer' : 'Copy')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const inviteMessage = buildChallengeInviteMessage({
                                title: rec.title,
                                shareUrl: rec.shareUrl,
                                lang,
                                score: rec.myScore,
                                maxScore: rec.myMaxScore,
                                hardMode: rec.hardMode,
                                groupCount: rec.opponents.length + 1,
                              });
                              setShareModalPayload({
                                title: rec.title,
                                subtitle: `${getRegionLabel(rec.region, lang)} · ${oppLabel}`,
                                shareUrl: rec.shareUrl,
                                inviteMessage,
                                lang,
                                hardMode: rec.hardMode,
                                groupCount: rec.opponents.length >= 1 ? rec.opponents.length + 1 : undefined,
                                scoreLabel: `${rec.myScore.toLocaleString(locale)} / ${rec.myMaxScore.toLocaleString(locale)} ${lang === 'nl' ? 'pt' : 'pts'}`,
                              });
                            }}
                            aria-label="Show QR"
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-white px-3 text-xs font-semibold text-[#0F1B2D] hover:bg-[#F1F4F8] dark:border-[#334155] dark:bg-[#162238] dark:text-[#E2E8F0]"
                          >
                            <QrCode className="h-3.5 w-3.5" />
                            <span>QR</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRematchFromHistory(rec)}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#FFC917] px-3 text-xs font-bold text-[#0F1B2D] hover:bg-[#eab60e]"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                            <span>{lang === 'nl' ? 'Wraak' : 'Rematch'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {/* Open Received Static Challenge OR Custom Playlist Link (supports short ?c= / ?p=, legacy links, or full chat message) */}
        <div className="rounded-2xl border border-[#D4DCE6] bg-white p-5 dark:border-[#243248] dark:bg-[#111B2E]">
          <form onSubmit={handleOpenPastedChallenge} className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label
                htmlFor="paste-static-challenge"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#526075] dark:text-[#94A3B8]"
              >
                <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {lang === 'nl'
                    ? 'Uitdagingslink ontvangen? Plak de link, code of het hele WhatsApp-bericht hier'
                    : 'Received a challenge link? Paste the short URL, token, or full chat message here'}
                </span>
              </label>
              <input
                id="paste-static-challenge"
                type="text"
                value={pasteChallengeInput}
                onChange={(e) => setPasteChallengeInput(e.target.value)}
                placeholder="https://dailyglobe.nl/?c=..."
                className="h-12 w-full rounded-lg border border-[#D4DCE6] bg-[#F7F8FA] px-3.5 text-base text-[#0F1B2D] focus:border-[#003082] focus:bg-white focus:outline-none sm:h-11 sm:text-sm dark:border-[#243248] dark:bg-[#162238] dark:text-[#F1F5F9]"
              />
            </div>
            <button
              type="submit"
              disabled={!pasteChallengeInput.trim()}
              className="min-h-[44px] shrink-0 rounded-lg border border-[#003082] bg-white px-5 text-sm font-semibold text-[#003082] hover:bg-[#EEF3FA] disabled:opacity-45 dark:border-[#60A5FA] dark:bg-[#151F32] dark:text-[#93C5FD]"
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

      <ChallengeShareModal
        payload={shareModalPayload}
        onClose={() => setShareModalPayload(null)}
      />
    </div>
  );
};
