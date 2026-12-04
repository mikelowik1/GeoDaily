import React from 'react';
import { Award, CheckCircle2, Lock, Moon, Sun, Volume2, VolumeX } from 'lucide-react';
import { AchievementItem, StatsSummary, SurvivalBest } from '../types';

interface StatsViewProps {
  stats: StatsSummary;
  survivalBest: SurvivalBest;
  achievements: AchievementItem[];
  darkMode: boolean;
  soundEnabled: boolean;
  onToggleDarkMode: () => void;
  onToggleSound: () => void;
  onStartDaily: () => void;
}

const BUCKET_LABELS = ['0–19%', '20–39%', '40–59%', '60–79%', '80–100%'];

export const StatsView: React.FC<StatsViewProps> = ({
  stats,
  survivalBest,
  achievements,
  darkMode,
  soundEnabled,
  onToggleDarkMode,
  onToggleSound,
  onStartDaily,
}) => {
  const maxBucket = Math.max(1, ...stats.distribution);
  const transferPct =
    stats.transferAttempts > 0
      ? Math.round((stats.transferHits / stats.transferAttempts) * 100)
      : null;
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Main Stats Card */}
      <div className="rounded-2xl border border-[#DDE4EE] bg-white p-6 sm:p-8 dark:border-[#243454] dark:bg-[#152038]">
        <p className="text-xs font-semibold text-[#64748B] dark:text-[#8CA1C4]">
          Jouw voortgang op dit apparaat
        </p>
        <h1 className="font-display mt-1 text-2xl font-extrabold text-[#003082] sm:text-3xl dark:text-white">
          Statistieken &amp; medailles
        </h1>

        {/* Key Numbers Grid */}
        <div className="mt-6 grid grid-cols-2 gap-4 border-t border-[#E6ECF4] pt-6 sm:grid-cols-3 lg:grid-cols-6 dark:border-[#243454]">
          <MetricCell label="Dagen gespeeld" value={String(stats.daysPlayed)} />
          <MetricCell label="Huidige reeks" value={`${stats.currentStreak}d`} />
          <MetricCell label="Langste reeks" value={`${stats.longestStreak}d`} />
          <MetricCell
            label="Gem. score"
            value={stats.daysPlayed > 0 ? `${stats.averagePercentage}%` : '—'}
          />
          <MetricCell
            label="Overstap raak"
            value={transferPct !== null ? `${transferPct}%` : '—'}
          />
          <MetricCell
            label="Survival-record"
            value={survivalBest.bestRounds > 0 ? `${survivalBest.bestRounds} ritten` : '—'}
          />
        </div>

        {/* Score Distribution Chart */}
        <div className="mt-8 border-t border-[#E6ECF4] pt-6 dark:border-[#243454]">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-base font-bold text-[#003082] dark:text-white">
              Scoreverdeling (dagelijkse uitdagingen)
            </h2>
            {stats.bestDay && (
              <span className="font-mono-tabular text-xs text-[#64748B] dark:text-[#8CA1C4]">
                Record: {stats.bestScore.toLocaleString('nl-NL')} pt (Dag #{stats.bestDay})
              </span>
            )}
          </div>

          {stats.daysPlayed === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-[#CBD5E1] p-6 text-center dark:border-[#2E4268]">
              <p className="text-sm text-[#4B5D7A] dark:text-[#9BB0D1]">
                Speel je eerste dagelijkse uitdaging om jouw scoreverdeling op te bouwen.
              </p>
              <button
                type="button"
                onClick={onStartDaily}
                className="mt-3 rounded-lg bg-[#FFC917] px-4 py-2 text-xs font-bold text-[#003082] hover:bg-[#eab60e]"
              >
                Speel vandaag
              </button>
            </div>
          ) : (
            <div className="mt-4 space-y-2.5">
              {BUCKET_LABELS.map((label, idx) => {
                const count = stats.distribution[idx];
                const widthPct = count > 0 ? Math.max(8, Math.round((count / maxBucket) * 100)) : 0;
                return (
                  <div key={label} className="flex items-center gap-3">
                    <span className="font-mono-tabular w-16 shrink-0 text-xs font-semibold text-[#4B5D7A] dark:text-[#9BB0D1]">
                      {label}
                    </span>
                    <div className="h-7 flex-1 overflow-hidden rounded-md bg-[#EFF3F8] dark:bg-[#0D1526]">
                      <div
                        className={`flex h-full items-center justify-end rounded-md px-2.5 text-xs font-bold transition-all ${
                          idx === 4
                            ? 'bg-[#FFC917] text-[#003082]'
                            : 'bg-[#003082] text-white dark:bg-[#2F4E8A]'
                        }`}
                        style={{ width: `${widthPct}%` }}
                      >
                        {count > 0 && <span className="font-mono-tabular">{count}</span>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Achievements / Medals Card */}
      <div className="rounded-2xl border border-[#DDE4EE] bg-white p-6 sm:p-8 dark:border-[#243454] dark:bg-[#152038]">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-[#003082] dark:text-[#FFC917]" />
            <h2 className="font-display text-base font-bold text-[#003082] dark:text-white">
              Prestaties &amp; medailles
            </h2>
          </div>
          <span className="font-mono-tabular text-xs font-semibold text-[#4B5D7A] dark:text-[#9BB0D1]">
            {unlockedCount} / {achievements.length} behaald
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {achievements.map((item) => (
            <div
              key={item.id}
              className={`flex items-start justify-between gap-3 rounded-xl border p-4 transition-colors ${
                item.unlocked
                  ? 'border-[#F3D877] bg-[#FFFDF5] dark:border-[#6B5414] dark:bg-[#1E1C14]'
                  : 'border-[#E6ECF4] bg-[#F8FAFC] opacity-80 dark:border-[#243454] dark:bg-[#101A2F]'
              }`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                    item.unlocked
                      ? 'bg-[#FFC917] text-[#003082]'
                      : 'bg-[#E6ECF4] text-[#64748B] dark:bg-[#1D2B4B] dark:text-[#8CA1C4]'
                  }`}
                >
                  {item.unlocked ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    <Lock className="h-4 w-4" />
                  )}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#0F1B33] dark:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#4B5D7A] dark:text-[#9BB0D1]">
                    {item.description}
                  </p>
                </div>
              </div>

              {item.progressLabel && (
                <span
                  className={`font-mono-tabular shrink-0 text-[11px] font-bold ${
                    item.unlocked
                      ? 'text-[#15803D] dark:text-[#4ADE80]'
                      : 'text-[#64748B] dark:text-[#8CA1C4]'
                  }`}
                >
                  {item.progressLabel}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Preferences Card */}
      <div className="rounded-2xl border border-[#DDE4EE] bg-white p-6 sm:p-8 dark:border-[#243454] dark:bg-[#152038]">
        <h2 className="font-display text-base font-bold text-[#003082] dark:text-white">
          Instellingen
        </h2>
        <div className="mt-4 divide-y divide-[#EFF3F8] dark:divide-[#20304F]">
          <div className="flex items-center justify-between gap-4 py-3.5">
            <div>
              <p className="text-sm font-semibold text-[#0F1B33] dark:text-white">Weergavethema</p>
              <p className="text-xs text-[#64748B] dark:text-[#8CA1C4]">
                Schakel tussen licht dagthema en donker avondthema (inclusief spoorkaart).
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleDarkMode}
              className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2 text-xs font-semibold text-[#003082] transition-colors hover:bg-[#EFF3F8] dark:border-[#2E4268] dark:bg-[#0D1526] dark:text-[#FFC917] dark:hover:bg-[#1C2A48]"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              <span>{darkMode ? 'Licht thema' : 'Donker thema'}</span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 py-3.5">
            <div>
              <p className="text-sm font-semibold text-[#0F1B33] dark:text-white">
                Geluidseffecten
              </p>
              <p className="text-xs text-[#64748B] dark:text-[#8CA1C4]">
                Subtiele stationsbel en klikgeluiden bij het invoeren en scoren.
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleSound}
              className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2 text-xs font-semibold text-[#003082] transition-colors hover:bg-[#EFF3F8] dark:border-[#2E4268] dark:bg-[#0D1526] dark:text-[#FFC917] dark:hover:bg-[#1C2A48]"
            >
              {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              <span>{soundEnabled ? 'Geluid aan' : 'Geluid uit'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const MetricCell: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div>
    <p className="text-xs text-[#64748B] dark:text-[#8CA1C4]">{label}</p>
    <p className="font-mono-tabular mt-1 text-2xl font-bold text-[#003082] dark:text-white">
      {value}
    </p>
  </div>
);
