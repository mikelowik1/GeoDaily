import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Award,
  BarChart3,
  Bell,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileJson,
  FileText,
  Flame,
  Globe2,
  HardDrive,
  Lock,
  ShieldCheck,
  Trophy,
  Upload,
  X,
} from 'lucide-react';
import {
  GAME_CATEGORIES,
  GAMES_CATALOG,
  GameCategory,
  Lang,
  getGameName,
} from '../data/i18n';
import {
  DailyProgressMap,
  PlayerProfile,
  UserPrefs,
  buildDailyReminderIcs,
  computeGlobalStats,
  exportProgressJson,
  exportRecoveryCode,
  importRecoveryCode,
  loadBackupMeta,
} from '../utils/storage';
import { getPassportQuickSummary, loadAtlasPassport } from '../utils/passportStorage';
import {
  BadgeCategory,
  evaluateProgression,
  loadMilestoneMeta,
} from '../engine/progressionLogic';
import { copyTextToClipboard } from '../utils/shareUtils';

interface GlobalStatsModalProps {
  lang: Lang;
  today: string;
  dailyProgress: DailyProgressMap;
  initialTab?: 'overview' | 'ranks' | 'transfer';
  onClose: () => void;
  onOpenPassport?: () => void;
  onBackupChanged?: () => void;
  onImported: (data: {
    profile?: PlayerProfile;
    prefs?: UserPrefs;
    dailyProgress?: DailyProgressMap;
  }) => void;
}

const HEATMAP_COLORS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'bg-[#E2E8F0] dark:bg-[#1E293B]',
  1: 'bg-[#93C5FD] dark:bg-[#1D4ED8]',
  2: 'bg-[#3B82F6] dark:bg-[#2563EB]',
  3: 'bg-[#003082] dark:bg-[#60A5FA]',
  4: 'bg-[#FFC917] dark:bg-[#FFC917]',
};

const BADGE_CATEGORY_LABELS: Record<'all' | BadgeCategory, { en: string; nl: string }> = {
  all: { en: 'All', nl: 'Alle' },
  streaks: { en: 'Streaks', nl: 'Reeksen' },
  mastery: { en: 'Mastery', nl: 'Precisie' },
  netherlands: { en: 'NL & Rail', nl: 'NL & Spoor' },
  atlas: { en: 'Atlas', nl: 'Wereld' },
};

function getCategoryLabel(cat: GameCategory, lang: Lang): string {
  const found = GAME_CATEGORIES.find((c) => c.id === cat);
  if (!found) return cat;
  return lang === 'nl' ? found.labelNl : found.labelEn;
}

