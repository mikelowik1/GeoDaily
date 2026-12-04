import React, { useState } from 'react';
import { ArrowLeft, BookOpen, BarChart3, Check, Copy, RefreshCw, ArrowRight, X } from 'lucide-react';
import { GameMeta, Lang, UI_TEXT, getGameName } from '../data/i18n';

export interface GameResultSummary {
  score: number;
  maxScore: number;
  headline: string;
  subline: string;
  shareText: string;
  emojiPreviewRows: string[];
  details?: Array<{ label: string; value: string }>;
}

interface GameShellProps {
  meta: GameMeta;
  lang: Lang;
  modeLabel: string;
  onBack: () => void;
  children: React.ReactNode;
  result?: GameResultSummary | null;
  onPlayNewSeed?: () => void;
  onNextGauntlet?: () => void;
  gauntletProgress?: { current: number; total: number } | null;
  statsSummary?: { played: number; avgScore: number; bestScore: number };
}

export const GameShell: React.FC<GameShellProps> = ({
  meta,
  lang,
  modeLabel,
  onBack,
  children,
  result,
  onPlayNewSeed,
  onNextGauntlet,
  gauntletProgress,
  statsSummary,
}) => {
  const t = UI_TEXT[lang];
  const [showRules, setShowRules] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1140px] px-4 pb-14 pt-6 sm:px-6">
      {/* Unified Game Shell Top Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E7EE] pb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#D4DCE6] bg-white px-3.5 text-sm font-medium text-[#0F1B2D] transition-colors hover:bg-[#F1F4F8]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span className="whitespace-nowrap">{t.backToHub}</span>
          </button>
          <div>
            <h1 className="font-display text-xl font-bold tracking-tight text-[#0F1B2D] sm:text-2xl">
              {getGameName(meta, lang)}
            </h1>
            <p className="text-xs text-[#526075]">
              {modeLabel}
              {gauntletProgress
                ? ` · Gauntlet ${gauntletProgress.current}/${gauntletProgress.total}`
                : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowRules(true)}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-white px-3.5 text-sm font-medium text-[#0F1B2D] transition-colors hover:bg-[#F1F4F8]"
          >
            <BookOpen className="h-4 w-4 text-[#003082]" aria-hidden="true" />
            <span className="whitespace-nowrap">{t.rules}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowStats(true)}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-white px-3.5 text-sm font-medium text-[#0F1B2D] transition-colors hover:bg-[#F1F4F8]"
          >
            <BarChart3 className="h-4 w-4 text-[#003082]" aria-hidden="true" />
            <span className="whitespace-nowrap">{t.stats}</span>
          </button>
        </div>
      </div>

      {/* Active Play Area */}
      <div className="w-full">{children}</div>

      {/* Results Sheet */}
      {result && (
        <section
          aria-label="Game Results"
          className="mt-8 rounded-2xl border border-[#D4DCE6] bg-white p-6 shadow-sm sm:p-8"
        >
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-start">
            <div className="space-y-2">
              <p className="text-xs font-medium text-[#526075]">
                {getGameName(meta, lang)} · {modeLabel}
              </p>
              <h2 className="font-display text-2xl font-bold text-[#0F1B2D] sm:text-3xl">
                {result.headline}
              </h2>
              <p className="text-sm text-[#526075]">{result.subline}</p>

              <div className="pt-3 flex flex-wrap items-baseline gap-x-6 gap-y-2">
                <div>
                  <span className="block text-xs text-[#64748B]">Score</span>
                  <span className="font-mono text-3xl font-semibold text-[#003082] tabular-nums">
                    {result.score}
                  </span>
                  <span className="ml-1 font-mono text-sm text-[#64748B] tabular-nums">
                    / {result.maxScore}
                  </span>
                </div>
                {result.details?.map((d) => (
                  <div key={d.label}>
                    <span className="block text-xs text-[#64748B]">{d.label}</span>
                    <span className="font-mono text-base font-semibold text-[#0F1B2D] tabular-nums">
                      {d.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Spoiler-free Emoji Grid Preview */}
            <div className="rounded-xl border border-[#E2E7EE] bg-[#F7F8FA] px-5 py-4 font-mono text-sm leading-relaxed text-[#0F1B2D]">
              <div className="mb-1.5 text-xs font-medium text-[#64748B]">
                {lang === 'nl' ? 'Deelbare uitslag' : 'Shareable Grid'}
              </div>
              {result.emojiPreviewRows.map((row, idx) => (
                <div key={idx}>{row}</div>
              ))}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[#E2E7EE] pt-5">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#003082] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#002366]"
            >
              {copied ? (
                <Check className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4" aria-hidden="true" />
              )}
              <span className="whitespace-nowrap">{copied ? t.copied : t.shareResult}</span>
            </button>

            {onNextGauntlet && (
              <button
                type="button"
                onClick={onNextGauntlet}
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#F5B700] px-5 text-sm font-semibold text-[#0F1B2D] transition-colors hover:bg-[#E0A700]"
              >
                <span className="whitespace-nowrap">{t.nextGauntlet}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}

            {onPlayNewSeed && (
              <button
                type="button"
                onClick={onPlayNewSeed}
                className="inline-flex h-11 items-center gap-2 rounded-lg border border-[#D4DCE6] bg-white px-4 text-sm font-medium text-[#0F1B2D] transition-colors hover:bg-[#F1F4F8]"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span className="whitespace-nowrap">{t.playAgain}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onBack}
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-[#D4DCE6] bg-white px-4 text-sm font-medium text-[#0F1B2D] transition-colors hover:bg-[#F1F4F8]"
            >
              <span className="whitespace-nowrap">{t.backToHub}</span>
            </button>
          </div>
        </section>
      )}

      {/* Rules Modal */}
      {showRules && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.rules}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1B2D]/45 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#D4DCE6] bg-white p-6 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#0F1B2D]">
                {getGameName(meta, lang)} · {t.rules}
              </h3>
              <button
                type="button"
                aria-label="Close rules"
                onClick={() => setShowRules(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#526075] hover:bg-[#F1F4F8]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-sm leading-relaxed text-[#334155]">
              {lang === 'nl' ? meta.rulesNl : meta.rulesEn}
            </p>
          </div>
        </div>
      )}

      {/* Stats Modal */}
      {showStats && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.stats}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1B2D]/45 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#D4DCE6] bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#0F1B2D]">
                {getGameName(meta, lang)} · {t.stats}
              </h3>
              <button
                type="button"
                aria-label="Close stats"
                onClick={() => setShowStats(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#526075] hover:bg-[#F1F4F8]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-4 border-t border-[#E2E7EE] pt-4 text-center">
              <div>
                <div className="font-mono text-2xl font-bold text-[#0F1B2D] tabular-nums">
                  {statsSummary?.played ?? 0}
                </div>
                <div className="text-xs text-[#64748B]">
                  {lang === 'nl' ? 'Gespeeld' : 'Played'}
                </div>
              </div>
              <div>
                <div className="font-mono text-2xl font-bold text-[#003082] tabular-nums">
                  {statsSummary?.avgScore ?? 0}
                </div>
                <div className="text-xs text-[#64748B]">
                  {lang === 'nl' ? 'Gemiddeld' : 'Average'}
                </div>
              </div>
              <div>
                <div className="font-mono text-2xl font-bold text-[#0D9488] tabular-nums">
                  {statsSummary?.bestScore ?? 0}
                </div>
                <div className="text-xs text-[#64748B]">
                  {lang === 'nl' ? 'Beste' : 'Best'}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
