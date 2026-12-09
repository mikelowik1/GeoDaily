import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Bell,
  Check,
  Copy,
  Download,
  Flame,
  Globe2,
  ShieldCheck,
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
  exportRecoveryCode,
  importRecoveryCode,
} from '../utils/storage';
import { getPassportQuickSummary } from '../utils/passportStorage';

interface GlobalStatsModalProps {
  lang: Lang;
  today: string;
  dailyProgress: DailyProgressMap;
  onClose: () => void;
  onOpenPassport?: () => void;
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

function getCategoryLabel(cat: GameCategory, lang: Lang): string {
  const found = GAME_CATEGORIES.find((c) => c.id === cat);
  if (!found) return cat;
  return lang === 'nl' ? found.labelNl : found.labelEn;
}

export const GlobalStatsModal: React.FC<GlobalStatsModalProps> = ({
  lang,
  today,
  dailyProgress,
  onClose,
  onOpenPassport,
  onImported,
}) => {
  const stats = useMemo(
    () => computeGlobalStats(dailyProgress, today),
    [dailyProgress, today]
  );
  const passportSummary = useMemo(() => getPassportQuickSummary(), [dailyProgress]);

  const [copiedCode, setCopiedCode] = useState(false);
  const [importInput, setImportInput] = useState('');
  const [importStatus, setImportStatus] = useState<{ type: 'ok' | 'err'; msg: string } | null>(
    null
  );

  const handleCopyRecovery = async () => {
    const code = exportRecoveryCode();
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Fallback: place in input box for easy manual copy
      setImportInput(code);
    }
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2500);
  };

  const handleDownloadBackupJson = () => {
    const code = exportRecoveryCode();
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dailyglobe-backup-${today}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleImport = () => {
    const res = importRecoveryCode(importInput);
    if (!res.ok) {
      setImportStatus({
        type: 'err',
        msg:
          lang === 'nl'
            ? 'Ongeldige herstelcode. Plak een volledige DG1.-code.'
            : 'Invalid recovery code. Paste a full DG1. backup code.',
      });
      return;
    }
    setImportStatus({
      type: 'ok',
      msg:
        lang === 'nl'
          ? `Hersteld! ${res.daysImported} dagen samengevoegd.`
          : `Restored! Merged ${res.daysImported} days of progress.`,
    });
    setImportInput('');
    onImported({
      profile: res.profile,
      prefs: res.prefs,
      dailyProgress: res.dailyProgress,
    });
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'nl' ? 'Statistieken & Back-up' : 'Global Stats & Backup'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1B2D]/60 p-4 backdrop-blur-[1px]"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#D4DCE6] bg-white p-6 shadow-xl dark:border-[#243248] dark:bg-[#111B2E]">
        <div className="flex items-start justify-between gap-4 border-b border-[#E2E7EE] pb-4 dark:border-[#243248]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF3FA] text-[#003082] dark:bg-[#1E3A5F] dark:text-[#FFC917]">
              <BarChart3 className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-[#0F1B2D] dark:text-white">
                {lang === 'nl' ? 'Jouw dailyglobe.nl Overzicht' : 'Your dailyglobe.nl Stats'}
              </h2>
              <p className="text-xs text-[#526075] dark:text-[#94A3B8]">
                {lang === 'nl'
                  ? `Alle ${GAMES_CATALOG.length} spellen · 100% lokaal opgeslagen met herstelcode`
                  : `All ${GAMES_CATALOG.length} games · 100% local static storage with portable recovery code`}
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

        <div className="mt-5 max-h-[72vh] space-y-6 overflow-y-auto pr-1">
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
                    {lang === 'nl' ? 'Wereldpaspoort' : 'Atlas Passport'}{' '}
                    <span className="font-mono text-[#003082] tabular-nums dark:text-[#93C5FD]">
                      {passportSummary.discoveredCount}/{passportSummary.totalCountries}
                    </span>
                  </p>
                  <p className="text-xs text-[#526075] dark:text-[#94A3B8]">
                    {lang === 'nl'
                      ? `${passportSummary.discoveredPct}% van alle 197 landen verzameld · wordt meegenomen in je DG1.-herstelcode`
                      : `${passportSummary.discoveredPct}% of all 197 nations collected · included in your DG1. recovery code`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenPassport}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#003082] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#002366] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
              >
                <span>{lang === 'nl' ? 'Open Wereldpaspoort' : 'Open Atlas Passport'}</span>
              </button>
            </div>
          )}

          {/* 35-Day Activity Heatmap & Category Breakdown */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-[#E2E7EE] p-4 dark:border-[#1E293B]">
              <div className="mb-2.5 flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#526075] dark:text-[#94A3B8]">
                  {lang === 'nl' ? 'Laatste 35 dagen' : 'Last 35 Days'}
                </h3>
                <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                  {stats.activeDays} {lang === 'nl' ? 'actieve dagen' : 'active days'}
                </span>
              </div>
              <div className="grid grid-cols-7 gap-1.5" aria-label="Activity heatmap">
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
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#526075] dark:text-[#94A3B8]">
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
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#526075] dark:text-[#94A3B8]">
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

          {/* Static Recovery Code (Device Transfer without Server/Account) */}
          <div className="rounded-xl border border-[#D4DCE6] bg-[#F8FAFC] p-4 dark:border-[#243248] dark:bg-[#0D1627]">
            <h3 className="text-sm font-bold text-[#0F1B2D] dark:text-white">
              {lang === 'nl'
                ? 'Apparaat-overdracht & Herstelcode (100% zonder account)'
                : 'Device Transfer & Recovery Code (No Account Needed)'}
            </h3>
            <p className="mt-1 text-xs text-[#526075] dark:text-[#94A3B8]">
              {lang === 'nl'
                ? 'Kopieer je herstelcode om al je scores, Spoor-dle-statistieken en reeks over te zetten naar een ander apparaat.'
                : 'Copy your portable recovery code to transfer all scores, Spoor-dle stats, and streaks to another device.'}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopyRecovery}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#003082] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#002366] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
              >
                {copiedCode ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>
                  {copiedCode
                    ? lang === 'nl'
                      ? 'Herstelcode gekopieerd!'
                      : 'Recovery code copied!'
                    : lang === 'nl'
                      ? 'Kopieer herstelcode'
                      : 'Copy Recovery Code'}
                </span>
              </button>
              <button
                type="button"
                onClick={handleDownloadBackupJson}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-white px-3 text-xs font-semibold text-[#0F1B2D] hover:bg-[#F1F4F8] dark:border-[#334155] dark:bg-[#151F32] dark:text-[#E2E8F0]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{lang === 'nl' ? 'Download back-up' : 'Download Backup'}</span>
              </button>
            </div>

            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={importInput}
                onChange={(e) => setImportInput(e.target.value)}
                placeholder={
                  lang === 'nl' ? 'Plak hier een DG1.-herstelcode...' : 'Paste a DG1. recovery code...'
                }
                className="h-9 flex-1 rounded-lg border border-[#D4DCE6] bg-white px-3 font-mono text-xs text-[#0F1B2D] focus:border-[#003082] focus:outline-hidden dark:border-[#334155] dark:bg-[#111B2E] dark:text-white"
              />
              <button
                type="button"
                onClick={handleImport}
                disabled={!importInput.trim()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#003082] bg-white px-3 text-xs font-semibold text-[#003082] disabled:opacity-40 dark:border-[#38BDF8] dark:bg-[#111B2E] dark:text-[#93C5FD]"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>{lang === 'nl' ? 'Herstel' : 'Import'}</span>
              </button>
            </div>

            {importStatus && (
              <p
                className={`mt-2 text-xs font-semibold ${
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
    </div>
  );
};
