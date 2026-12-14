import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Flame,
  Link2,
  ListMusic,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { GAMES_CATALOG, GameId, Lang, UI_TEXT, getGameName } from '../data/i18n';
import { RegionFilter } from '../engine/gameLogic';
import {
  CURATED_PLAYLIST_PRESETS,
  CustomPlaylistChallenge,
  MULTIPLAYER_GAME_IDS,
  MatchGameSelection,
  StaticFriendChallenge,
  buildCustomPlaylistUrl,
  decodeCustomPlaylist,
  decodeStaticChallenge,
} from '../engine/multiplayerTypes';
import { AVATAR_COLORS, PlayerProfile } from '../utils/storage';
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

function getSelectionLabel(sel: MatchGameSelection, lang: Lang, totalCount = GAMES_CATALOG.length): string {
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
  initialStaticChallengeToken,
  initialCustomPlaylistToken,
  initialOpenPlaylistBuilder = false,
  onClearInitialStaticChallenge,
  onPlaylistCompleted,
}) => {
  const t = UI_TEXT[lang];
  const totalGames = GAMES_CATALOG.length;

  const [hubTab, setHubTab] = useState<'playlist' | 'quick'>('playlist');

  useEffect(() => {
    if (initialOpenPlaylistBuilder) {
      setHubTab('playlist');
    }
  }, [initialOpenPlaylistBuilder]);

  // Quick 1/3/5-Game Challenge State
  const [staticSelection, setStaticSelection] = useState<MatchGameSelection>('party_mix');
  const [staticRoundCount, setStaticRoundCount] = useState<1 | 3 | 5>(3);
  const [staticRegion, setStaticRegion] = useState<RegionFilter>('World');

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
  const [copiedInvite, setCopiedInvite] = useState(false);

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

  // Sync incoming ?challenge= or ?playlist= tokens from URL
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

  const handleStartNewStaticChallenge = () => {
    const seed = `dg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    setActivePlaylist(null);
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

  const buildDraftPlaylist = (): CustomPlaylistChallenge => {
    const seed = `pl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    return {
      v: 2,
      title:
        playlistTitle.trim().slice(0, 48) ||
        (lang === 'nl' ? 'Eigen Afspeellijst' : 'Custom Playlist'),
      seed,
      games: playlistGames.slice(0, 10),
      region: playlistRegion,
      hardMode: playlistHardMode,
      hostName: profile.displayName,
      hostColor: profile.avatarColor,
    };
  };

  const handleStartCustomPlaylist = () => {
    if (playlistGames.length < 2) return;
    setActiveStaticChallenge(null);
    setActivePlaylist(buildDraftPlaylist());
  };

  const handleCopyUnplayedPlaylistLink = async () => {
    if (playlistGames.length < 2) return;
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://dailyglobe.nl';
    const url = buildCustomPlaylistUrl(buildDraftPlaylist(), origin);
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // ignore clipboard errors
    }
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 2200);
  };

  const handleAddGameToPlaylist = (gameId: GameId) => {
    setPlaylistGames((prev) => (prev.length >= 10 ? prev : [...prev, gameId]));
  };

  const handleRemovePlaylistIndex = (idx: number) => {
    setPlaylistGames((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleMovePlaylistItem = (idx: number, dir: -1 | 1) => {
    setPlaylistGames((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const handleOpenPastedChallenge = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = pasteChallengeInput.trim();
    if (!raw) return;

    let playlistToken: string | null = null;
    let challengeToken: string | null = null;

    try {
      if (raw.includes('playlist=') || raw.includes('challenge=')) {
        const u = new URL(raw.startsWith('http') ? raw : `https://dailyglobe.nl/${raw}`);
        playlistToken = u.searchParams.get('playlist');
        challengeToken = u.searchParams.get('challenge');
      }
    } catch {
      // treat raw as token below
    }

    const parsedPlaylist = decodeCustomPlaylist(playlistToken || raw);
    if (parsedPlaylist) {
      setPasteChallengeError(null);
      setPasteChallengeInput('');
      setActiveStaticChallenge(null);
      setActivePlaylist(parsedPlaylist);
      return;
    }

    const parsedChallenge = decodeStaticChallenge(challengeToken || raw);
    if (parsedChallenge) {
      setPasteChallengeError(null);
      setPasteChallengeInput('');
      setActivePlaylist(null);
      setActiveStaticChallenge(parsedChallenge);
      return;
    }

    setPasteChallengeError(
      lang === 'nl'
        ? 'Ongeldige link of code. Plak een volledige uitdagings- of afspeellijstlink.'
        : 'Invalid link or token. Paste a full challenge or playlist link.'
    );
  };

  const handleRematch = () => {
    const freshSeed = `${activePlaylist ? 'pl' : 'dg'}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    if (activePlaylist) {
      setActivePlaylist({
        ...activePlaylist,
        seed: freshSeed,
        hostName: profile.displayName,
        hostColor: profile.avatarColor,
        hostScore: undefined,
        hostMaxScore: undefined,
        hostRoundScores: undefined,
      });
    } else if (activeStaticChallenge) {
      setActiveStaticChallenge({
        ...activeStaticChallenge,
        seed: freshSeed,
        exactSeed: false,
        hostName: profile.displayName,
        hostColor: profile.avatarColor,
        hostScore: undefined,
        hostMaxScore: undefined,
        hostRoundScores: undefined,
      });
    }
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
        onExit={() => {
          setActiveStaticChallenge(null);
          setActivePlaylist(null);
        }}
      />
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1140px] px-4 pb-16 pt-8 sm:px-6">
      {/* Header + Guest Name */}
      <div className="mb-6 flex flex-col justify-between gap-4 border-b border-[#E2E7EE] pb-6 md:flex-row md:items-end dark:border-[#243248]">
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

      {/* Mode Switcher: Custom Playlist Builder | Quick 1/3/5 Challenge */}
      <div className="mb-6 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setHubTab('playlist')}
          data-testid="friends-tab-playlist"
          className={`inline-flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors ${
            hubTab === 'playlist'
              ? 'bg-[#003082] text-white dark:bg-[#FFC917] dark:text-[#0F1B2D]'
              : 'border border-[#D4DCE6] bg-white text-[#334155] hover:bg-[#F1F4F8] dark:border-[#243248] dark:bg-[#111B2E] dark:text-[#CBD5E1]'
          }`}
        >
          <ListMusic className="h-4 w-4" aria-hidden="true" />
          <span>{lang === 'nl' ? 'Afspeellijst Bouwer (2–10 spellen)' : 'Custom Playlist Builder (2–10 games)'}</span>
        </button>
        <button
          type="button"
          onClick={() => setHubTab('quick')}
          data-testid="friends-tab-quick"
          className={`inline-flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors ${
            hubTab === 'quick'
              ? 'bg-[#003082] text-white dark:bg-[#FFC917] dark:text-[#0F1B2D]'
              : 'border border-[#D4DCE6] bg-white text-[#334155] hover:bg-[#F1F4F8] dark:border-[#243248] dark:bg-[#111B2E] dark:text-[#CBD5E1]'
          }`}
        >
          <Link2 className="h-4 w-4" aria-hidden="true" />
          <span>{lang === 'nl' ? 'Snelle Uitdaging & Party Mix' : 'Quick Challenge & Party Mix'}</span>
        </button>
      </div>

      <div className="space-y-6">
        {hubTab === 'playlist' ? (
          <div
            data-testid="custom-playlist-builder"
            className="rounded-2xl border border-[#D4DCE6] bg-white p-6 dark:border-[#243248] dark:bg-[#111B2E]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="inline-flex items-center gap-2 font-display text-xl font-bold text-[#0F1B2D] dark:text-[#F1F5F9]">
                <ListMusic className="h-5 w-5 text-[#003082] dark:text-[#FFC917]" aria-hidden="true" />
                <span>
                  {lang === 'nl'
                    ? 'Stel je eigen Multi-Game Afspeellijst samen'
                    : 'Build a Shareable Multi-Game Playlist'}
                </span>
              </h2>
              <span className="text-xs font-medium text-[#047857] dark:text-[#5EEAD4]">
                {lang === 'nl' ? 'Ideaal voor vrienden & klaslokaal' : 'Great for friends & classrooms'}
              </span>
            </div>
            <p className="mt-1.5 text-sm text-[#526075] dark:text-[#94A3B8]">
              {lang === 'nl'
                ? 'Kies 2 tot 10 spellen in jouw eigen volgorde, geef de reeks een naam en deel één statische link. Iedereen speelt exact dezelfde puzzels.'
                : 'Pick 2 to 10 games in any order, name your playlist, and share one static link. Everyone plays the exact same seeded puzzles.'}
            </p>

            {/* 1-Click Curated Presets */}
            <div className="mt-5">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#526075] dark:text-[#94A3B8]">
                <Sparkles className="h-3.5 w-3.5 text-[#D97706] dark:text-[#FFC917]" aria-hidden="true" />
                <span>{lang === 'nl' ? 'Snelle voorinstellingen' : 'Quick Presets'}</span>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {CURATED_PLAYLIST_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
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
                  className="h-11 w-full rounded-lg border border-[#D4DCE6] bg-[#F7F8FA] px-3.5 text-sm font-medium text-[#0F1B2D] focus:border-[#003082] focus:bg-white focus:outline-none dark:border-[#243248] dark:bg-[#162238] dark:text-[#F1F5F9]"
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
                  className="h-11 w-full rounded-lg border border-[#D4DCE6] bg-[#F7F8FA] px-3 text-sm font-medium text-[#0F1B2D] dark:border-[#243248] dark:bg-[#162238] dark:text-[#F1F5F9]"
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
                  className={`inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border px-3 text-sm font-semibold transition-colors ${
                    playlistHardMode
                      ? 'border-[#DC2626] bg-[#FEF2F2] text-[#B91C1C] dark:border-[#F97316] dark:bg-[#2A150E] dark:text-[#FDBA74]'
                      : 'border-[#D4DCE6] bg-[#F7F8FA] text-[#334155] hover:bg-[#EEF3FA] dark:border-[#243248] dark:bg-[#162238] dark:text-[#CBD5E1]'
                  }`}
                >
                  <Flame className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {playlistHardMode
                      ? lang === 'nl'
                        ? 'Hard Mode: AAN'
                        : 'Hard Mode: ON'
                      : 'Hard Mode'}
                  </span>
                </button>
              </div>
            </div>

            {/* Ordered Queue & 20-Game Picker */}
            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Selected Ordered Sequence */}
              <div className="rounded-xl border border-[#DCE3EC] bg-[#F8FAFC] p-4 lg:col-span-5 dark:border-[#243248] dark:bg-[#0D1627]">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#526075] dark:text-[#94A3B8]">
                    {lang === 'nl' ? 'Jouw volgorde' : 'Playlist Order'} ({playlistGames.length}/10)
                  </span>
                  {playlistGames.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setPlaylistGames([])}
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
                <div className="mb-2 text-xs font-bold uppercase tracking-wider text-[#526075] dark:text-[#94A3B8]">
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
                        className="flex items-center justify-between gap-2 rounded-lg border border-[#DCE3EC] bg-white px-3 py-2 text-left text-xs transition-colors hover:border-[#003082] hover:bg-[#EEF3FA] disabled:opacity-45 dark:border-[#243248] dark:bg-[#0D1627] dark:hover:border-[#FFC917]"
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
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#003082] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#002366] disabled:cursor-not-allowed disabled:opacity-45 dark:bg-[#FFC917] dark:text-[#0F1B2D] dark:hover:bg-[#eab60e]"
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
                data-testid="copy-unplayed-playlist-btn"
                onClick={handleCopyUnplayedPlaylistLink}
                className="inline-flex h-11 items-center gap-2 rounded-lg border border-[#003082] bg-white px-4 text-sm font-semibold text-[#003082] transition-colors hover:bg-[#EEF3FA] disabled:cursor-not-allowed disabled:opacity-45 dark:border-[#60A5FA] dark:bg-[#151F32] dark:text-[#93C5FD]"
              >
                {copiedInvite ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>
                  {copiedInvite
                    ? lang === 'nl'
                      ? 'Directe link gekopieerd!'
                      : 'Direct link copied!'
                    : lang === 'nl'
                      ? 'Kopieer link direct (voor klas/vrienden)'
                      : 'Copy direct link (for class/friends)'}
                </span>
              </button>
            </div>
          </div>
        ) : (
          /* 100% STATIC 20-GAME QUICK CHALLENGE CONFIGURATOR */
          <div
            data-testid="static-challenge-configurator"
            className="rounded-2xl border border-[#D4DCE6] bg-white p-6 dark:border-[#243248] dark:bg-[#111B2E]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="inline-flex items-center gap-2 font-display text-xl font-bold text-[#0F1B2D] dark:text-[#F1F5F9]">
                <Link2 className="h-5 w-5 text-[#003082] dark:text-[#FFC917]" aria-hidden="true" />
                <span>
                  {lang === 'nl'
                    ? `Daag vrienden uit — Alle ${totalGames} spellen`
                    : `Challenge Friends — All ${totalGames} Games`}
                </span>
              </h2>
              <span className="text-xs font-medium text-[#047857] dark:text-[#5EEAD4]">
                {lang === 'nl' ? 'Zonder account of server' : 'No account or server required'}
              </span>
            </div>
            <p className="mt-1.5 text-sm text-[#526075] dark:text-[#94A3B8]">
              {lang === 'nl'
                ? `Kies één van de ${totalGames} spellen of Party Mix, speel eerst jouw rondes en deel de gegenereerde link. Je vriend speelt exact dezelfde puzzels en ziet direct wie wint.`
                : `Pick any of the ${totalGames} games or Party Mix, play your rounds first, and share the generated link. Your friend plays the exact same seeded puzzles and sees the head-to-head winner.`}
            </p>

            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-3">
              <div>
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
        )}

        {/* Open Received Static Challenge OR Custom Playlist Link */}
        <div className="rounded-2xl border border-[#D4DCE6] bg-white p-5 dark:border-[#243248] dark:bg-[#111B2E]">
          <form onSubmit={handleOpenPastedChallenge} className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label
                htmlFor="paste-static-challenge"
                className="mb-1.5 block text-xs font-semibold text-[#526075] dark:text-[#94A3B8]"
              >
                {lang === 'nl'
                  ? 'Uitdagings- of afspeellijstlink ontvangen? Plak de link of code hier'
                  : 'Received a challenge or playlist link? Paste link or token here'}
              </label>
              <input
                id="paste-static-challenge"
                type="text"
                value={pasteChallengeInput}
                onChange={(e) => setPasteChallengeInput(e.target.value)}
                placeholder="https://dailyglobe.nl/vrienden?playlist=..."
                className="h-11 w-full rounded-lg border border-[#D4DCE6] bg-[#F7F8FA] px-3.5 text-sm text-[#0F1B2D] focus:border-[#003082] focus:bg-white focus:outline-none dark:border-[#243248] dark:bg-[#162238] dark:text-[#F1F5F9]"
              />
            </div>
            <button
              type="submit"
              disabled={!pasteChallengeInput.trim()}
              className="h-11 shrink-0 rounded-lg border border-[#003082] bg-white px-5 text-sm font-semibold text-[#003082] hover:bg-[#EEF3FA] disabled:opacity-45 dark:border-[#60A5FA] dark:bg-[#151F32] dark:text-[#93C5FD]"
            >
              {lang === 'nl' ? 'Open link' : 'Open Link'}
            </button>
          </form>
          {pasteChallengeError && (
            <p className="mt-2 text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5]" role="alert">
              {pasteChallengeError}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
