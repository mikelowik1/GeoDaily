import React, { useEffect, useState } from 'react';
import { ArrowRight, Link2 } from 'lucide-react';
import { GAMES_CATALOG, Lang, UI_TEXT, getGameName } from '../data/i18n';
import { RegionFilter } from '../engine/gameLogic';
import {
  MULTIPLAYER_GAME_IDS,
  MatchGameSelection,
  StaticFriendChallenge,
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
  initialStaticChallengeToken,
  onClearInitialStaticChallenge,
}) => {
  const t = UI_TEXT[lang];

  // 100% Static 18-Game Challenge State
  const [staticSelection, setStaticSelection] = useState<MatchGameSelection>('party_mix');
  const [staticRoundCount, setStaticRoundCount] = useState<1 | 3 | 5>(3);
  const [staticRegion, setStaticRegion] = useState<RegionFilter>('World');
  const [activeStaticChallenge, setActiveStaticChallenge] = useState<StaticFriendChallenge | null>(
    () => (initialStaticChallengeToken ? decodeStaticChallenge(initialStaticChallengeToken) : null)
  );
  const [pasteChallengeInput, setPasteChallengeInput] = useState('');
  const [pasteChallengeError, setPasteChallengeError] = useState<string | null>(null);

  // Guest display name editor
  const [nameInput, setNameInput] = useState(profile.displayName);

  useEffect(() => {
    setNameInput(profile.displayName);
  }, [profile.displayName]);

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

      {/* 100% STATIC 18-GAME FRIEND CHALLENGE CONFIGURATOR */}
      <div data-testid="static-challenge-configurator" className="space-y-6">
        <div className="rounded-2xl border border-[#D4DCE6] bg-white p-6 dark:border-[#243248] dark:bg-[#111B2E]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="inline-flex items-center gap-2 font-display text-xl font-bold text-[#0F1B2D] dark:text-[#F1F5F9]">
              <Link2 className="h-5 w-5 text-[#003082] dark:text-[#FFC917]" aria-hidden="true" />
              <span>
                {lang === 'nl'
                  ? 'Daag vrienden uit — Alle 18 spellen'
                  : 'Challenge Friends — All 18 Games'}
              </span>
            </h2>
            <span className="rounded-md bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-bold text-[#047857] dark:bg-[#0D2A29] dark:text-[#5EEAD4]">
              {lang === 'nl' ? 'Zonder account of server' : 'No account or server required'}
            </span>
          </div>
          <p className="mt-1.5 text-sm text-[#526075] dark:text-[#94A3B8]">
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
    </div>
  );
};