export const GlobalStatsModal: React.FC<GlobalStatsModalProps> = ({
  lang,
  today,
  dailyProgress,
  initialTab = 'overview',
  onClose,
  onOpenPassport,
  onBackupChanged,
  onImported,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'ranks' | 'transfer'>(initialTab);
  const [badgeFilter, setBadgeFilter] = useState<'all' | BadgeCategory>('all');
  const [passportVersion, setPassportVersion] = useState(0);
  const [backupMeta, setBackupMeta] = useState(() => loadBackupMeta());
  const [generatedCodePreview, setGeneratedCodePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    const onPassportUpdate = () => setPassportVersion((v) => v + 1);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('dailyglobe:passport-updated', onPassportUpdate);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('dailyglobe:passport-updated', onPassportUpdate);
    };
  }, [onClose]);

  const stats = useMemo(
    () => computeGlobalStats(dailyProgress, today),
    [dailyProgress, today]
  );
  const passport = useMemo(() => loadAtlasPassport(), [dailyProgress, passportVersion]);
  const passportSummary = useMemo(() => getPassportQuickSummary(passport), [passport]);
  const progression = useMemo(
    () =>
      evaluateProgression({
        dailyProgress,
        stats,
        passport,
        meta: loadMilestoneMeta(),
        todayStr: today,
      }),
    [dailyProgress, stats, passport, today]
  );

  const visibleBadges = useMemo(
    () =>
      badgeFilter === 'all'
        ? progression.badges
        : progression.badges.filter((b) => b.category === badgeFilter),
    [progression.badges, badgeFilter]
  );

  const [copiedCode, setCopiedCode] = useState(false);
  const [importInput, setImportInput] = useState('');
  const [importStatus, setImportStatus] = useState<{ type: 'ok' | 'err'; msg: string } | null>(
    null
  );

  const notifyBackupUpdated = () => {
    setBackupMeta(loadBackupMeta());
    onBackupChanged?.();
  };

  const handleCopyRecovery = async () => {
    const code = exportRecoveryCode();
    setGeneratedCodePreview(code);
    const ok = await copyTextToClipboard(code);
    if (!ok) {
      setImportInput(code);
    }
    notifyBackupUpdated();
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2500);
  };

  const handleDownloadJsonFile = () => {
    const json = exportProgressJson();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dailyglobe-voortgang-${today}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notifyBackupUpdated();
  };

  const handleDownloadTextCode = () => {
    const code = exportRecoveryCode();
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dailyglobe-verplaatscode-${today}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notifyBackupUpdated();
  };

  const runImportPayload = (rawPayload: string) => {
    const res = importRecoveryCode(rawPayload);
    if (!res.ok) {
      setImportStatus({
        type: 'err',
        msg:
          lang === 'nl'
            ? 'Ongeldige code of JSON. Plak een volledige DG1.-code of kies een dailyglobe-exportbestand.'
            : 'Invalid transfer code or JSON. Paste a full DG1. code or choose a dailyglobe export file.',
      });
      return;
    }
    setImportStatus({
      type: 'ok',
      msg:
        lang === 'nl'
          ? `Voortgang samengevoegd: ${res.daysImported} dagen, ${res.gamesImported} spellen en ${res.countriesImported} paspoortlanden.`
          : `Progress merged: ${res.daysImported} days, ${res.gamesImported} games, and ${res.countriesImported} passport countries.`,
    });
    setImportInput('');
    notifyBackupUpdated();
    onImported({
      profile: res.profile,
      prefs: res.prefs,
      dailyProgress: res.dailyProgress,
    });
  };

  const handleImport = () => {
    runImportPayload(importInput);
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2_000_000) {
      setImportStatus({
        type: 'err',
        msg:
          lang === 'nl'
            ? 'Bestand is te groot (max. 2 MB).'
            : 'File is too large (max 2 MB).',
      });
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      runImportPayload(content);
    };
    reader.onerror = () => {
      setImportStatus({
        type: 'err',
        msg:
          lang === 'nl'
            ? 'Kon het bestand niet lezen.'
            : 'Could not read the selected file.',
      });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleDownloadReminder = () => {
    const ics = buildDailyReminderIcs(lang);
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'dailyglobe-dagelijkse-herinnering.ics';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const lastExportLabel = backupMeta.lastExportedAt
    ? new Date(backupMeta.lastExportedAt).toLocaleString(lang === 'nl' ? 'nl-NL' : 'en-US', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={
        lang === 'nl' ? 'Statistieken, Rangen & Voortgang verplaatsen' : 'Stats, Ranks & Transfer Progress'
      }
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1B2D]/60 p-4 backdrop-blur-[1px]"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#D4DCE6] bg-white p-6 shadow-xl dark:border-[#243248] dark:bg-[#111B2E]">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#E2E7EE] pb-4 dark:border-[#243248]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF3FA] text-[#003082] dark:bg-[#1E3A5F] dark:text-[#FFC917]">
              {activeTab === 'ranks' ? (
                <Award className="h-5 w-5" aria-hidden="true" />
              ) : activeTab === 'transfer' ? (
                <ArrowLeftRight className="h-5 w-5" aria-hidden="true" />
              ) : (
                <BarChart3 className="h-5 w-5" aria-hidden="true" />
              )}
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-[#0F1B2D] dark:text-white">
                {lang === 'nl' ? 'Jouw dailyglobe.nl Overzicht' : 'Your dailyglobe.nl Stats'}
              </h2>
              <p className="text-xs text-[#526075] dark:text-[#94A3B8]">
                {lang === 'nl'
                  ? `Niveau ${progression.rank.level}: ${progression.rank.titleNl} · ${progression.unlockedCount}/${progression.totalBadges} onderscheidingen`
                  : `Level ${progression.rank.level}: ${progression.rank.titleEn} · ${progression.unlockedCount}/${progression.totalBadges} badges`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'nl' ? 'Sluiten' : 'Close'}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#526075] hover:bg-[#F1F4F8] dark:text-[#94A3B8] dark:hover:bg-[#1E293B]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Overview | Ranks & Badges | Transfer Progress Tab Switch */}
        <div className="mt-4 flex flex-wrap gap-2 border-b border-[#E2E7EE] pb-3 dark:border-[#243248]">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold whitespace-nowrap transition-colors ${
              activeTab === 'overview'
                ? 'bg-[#003082] text-white dark:bg-[#FFC917] dark:text-[#0F1B2D]'
                : 'border border-[#D4DCE6] bg-white text-[#334155] hover:bg-[#F1F4F8] dark:border-[#243248] dark:bg-[#0D1627] dark:text-[#CBD5E1]'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{lang === 'nl' ? 'Overzicht' : 'Overview'}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('ranks')}
            data-testid="stats-ranks-tab"
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold whitespace-nowrap transition-colors ${
              activeTab === 'ranks'
                ? 'bg-[#003082] text-white dark:bg-[#FFC917] dark:text-[#0F1B2D]'
                : 'border border-[#D4DCE6] bg-white text-[#334155] hover:bg-[#F1F4F8] dark:border-[#243248] dark:bg-[#0D1627] dark:text-[#CBD5E1]'
            }`}
          >
            <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {lang === 'nl'
                ? `Rangen & Onderscheidingen (${progression.unlockedCount}/${progression.totalBadges})`
                : `Ranks & Badges (${progression.unlockedCount}/${progression.totalBadges})`}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('transfer')}
            data-testid="stats-transfer-tab"
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold whitespace-nowrap transition-colors ${
              activeTab === 'transfer'
                ? 'bg-[#003082] text-white dark:bg-[#FFC917] dark:text-[#0F1B2D]'
                : 'border border-[#D4DCE6] bg-white text-[#334155] hover:bg-[#F1F4F8] dark:border-[#243248] dark:bg-[#0D1627] dark:text-[#CBD5E1]'
            }`}
          >
            <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{lang === 'nl' ? 'Verplaats voortgang' : 'Transfer Progress'}</span>
          </button>
        </div>

        {activeTab === 'ranks' ? (
          <div className="mt-5 max-h-[66vh] space-y-5 overflow-y-auto pr-1">
            {/* Explorer Rank Card */}
            <div className="rounded-xl border border-[#D4DCE6] bg-[#F8FAFC] p-5 dark:border-[#243248] dark:bg-[#0D1627]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-xl font-mono text-lg font-bold text-white shadow-xs"
                    style={{ backgroundColor: progression.rank.accent }}
                    title={
                      lang === 'nl'
                        ? `Niveau ${progression.rank.level}`
                        : `Level ${progression.rank.level}`
                    }
                  >
                    {lang === 'nl' ? 'N' : 'L'}
                    {progression.rank.level}
                  </div>
                  <div>
                    <div className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                      {lang === 'nl' ? 'Huidige ontdekkersrang' : 'Current Explorer Rank'}
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#0F1B2D] dark:text-white">
                      {lang === 'nl' ? progression.rank.titleNl : progression.rank.titleEn}
                    </h3>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-xl font-bold text-[#003082] tabular-nums dark:text-[#FFC917]">
                    {progression.xp.toLocaleString('nl-NL')} XP
                  </div>
                  <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    {progression.nextRank
                      ? lang === 'nl'
                        ? `Nog ${(progression.nextRank.minXp - progression.xp).toLocaleString('nl-NL')} XP tot ${progression.nextRank.titleNl}`
                        : `${(progression.nextRank.minXp - progression.xp).toLocaleString()} XP to ${progression.nextRank.titleEn}`
                      : lang === 'nl'
                        ? 'Hoogste rang bereikt!'
                        : 'Maximum rank reached!'}
                  </div>
                </div>
              </div>

              <div className="mt-4">
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-[#1E293B]">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${progression.progressPct}%`,
                      backgroundColor: progression.rank.accent,
                    }}
                  />
                </div>
                <p className="mt-2 text-[11px] text-[#526075] dark:text-[#94A3B8]">
                  {lang === 'nl'
                    ? 'Verdien XP met dagpuzzels (+45), 80%+ scores (+25), reeksen (+60/dag), Paspoort-landen (+15), Moeilijke modus (+50) en afspeellijsten (+60).'
                    : 'Earn XP from daily completions (+45), 80%+ scores (+25), streaks (+60/day), Passport stamps (+15), Hard Mode (+50), and Playlists (+60).'}
                </p>
              </div>
            </div>

            {/* Badge Category Filter */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', 'streaks', 'mastery', 'netherlands', 'atlas'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setBadgeFilter(cat)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    badgeFilter === cat
                      ? 'bg-[#003082] text-white dark:bg-[#2563EB]'
                      : 'border border-[#D4DCE6] bg-white text-[#334155] hover:bg-[#F1F4F8] dark:border-[#243248] dark:bg-[#0D1627] dark:text-[#CBD5E1]'
                  }`}
                >
                  {lang === 'nl'
                    ? BADGE_CATEGORY_LABELS[cat].nl
                    : BADGE_CATEGORY_LABELS[cat].en}
                </button>
              ))}
            </div>

            {/* 16-Badge Grid */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {visibleBadges.map((b) => {
                const pct = Math.min(100, Math.round((b.current / Math.max(1, b.target)) * 100));
                return (
                  <div
                    key={b.id}
                    className={`rounded-xl border p-3.5 transition-colors ${
                      b.unlocked
                        ? 'border-[#0D9488]/40 bg-[#F0FDFA] dark:border-[#2DD4BF]/35 dark:bg-[#0D2426]'
                        : 'border-[#E2E7EE] bg-white dark:border-[#1E293B] dark:bg-[#0D1627]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {b.unlocked ? (
                          <CheckCircle2
                            className="h-4 w-4 shrink-0 text-[#0D9488] dark:text-[#2DD4BF]"
                            aria-hidden="true"
                          />
                        ) : (
                          <Lock
                            className="h-4 w-4 shrink-0 text-[#94A3B8] dark:text-[#64748B]"
                            aria-hidden="true"
                          />
                        )}
                        <span className="text-xs font-bold text-[#0F1B2D] dark:text-white">
                          {lang === 'nl' ? b.titleNl : b.titleEn}
                        </span>
                      </div>
                      <span className="shrink-0 font-mono text-[11px] font-semibold text-[#526075] tabular-nums dark:text-[#94A3B8]">
                        {b.current}/{b.target}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-[#526075] dark:text-[#94A3B8]">
                      {lang === 'nl' ? b.descNl : b.descEn}
                    </p>
                    <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-[#1E293B]">
                      <div
                        className={`h-full rounded-full ${
                          b.unlocked
                            ? 'bg-[#0D9488] dark:bg-[#2DD4BF]'
                            : 'bg-[#003082]/55 dark:bg-[#38BDF8]/55'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : activeTab === 'transfer' ? (
          <div className="mt-5 max-h-[66vh] space-y-5 overflow-y-auto pr-1" data-testid="transfer-progress-panel">
            {/* Local-Only Storage Context */}
            <div className="rounded-xl border border-[#DCE3EC] bg-[#F8FAFC] p-4 dark:border-[#243248] dark:bg-[#0D1627]">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EEF3FA] text-[#003082] dark:bg-[#1E3A5F] dark:text-[#93C5FD]">
                  <HardDrive className="h-4.5 w-4.5" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-[#0F1B2D] dark:text-white">
                    {lang === 'nl'
                      ? 'Je voortgang staat alleen lokaal in deze browser'
                      : 'Your progress is stored only in this browser'}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#526075] dark:text-[#94A3B8]">
                    {lang === 'nl'
                      ? 'dailyglobe.nl werkt zonder account of server. Gebruik een verplaatscode of JSON-export om je reeks, scores, rangen, onderscheidingen, Wereldpaspoort en duelgeschiedenis veilig over te zetten of te bewaren.'
                      : 'dailyglobe.nl works without accounts or servers. Use a transfer code or JSON export to move or back up your streak, scores, ranks, badges, World Passport, and rival history.'}
                  </p>
                  <p className="mt-2 font-mono text-[11px] font-medium text-[#526075] tabular-nums dark:text-[#94A3B8]">
                    {lang === 'nl'
                      ? `Nu opgeslagen: ${stats.totalCompleted} spellen · ${stats.activeDays} dagen · ${passportSummary.discoveredCount}/${passportSummary.totalCountries} landen`
                      : `Saved here: ${stats.totalCompleted} games · ${stats.activeDays} days · ${passportSummary.discoveredCount}/${passportSummary.totalCountries} countries`}
                    {lastExportLabel
                      ? ` · ${lang === 'nl' ? 'Laatste export' : 'Last export'}: ${lastExportLabel}`
                      : ''}
                  </p>
                </div>
              </div>
            </div>

            {/* Export Options */}
            <div className="rounded-xl border border-[#E2E7EE] bg-white p-4 dark:border-[#1E293B] dark:bg-[#0D1627]">
              <h3 className="text-sm font-bold text-[#0F1B2D] dark:text-white">
                {lang === 'nl' ? '1. Voortgang exporteren' : '1. Export progress'}
              </h3>
              <p className="mt-1 text-xs text-[#526075] dark:text-[#94A3B8]">
                {lang === 'nl'
                  ? 'Kopieer een compacte verplaatscode om naar jezelf te sturen, of download een JSON- of tekstbestand.'
                  : 'Copy a compact transfer code to send to your other device, or download a JSON or plain-text backup file.'}
              </p>

              <div className="mt-3.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  data-testid="copy-transfer-code-btn"
                  onClick={handleCopyRecovery}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#003082] px-4 text-xs font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#002366] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
                >
                  {copiedCode ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>
                    {copiedCode
                      ? lang === 'nl'
                        ? 'Verplaatscode gekopieerd!'
                        : 'Transfer code copied!'
                      : lang === 'nl'
                        ? 'Kopieer verplaatscode'
                        : 'Copy Transfer Code'}
                  </span>
                </button>
                <button
                  type="button"
                  data-testid="download-json-backup-btn"
                  onClick={handleDownloadJsonFile}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-white px-3.5 text-xs font-semibold text-[#0F1B2D] whitespace-nowrap transition-colors hover:bg-[#F1F4F8] dark:border-[#334155] dark:bg-[#151F32] dark:text-[#E2E8F0] dark:hover:bg-[#1E293B]"
                >
                  <FileJson className="h-3.5 w-3.5 text-[#003082] dark:text-[#93C5FD]" aria-hidden="true" />
                  <span>{lang === 'nl' ? 'Download JSON' : 'Download JSON'}</span>
                </button>
                <button
                  type="button"
                  data-testid="download-txt-backup-btn"
                  onClick={handleDownloadTextCode}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-white px-3.5 text-xs font-semibold text-[#0F1B2D] whitespace-nowrap transition-colors hover:bg-[#F1F4F8] dark:border-[#334155] dark:bg-[#151F32] dark:text-[#E2E8F0] dark:hover:bg-[#1E293B]"
                >
                  <FileText className="h-3.5 w-3.5 text-[#526075] dark:text-[#94A3B8]" aria-hidden="true" />
                  <span>{lang === 'nl' ? 'Download tekstcode (.txt)' : 'Download Text Code (.txt)'}</span>
                </button>
              </div>

              {generatedCodePreview && (
                <div className="mt-3">
                  <label className="mb-1 block text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                    {lang === 'nl'
                      ? 'Jouw verplaatscode (klik om te selecteren)'
                      : 'Your transfer code (click to select)'}
                  </label>
                  <textarea
                    readOnly
                    rows={2}
                    value={generatedCodePreview}
                    onFocus={(e) => e.currentTarget.select()}
                    className="w-full rounded-lg border border-[#DCE3EC] bg-[#F8FAFC] p-2.5 font-mono text-[11px] text-[#334155] focus:border-[#003082] focus:outline-none dark:border-[#334155] dark:bg-[#111B2E] dark:text-[#CBD5E1]"
                  />
                </div>
              )}
            </div>

            {/* Import Options */}
            <div className="rounded-xl border border-[#E2E7EE] bg-white p-4 dark:border-[#1E293B] dark:bg-[#0D1627]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[#0F1B2D] dark:text-white">
                  {lang === 'nl' ? '2. Voortgang importeren of samenvoegen' : '2. Import or merge progress'}
                </h3>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-[#F8FAFC] px-3 text-xs font-semibold text-[#003082] whitespace-nowrap hover:bg-[#EEF3FA] dark:border-[#334155] dark:bg-[#151F32] dark:text-[#93C5FD]"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{lang === 'nl' ? 'Kies .json / .txt bestand' : 'Choose .json / .txt file'}</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,.txt,application/json,text/plain"
                  onChange={handleFileImport}
                  className="hidden"
                />
              </div>
              <p className="mt-1 text-xs text-[#526075] dark:text-[#94A3B8]">
                {lang === 'nl'
                  ? 'Plak hier een DG1.-verplaatscode of JSON-export. Je hoogste scores per dag blijven altijd behouden.'
                  : 'Paste a DG1. transfer code or JSON export below. Your highest scores per day are always kept.'}
              </p>

              <textarea
                rows={3}
                value={importInput}
                onChange={(e) => setImportInput(e.target.value)}
                data-testid="transfer-import-input"
                placeholder={
                  lang === 'nl'
                    ? 'Plak hier een DG1.-code of JSON-tekst...'
                    : 'Paste a DG1. transfer code or JSON export...'
                }
                className="mt-3 w-full rounded-lg border border-[#D4DCE6] bg-[#F8FAFC] p-3 font-mono text-xs text-[#0F1B2D] focus:border-[#003082] focus:bg-white focus:outline-none dark:border-[#334155] dark:bg-[#111B2E] dark:text-white"
              />

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  data-testid="transfer-import-submit"
                  onClick={handleImport}
                  disabled={!importInput.trim()}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#003082] px-4 text-xs font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#002366] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{lang === 'nl' ? 'Voortgang samenvoegen' : 'Merge Progress'}</span>
                </button>

                {importStatus && (
                  <p
                    role="status"
                    className={`text-xs font-semibold ${
                      importStatus.type === 'ok'
                        ? 'text-[#047857] dark:text-[#34D399]'
                        : 'text-[#BE123C] dark:text-[#FDA4AF]'
                    }`}
                  >
                    {importStatus.msg}
                  </p>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-5 max-h-[66vh] space-y-6 overflow-y-auto pr-1">
            {/* Top 4 KPI Tiles */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-[#E2E7EE] bg-[#F8FAFC] p-3.5 dark:border-[#1E293B] dark:bg-[#0D1627]">
                <div className="flex items-center gap-1.5 text-xs text-[#526075] dark:text-[#94A3B8]">
                  <Flame className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
                  <span>{lang === 'nl' ? 'Huidige reeks' : 'Current Streak'}</span>
                </div>
                <div className="mt-1 font-mono text-2xl font-bold text-[#0F1B2D] tabular-nums dark:text-white">
                  {stats.streak.current}
                  <span className="ml-1 text-xs font-normal text-[#64748B]">
                    {lang === 'nl' ? 'dgn' : 'd'}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-[#E2E7EE] bg-[#F8FAFC] p-3.5 dark:border-[#1E293B] dark:bg-[#0D1627]">
                <div className="text-xs text-[#526075] dark:text-[#94A3B8]">
                  {lang === 'nl' ? 'Langste reeks' : 'Longest Streak'}
                </div>
                <div className="mt-1 font-mono text-2xl font-bold text-[#003082] tabular-nums dark:text-[#93C5FD]">
                  {stats.streak.longest}
                  <span className="ml-1 text-xs font-normal text-[#64748B]">
                    {lang === 'nl' ? 'dgn' : 'd'}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-[#E2E7EE] bg-[#F8FAFC] p-3.5 dark:border-[#1E293B] dark:bg-[#0D1627]">
                <div className="text-xs text-[#526075] dark:text-[#94A3B8]">
                  {lang === 'nl' ? 'Voltooide spellen' : 'Games Completed'}
                </div>
                <div className="mt-1 font-mono text-2xl font-bold text-[#0F1B2D] tabular-nums dark:text-white">
                  {stats.totalCompleted}
                </div>
              </div>

              <div className="rounded-xl border border-[#E2E7EE] bg-[#F8FAFC] p-3.5 dark:border-[#1E293B] dark:bg-[#0D1627]">
                <div className="text-xs text-[#526075] dark:text-[#94A3B8]">
                  {lang === 'nl' ? 'Gem. nauwkeurigheid' : 'Avg Accuracy'}
                </div>
                <div className="mt-1 font-mono text-2xl font-bold text-[#0D9488] tabular-nums dark:text-[#2DD4BF]">
                  {stats.averagePct}%
                </div>
              </div>
            </div>

            {/* Streak Freeze + Daily Calendar Reminder Banner */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D4DCE6] bg-[#F2F7FF] p-4 dark:border-[#1E3A5F] dark:bg-[#0F213B]">
              <div className="flex items-start gap-2.5">
                <ShieldCheck
                  className={`mt-0.5 h-5 w-5 shrink-0 ${
                    stats.streak.freezeAvailable
                      ? 'text-[#0D9488] dark:text-[#2DD4BF]'
                      : 'text-[#003082] dark:text-[#93C5FD]'
                  }`}
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-bold text-[#0F1B2D] dark:text-white">
                    {stats.streak.freezeAvailable
                      ? lang === 'nl'
                        ? 'Reeks-beschermer actief (1× per week)'
                        : 'Weekly Streak Freeze Ready'
                      : stats.streak.protectedToday
                        ? lang === 'nl'
                          ? 'Reeks-beschermer gebruikt — je reeks is gered!'
                          : 'Streak Freeze saved your streak!'
                        : lang === 'nl'
                          ? `Nog ${stats.streak.daysUntilNextFreeze} dagen tot je Reeks-beschermer`
                          : `${stats.streak.daysUntilNextFreeze} more days to unlock Streak Freeze`}
                  </p>
                  <p className="text-xs text-[#526075] dark:text-[#CBD5E1]">
                    {lang === 'nl'
                      ? 'Speel 5 dagen op rij en verdien automatisch 1 beschermdag per week als je een dag mist.'
                      : 'Play 5 days in a row to automatically earn 1 weekly grace day if you miss a day.'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleDownloadReminder}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#003082]/25 bg-white px-3 text-xs font-semibold text-[#003082] transition-colors hover:bg-[#EEF3FA] dark:border-[#38BDF8]/30 dark:bg-[#111B2E] dark:text-[#93C5FD] dark:hover:bg-[#162238]"
              >
                <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{lang === 'nl' ? 'Dagelijkse agenda-herinnering' : 'Daily Calendar Reminder'}</span>
              </button>
            </div>

            {/* Atlas Passport 197-Country Mastery Quick Link */}
            {onOpenPassport && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D4DCE6] bg-white p-4 dark:border-[#243248] dark:bg-[#0D1627]">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#0D9488] dark:bg-[#0D2A29] dark:text-[#5EEAD4]">
                    <Globe2 className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#0F1B2D] dark:text-white">
                      {lang === 'nl' ? 'Wereldpaspoort' : 'World Passport'}{' '}
                      <span className="font-mono text-[#003082] tabular-nums dark:text-[#93C5FD]">
                        {passportSummary.discoveredCount}/{passportSummary.totalCountries}
                      </span>
                    </p>
                    <p className="text-xs text-[#526075] dark:text-[#94A3B8]">
                      {lang === 'nl'
                        ? `${passportSummary.discoveredPct}% van alle 197 landen verzameld · wordt meegenomen bij voortgang verplaatsen`
                        : `${passportSummary.discoveredPct}% of all 197 nations collected · included when transferring progress`}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onOpenPassport}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#003082] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#002366] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
                >
                  <span>{lang === 'nl' ? 'Open Wereldpaspoort' : 'Open World Passport'}</span>
                </button>
              </div>
            )}

            {/* 35-Day Activity Heatmap & Category Breakdown */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-[#E2E7EE] p-4 dark:border-[#1E293B]">
                <div className="mb-2.5 flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-[#526075] dark:text-[#94A3B8]">
                    {lang === 'nl' ? 'Laatste 35 dagen' : 'Last 35 Days'}
                  </h3>
                  <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    {stats.activeDays} {lang === 'nl' ? 'actieve dagen' : 'active days'}
                  </span>
                </div>
                <div className="grid grid-cols-7 gap-1.5" aria-label={lang === 'nl' ? 'Activiteitenoverzicht' : 'Activity heatmap'}>
                  {stats.heatmapDays.map((day) => (
                    <div
                      key={day.date}
                      title={`${day.date}: ${day.count} ${lang === 'nl' ? 'spellen' : 'games'}`}
                      className={`aspect-square rounded-sm ${HEATMAP_COLORS[day.level]}`}
                    />
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-[#E2E7EE] p-4 dark:border-[#1E293B]">
                <div className="mb-2.5 flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-[#526075] dark:text-[#94A3B8]">
                    {lang === 'nl' ? 'Sterkste categorie' : 'Category Accuracy'}
                  </h3>
                  {stats.bestCategory && (
                    <span className="font-mono text-xs font-bold text-[#003082] dark:text-[#FFC917]">
                      {getCategoryLabel(stats.bestCategory.category, lang)}
                    </span>
                  )}
                </div>
                <div className="space-y-2.5">
                  {stats.categoryBreakdown.map((cat) => (
                    <div key={cat.category}>
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-[#0F1B2D] dark:text-[#E2E8F0]">
                          {getCategoryLabel(cat.category, lang)}
                        </span>
                        <span className="font-mono text-[#526075] tabular-nums dark:text-[#94A3B8]">
                          {cat.count > 0 ? `${cat.avgPct}% (${cat.count})` : '—'}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-[#1E293B]">
                        <div
                          className="h-full rounded-full bg-[#003082] dark:bg-[#38BDF8]"
                          style={{ width: `${cat.avgPct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Per-Game Personal Bests */}
            <div className="rounded-xl border border-[#E2E7EE] p-4 dark:border-[#1E293B]">
              <h3 className="mb-3 text-xs font-semibold text-[#526075] dark:text-[#94A3B8]">
                {lang === 'nl' ? 'Persoonlijke records per spel' : 'Personal Bests by Game'}
              </h3>
              <div className="grid grid-cols-1 gap-x-6 gap-y-1.5 sm:grid-cols-2">
                {stats.perGame.map((row) => {
                  const meta = GAMES_CATALOG.find((g) => g.id === row.gameId)!;
                  return (
                    <div
                      key={row.gameId}
                      className="flex items-center justify-between border-b border-[#F1F5F9] py-1.5 text-xs dark:border-[#1E293B]"
                    >
                      <span className="truncate font-medium text-[#0F1B2D] dark:text-[#E2E8F0]">
                        {getGameName(meta, lang)}
                      </span>
                      <span className="shrink-0 font-mono tabular-nums text-[#526075] dark:text-[#94A3B8]">
                        {row.played > 0
                          ? `${row.bestScore.toLocaleString('nl-NL')} (${row.played}×)`
                          : '—'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Subtle Local-Only Storage Callout linking to Transfer Tab */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D4DCE6] bg-[#F8FAFC] p-4 dark:border-[#243248] dark:bg-[#0D1627]">
              <div className="flex items-start gap-2.5">
                <HardDrive
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#526075] dark:text-[#94A3B8]"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-xs font-bold text-[#0F1B2D] dark:text-white">
                    {lang === 'nl'
                      ? 'Voortgang staat alleen in deze browser'
                      : 'Progress is stored only in this browser'}
                  </p>
                  <p className="mt-0.5 text-xs text-[#526075] dark:text-[#94A3B8]">
                    {lang === 'nl'
                      ? 'Maak een verplaatscode of JSON-export om alles naar een ander apparaat mee te nemen.'
                      : 'Use a transfer code or JSON export to move your progress to another device.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('transfer')}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#003082]/30 bg-white px-3.5 text-xs font-semibold text-[#003082] whitespace-nowrap transition-colors hover:bg-[#EEF3FA] dark:border-[#60A5FA]/40 dark:bg-[#111B2E] dark:text-[#93C5FD]"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{lang === 'nl' ? 'Verplaats voortgang' : 'Transfer Progress'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
