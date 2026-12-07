import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { GAMES_CATALOG, GameId, Lang, UI_TEXT, getGameName } from '../data/i18n';
import { RegionFilter } from '../engine/gameLogic';

interface PracticeViewProps {
  lang: Lang;
  onLaunchPractice: (gameId: GameId, region: RegionFilter) => void;
}

export const PracticeView: React.FC<PracticeViewProps> = ({ lang, onLaunchPractice }) => {
  const t = UI_TEXT[lang];
  const [region, setRegion] = useState<RegionFilter>('World');

  return (
    <div className="mx-auto w-full max-w-[1140px] px-4 pb-16 pt-8 sm:px-6">
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-[#E2E7EE] pb-6 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F1B2D]">
            {t.practiceTitle}
          </h1>
          <p className="mt-1.5 text-sm text-[#526075]">{t.practiceSubtitle}</p>
        </div>

        {/* Interactive Region Filter Segmented Control */}
        <div className="inline-flex rounded-xl bg-[#E8EEF5] p-1">
          {(['World', 'Europe'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRegion(r)}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                region === r
                  ? 'bg-white text-[#003082] shadow-xs'
                  : 'text-[#526075] hover:text-[#0F1B2D]'
              }`}
            >
              {r === 'World'
                ? lang === 'nl'
                  ? 'Wereldwijd'
                  : 'World'
                : lang === 'nl'
                  ? 'Europa'
                  : 'Europe'}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {GAMES_CATALOG.map((g) => {
          const isNlRail = g.id === 'spoordle' || g.id === 'stationpinpointer';
          const isGlobalOnly = g.id === 'antipode';
          const resolvedRegion: RegionFilter = isNlRail
            ? 'Netherlands'
            : isGlobalOnly
              ? 'World'
              : region;
          return (
            <div
              key={g.id}
              className="flex flex-col justify-between rounded-2xl border border-[#D4DCE6] bg-white p-5 transition-colors hover:border-[#003082]"
            >
              <div>
                <p className="text-xs text-[#64748B]">
                  {isNlRail
                    ? `Netherlands · NS Rail · Max ${g.maxScore} pts`
                    : isGlobalOnly
                      ? `World · Global 3D · Max ${g.maxScore} pts`
                      : `${region} · Max ${g.maxScore} pts`}
                </p>
                <h2 className="mt-1.5 font-display text-lg font-bold text-[#0F1B2D]">
                  {getGameName(g, lang)}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#526075]">
                  {lang === 'nl' ? g.subtitleNl : g.subtitleEn}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onLaunchPractice(g.id, resolvedRegion)}
                className="mt-5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#EEF3FA] px-4 text-sm font-semibold text-[#003082] transition-colors hover:bg-[#003082] hover:text-white"
              >
                <span>{lang === 'nl' ? 'Start Oefenronde' : 'Start Practice'}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
