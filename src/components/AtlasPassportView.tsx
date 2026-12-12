import React, { useEffect, useMemo, useState } from 'react';
import { geoNaturalEarth1, geoPath } from 'd3-geo';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  Compass,
  Download,
  Flag,
  Globe2,
  Landmark,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  COUNTRIES,
  Continent,
  CountryData,
  formatPopulation,
  getCountryAreaKm2,
} from '../data/countries';
import { Lang } from '../data/i18n';
import { CONTINENT_LABELS, QuizScope } from '../data/worldQuizData';
import { TypingQuizMode } from '../engine/typingQuizCodec';
import {
  AtlasPassportMap,
  TOTAL_SOVEREIGN_COUNTRIES,
  loadAtlasPassport,
} from '../utils/passportStorage';
import {
  getMainlandSilhouetteFeature,
  getWorldFeatures,
  hasCountryPolygon,
} from '../utils/worldGeo';
import { SvgBounds, boundsFromPoints } from '../utils/mapViewport';
import { downloadOrShareScoreCardPng } from '../utils/scoreCardPng';
import { ZoomableSvgMap } from './ZoomableSvgMap';
import { SvgFlag } from './SvgFlag';

interface AtlasPassportViewProps {
  lang: Lang;
  colorblind: boolean;
  onBack: () => void;
  onLaunchTypingQuiz: (mode: TypingQuizMode, scope: QuizScope) => void;
}

type PassportFilter = 'all' | 'unmastered' | 'discovered' | 'mastered';

const MAP_WIDTH = 960;
const MAP_HEIGHT = 470;

const CONTINENT_ORDER: readonly Continent[] = [
  'Europe',
  'Asia',
  'Africa',
  'North America',
  'South America',
  'Oceania',
];

const SCOPE_PROJECTION: Record<
  QuizScope,
  { center: [number, number]; scale: number; translate: [number, number] }
> = {
  World: { center: [10, 12], scale: 174, translate: [MAP_WIDTH / 2, MAP_HEIGHT / 2 + 12] },
  Europe: { center: [16, 54], scale: 610, translate: [MAP_WIDTH / 2, MAP_HEIGHT / 2 + 16] },
  Asia: { center: [90, 32], scale: 335, translate: [MAP_WIDTH / 2, MAP_HEIGHT / 2 + 10] },
  Africa: { center: [20, 2], scale: 360, translate: [MAP_WIDTH / 2, MAP_HEIGHT / 2] },
  'North America': { center: [-96, 38], scale: 355, translate: [MAP_WIDTH / 2, MAP_HEIGHT / 2 + 10] },
  'South America': { center: [-60, -22], scale: 415, translate: [MAP_WIDTH / 2, MAP_HEIGHT / 2] },
  Oceania: { center: [152, -20], scale: 410, translate: [MAP_WIDTH / 2, MAP_HEIGHT / 2] },
};

const MODE_LABELS: Record<string, { nl: string; en: string }> = {
  silhouette: { nl: 'Omtrek', en: 'Silhouette' },
  heatmap: { nl: 'Warmtekaart', en: 'Heat Map' },
  flagreveal: { nl: 'Vlag Onthullen', en: 'Flag Reveal' },
  borderroute: { nl: 'Grensroute', en: 'Border Route' },
  geogrid: { nl: 'GeoGrid', en: 'GeoGrid' },
  capitaldeduction: { nl: 'Hoofdstad & Feiten', en: 'Capital & Stats' },
  higherlower: { nl: 'Hoger of Lager', en: 'Higher or Lower' },
  neighborrush: { nl: 'Buurlanden', en: 'Neighbor Rush' },
  capitalsprint: { nl: 'Hoofdsteden Sprint', en: 'Capital Sprint' },
  landmarks: { nl: 'Wereldwonderen', en: 'World Landmarks' },
  'typing:countries': { nl: 'Landen Quiz', en: 'Countries Quiz' },
  'typing:capitals': { nl: 'Hoofdsteden Quiz', en: 'Capitals Quiz' },
  'typing:flags': { nl: 'Vlaggen Quiz', en: 'Flags Quiz' },
};

function getExplorerRank(discovered: number, lang: Lang): string {
  if (discovered >= TOTAL_SOVEREIGN_COUNTRIES) {
    return lang === 'nl' ? 'Wereldatlas Grootmeester (197/197)' : 'World Atlas Grandmaster (197/197)';
  }
  if (discovered >= 150) return lang === 'nl' ? 'Meester-Cartograaf' : 'Master Cartographer';
  if (discovered >= 100) return lang === 'nl' ? 'Wereldontdekker' : 'Global Explorer';
  if (discovered >= 50) return lang === 'nl' ? 'Expeditieleider' : 'Expedition Leader';
  if (discovered >= 15) return lang === 'nl' ? 'Atlas-Reiziger' : 'Atlas Traveler';
  return lang === 'nl' ? 'Startende Ontdekker' : 'Rookie Explorer';
}

function getTier(passport: AtlasPassportMap, iso2: string): 0 | 1 | 2 {
  const entry = passport[iso2];
  if (!entry) return 0;
  if (entry.modes.length >= 3 || entry.count >= 5) return 2;
  return 1;
}

export const AtlasPassportView: React.FC<AtlasPassportViewProps> = ({
  lang,
  colorblind,
  onBack,
  onLaunchTypingQuiz,
}) => {
  const [passport, setPassport] = useState<AtlasPassportMap>(() => loadAtlasPassport());
  const [scope, setScope] = useState<QuizScope>('World');
  const [statusFilter, setStatusFilter] = useState<PassportFilter>('all');
  const [search, setSearch] = useState('');
  const [selectedIso2, setSelectedIso2] = useState<string>('NL');
  const [focusKey, setFocusKey] = useState<string | null>(null);

  useEffect(() => {
    const refresh = () => setPassport(loadAtlasPassport());
    window.addEventListener('dailyglobe:passport-updated', refresh);
    return () => window.removeEventListener('dailyglobe:passport-updated', refresh);
  }, []);

  const countryByNumeric = useMemo(() => {
    const map = new Map<string, CountryData>();
    for (const c of COUNTRIES) {
      map.set(c.isoNumeric.padStart(3, '0'), c);
    }
    return map;
  }, []);

  const countryByIso2 = useMemo(() => {
    const map = new Map<string, CountryData>();
    for (const c of COUNTRIES) map.set(c.iso2, c);
    return map;
  }, []);

  const worldFeatures = useMemo(() => getWorldFeatures(), []);
  const { projection, pathGen, renderedPaths, renderedMicrostates } = useMemo(() => {
    const cfg = SCOPE_PROJECTION[scope];
    const proj = geoNaturalEarth1()
      .center(cfg.center)
      .scale(cfg.scale)
      .translate(cfg.translate);
    const pg = geoPath(proj);

    const paths = worldFeatures
      .map((feat) => {
        const d = pg(feat);
        if (!d) return null;
        return {
          featureKey: feat.featureKey,
          isoNumeric: feat.isoNumeric,
          d,
          country: countryByNumeric.get(feat.isoNumeric),
        };
      })
      .filter(
        (
          item
        ): item is {
          featureKey: string;
          isoNumeric: string;
          d: string;
          country: CountryData | undefined;
        } => item !== null
      );

    const microstates = COUNTRIES.filter(
      (c) =>
        (scope === 'World' || c.continent === scope) &&
        (!hasCountryPolygon(c.isoNumeric) || getCountryAreaKm2(c.iso2) < 2500)
    )
      .map((c) => {
        const pt = proj([c.lon, c.lat]);
        if (!pt) return null;
        return { country: c, x: pt[0], y: pt[1] };
      })
      .filter((m): m is { country: CountryData; x: number; y: number } => m !== null);

    return {
      projection: proj,
      pathGen: pg,
      renderedPaths: paths,
      renderedMicrostates: microstates,
    };
  }, [worldFeatures, scope, countryByNumeric]);

  const stats = useMemo(() => {
    let discovered = 0;
    let mastered = 0;
    const byContinent = CONTINENT_ORDER.map((cont) => {
      const list = COUNTRIES.filter((c) => c.continent === cont);
      const disc = list.filter((c) => getTier(passport, c.iso2) >= 1).length;
      const mast = list.filter((c) => getTier(passport, c.iso2) === 2).length;
      return { continent: cont, total: list.length, discovered: disc, mastered: mast };
    });
    for (const c of COUNTRIES) {
      const tier = getTier(passport, c.iso2);
      if (tier >= 1) discovered += 1;
      if (tier === 2) mastered += 1;
    }
    return {
      discovered,
      mastered,
      total: COUNTRIES.length,
      pct: Math.round((discovered / Math.max(1, COUNTRIES.length)) * 100),
      byContinent,
    };
  }, [passport]);

  const filteredCountries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return COUNTRIES.filter((c) => {
      if (scope !== 'World' && c.continent !== scope) return false;
      const tier = getTier(passport, c.iso2);
      if (statusFilter === 'unmastered' && tier !== 0) return false;
      if (statusFilter === 'discovered' && tier !== 1) return false;
      if (statusFilter === 'mastered' && tier !== 2) return false;
      if (!q) return true;
      return (
        c.nameNl.toLowerCase().includes(q) ||
        c.nameEn.toLowerCase().includes(q) ||
        c.capitalNl.toLowerCase().includes(q) ||
        c.capitalEn.toLowerCase().includes(q) ||
        c.iso2.toLowerCase() === q
      );
    }).sort((a, b) => {
      const na = lang === 'nl' ? a.nameNl : a.nameEn;
      const nb = lang === 'nl' ? b.nameNl : b.nameEn;
      return na.localeCompare(nb, lang === 'nl' ? 'nl' : 'en');
    });
  }, [scope, statusFilter, search, passport, lang]);

  const selectedCountry = countryByIso2.get(selectedIso2) ?? COUNTRIES[0];
  const selectedEntry = passport[selectedCountry.iso2];
  const selectedTier = getTier(passport, selectedCountry.iso2);

  const selectedBounds = useMemo<SvgBounds | null>(() => {
    const feat = worldFeatures.find(
      (f) => f.isoNumeric === selectedCountry.isoNumeric.padStart(3, '0')
    );
    if (feat) {
      const mainland = getMainlandSilhouetteFeature(feat, selectedCountry.iso2);
      const [[x0, y0], [x1, y1]] = pathGen.bounds(mainland);
      if (
        Number.isFinite(x0) &&
        Number.isFinite(y0) &&
        Number.isFinite(x1) &&
        Number.isFinite(y1)
      ) {
        return {
          minX: Math.max(0, Math.min(MAP_WIDTH, x0)),
          minY: Math.max(0, Math.min(MAP_HEIGHT, y0)),
          maxX: Math.max(0, Math.min(MAP_WIDTH, x1)),
          maxY: Math.max(0, Math.min(MAP_HEIGHT, y1)),
        };
      }
    }
    return boundsFromPoints([projection([selectedCountry.lon, selectedCountry.lat])], 16);
  }, [worldFeatures, selectedCountry, pathGen, projection]);

  const discoveredFill = colorblind ? '#56B4E9' : '#0D9488';
  const masteredFill = colorblind ? '#0072B2' : '#F59E0B';

  const handleDownloadPassportPng = () => {
    const rows = stats.byContinent.map((b) => {
      const pct = Math.round((b.discovered / Math.max(1, b.total)) * 100);
      const icon = pct === 100 ? '🏆' : pct >= 50 ? '🟩' : pct > 0 ? '🟨' : '⬜';
      return `${icon} ${CONTINENT_LABELS[b.continent][lang]}: ${b.discovered}/${b.total} (${pct}%)`;
    });

    void downloadOrShareScoreCardPng(
      {
        title: lang === 'nl' ? 'Wereldpaspoort (197 Landen)' : 'World Passport (197 Nations)',
        subtitle: getExplorerRank(stats.discovered, lang),
        headline: `${stats.discovered} / ${stats.total} (${stats.pct}%)`,
        score: stats.discovered,
        maxScore: stats.total,
        rows,
        accentColor: '#FFC917',
        lang,
      },
      `dailyglobe-world-passport-${stats.discovered}-197.png`
    );
  };

  return (
    <div
      data-testid="atlas-passport-view"
      className="mx-auto w-full max-w-[1140px] px-4 pb-16 pt-6 sm:px-6"
    >
      {/* Top Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E7EE] pb-5 dark:border-[#243248]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#D4DCE6] bg-white px-3.5 text-sm font-medium text-[#0F1B2D] transition-colors hover:bg-[#F1F4F8] dark:border-[#243248] dark:bg-[#111B2E] dark:text-[#E2E8F0] dark:hover:bg-[#162238]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span className="whitespace-nowrap">
              {lang === 'nl' ? 'Terug naar Overzicht' : 'Back to Hub'}
            </span>
          </button>
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F1B2D] sm:text-3xl dark:text-white">
              {lang === 'nl' ? 'Wereldpaspoort' : 'World Passport'}
            </h1>
            <p className="text-xs text-[#526075] dark:text-[#94A3B8]">
              {lang === 'nl'
                ? 'Alle 197 soevereine landen · Vult zich automatisch in dagspellen & oefenquizzen'
                : 'All 197 sovereign nations · Fills automatically as you solve daily games & drills'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDownloadPassportPng}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#003082] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#002366] whitespace-nowrap dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>{lang === 'nl' ? 'Deel Paspoort PNG' : 'Save Passport PNG'}</span>
        </button>
      </div>

      {/* Mastery Summary + 6 Continent Progress Bars */}
      <section className="mb-6 rounded-2xl border border-[#D4DCE6] bg-white p-5 sm:p-6 dark:border-[#243248] dark:bg-[#111B2E]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold text-[#003082] dark:text-[#93C5FD]">
              <Award className="h-4 w-4 text-[#D97706] dark:text-[#FFC917]" aria-hidden="true" />
              <span>{getExplorerRank(stats.discovered, lang)}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[#526075] tabular-nums dark:text-[#94A3B8]">
                {stats.mastered} {lang === 'nl' ? 'volledig beheerst (3+ modi)' : 'mastered (3+ modes)'}
              </span>
            </div>
            <div className="mt-1 flex items-baseline gap-3">
              <span
                data-testid="passport-total-counter"
                className="font-display text-3xl font-extrabold text-[#0F1B2D] tabular-nums dark:text-white"
              >
                {stats.discovered}{' '}
                <span className="text-lg font-semibold text-[#64748B] dark:text-[#94A3B8]">
                  / {stats.total}
                </span>
              </span>
              <span className="font-mono text-sm font-bold text-[#0D9488] tabular-nums dark:text-[#5EEAD4]">
                {stats.pct}%
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-[#526075] dark:text-[#94A3B8]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-xs border border-[#94A3B8] bg-[#E2E8F0]" />
              {lang === 'nl' ? 'Onontdekt' : 'Undiscovered'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-xs" style={{ backgroundColor: discoveredFill }} />
              {lang === 'nl' ? 'Ontdekt (1–2 modi)' : 'Discovered (1–2 modes)'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-xs" style={{ backgroundColor: masteredFill }} />
              {lang === 'nl' ? 'Beheerst (3+ modi)' : 'Mastered (3+ modes)'}
            </span>
          </div>
        </div>

        {/* Global progress bar */}
        <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-[#1E293B]">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${stats.pct}%`, backgroundColor: discoveredFill }}
          />
        </div>

        {/* 6 Continent Filter Cards + World Reset */}
        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-7">
          <button
            type="button"
            onClick={() => setScope('World')}
            className={`rounded-xl border p-2.5 text-left transition-colors ${
              scope === 'World'
                ? 'border-[#003082] bg-[#EEF3FA] dark:border-[#FFC917] dark:bg-[#1E3A5F]/50'
                : 'border-[#E2E7EE] bg-[#F8FAFC] hover:border-[#003082] dark:border-[#1E293B] dark:bg-[#0B1220]'
            }`}
          >
            <div className="text-xs font-bold text-[#0F1B2D] dark:text-white">
              {CONTINENT_LABELS.World[lang]}
            </div>
            <div className="mt-1 font-mono text-xs font-semibold text-[#003082] tabular-nums dark:text-[#93C5FD]">
              {stats.discovered}/{stats.total}
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#DCE3EC] dark:bg-[#1E293B]">
              <div
                className="h-full rounded-full"
                style={{ width: `${stats.pct}%`, backgroundColor: discoveredFill }}
              />
            </div>
          </button>

          {stats.byContinent.map((c) => {
            const pct = Math.round((c.discovered / Math.max(1, c.total)) * 100);
            const active = scope === c.continent;
            return (
              <button
                key={c.continent}
                type="button"
                onClick={() => setScope(c.continent)}
                className={`rounded-xl border p-2.5 text-left transition-colors ${
                  active
                    ? 'border-[#003082] bg-[#EEF3FA] dark:border-[#FFC917] dark:bg-[#1E3A5F]/50'
                    : 'border-[#E2E7EE] bg-[#F8FAFC] hover:border-[#003082] dark:border-[#1E293B] dark:bg-[#0B1220]'
                }`}
              >
                <div className="truncate text-xs font-bold text-[#0F1B2D] dark:text-white">
                  {CONTINENT_LABELS[c.continent][lang]}
                </div>
                <div className="mt-1 font-mono text-xs font-semibold text-[#526075] tabular-nums dark:text-[#CBD5E1]">
                  {c.discovered}/{c.total}
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#DCE3EC] dark:bg-[#1E293B]">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: pct === 100 ? masteredFill : discoveredFill,
                    }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Split: Zoomable 197-Country World Mastery Map + Selected Country Inspector */}
      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="overflow-hidden rounded-2xl border border-[#CBD5E1] bg-[#DFECF8] lg:col-span-8 dark:border-[#243248] dark:bg-[#0A1628]">
          <ZoomableSvgMap
            width={MAP_WIDTH}
            height={MAP_HEIGHT}
            svgClassName="h-[310px] w-full sm:h-[400px]"
            ariaLabel={
              lang === 'nl'
                ? 'Interactieve Wereldpaspoort wereldkaart met alle 197 landen'
                : 'Interactive World Passport world mastery map covering all 197 nations'
            }
            lang={lang}
            maxScale={14}
            enableDoubleClickZoom
            resetKey={scope}
            focusBounds={selectedBounds}
            focusKey={focusKey}
            focusPadding={64}
            focusMaxScale={7}
            focusLabel={
              lang === 'nl'
                ? `Zoom in op ${selectedCountry.nameNl}`
                : `Zoom to ${selectedCountry.nameEn}`
            }
            testId="passport-world-map"
          >
            {({ scale, shouldSuppressClick }) => (
              <g>
                {renderedPaths.map(({ featureKey, d, country: c }) => {
                  const inScope = Boolean(c && (scope === 'World' || c.continent === scope));
                  const tier = c ? getTier(passport, c.iso2) : 0;
                  const isSelected = Boolean(c && c.iso2 === selectedCountry.iso2);

                  const customFill =
                    inScope && tier === 2
                      ? masteredFill
                      : inScope && tier === 1
                        ? discoveredFill
                        : undefined;

                  const baseFillClass = customFill
                    ? ''
                    : inScope
                      ? 'fill-white dark:fill-[#1A2940]'
                      : 'fill-[#CBD5E1] dark:fill-[#111D30]';

                  const strokeClass = isSelected
                    ? 'stroke-[#003082] dark:stroke-[#FFC917]'
                    : 'stroke-[#8CA0B8] dark:stroke-[#3B506B]';

                  return (
                    <path
                      key={featureKey}
                      d={d}
                      fill={customFill}
                      fillOpacity={inScope ? 1 : 0.55}
                      vectorEffect="non-scaling-stroke"
                      strokeLinejoin="round"
                      strokeWidth={isSelected ? 1.8 : 0.75}
                      className={`${baseFillClass} ${strokeClass} ${
                        c ? 'cursor-pointer transition-opacity hover:opacity-85' : ''
                      }`}
                      onClick={() => {
                        if (shouldSuppressClick()) return;
                        if (c) setSelectedIso2(c.iso2);
                      }}
                    >
                      {c && (
                        <title>
                          {lang === 'nl' ? c.nameNl : c.nameEn}
                          {tier === 2
                            ? lang === 'nl'
                              ? ' · Beheerst'
                              : ' · Mastered'
                            : tier === 1
                              ? lang === 'nl'
                                ? ' · Ontdekt'
                                : ' · Discovered'
                              : ''}
                        </title>
                      )}
                    </path>
                  );
                })}

                {/* Zoom-compensated clickable dots for microstates so tiny nations stay effortless to pick on 50m map */}
                {renderedMicrostates.map(({ country: c, x, y }) => {
                  const tier = getTier(passport, c.iso2);
                  const isSelected = c.iso2 === selectedCountry.iso2;
                  const customFill =
                    tier === 2 ? masteredFill : tier === 1 ? discoveredFill : undefined;
                  return (
                    <circle
                      key={`ms-${c.iso2}`}
                      cx={x}
                      cy={y}
                      r={(isSelected ? 5.2 : 3.2) / Math.pow(scale, 0.72)}
                      fill={customFill}
                      vectorEffect="non-scaling-stroke"
                      strokeWidth={isSelected ? 1.8 : 1.0}
                      className={`cursor-pointer ${
                        !customFill ? 'fill-white dark:fill-[#2B3E5A]' : ''
                      } ${
                        isSelected
                          ? 'stroke-[#003082] dark:stroke-[#FFC917]'
                          : 'stroke-[#0F1B2D] dark:stroke-[#E2E8F0]'
                      }`}
                      onClick={() => {
                        if (shouldSuppressClick()) return;
                        setSelectedIso2(c.iso2);
                      }}
                    >
                      <title>{lang === 'nl' ? c.nameNl : c.nameEn}</title>
                    </circle>
                  );
                })}
              </g>
            )}
          </ZoomableSvgMap>
        </div>

        {/* Country Inspector Panel */}
        <aside
          data-testid="passport-country-inspector"
          className="flex flex-col justify-between rounded-2xl border border-[#D4DCE6] bg-white p-5 lg:col-span-4 dark:border-[#243248] dark:bg-[#111B2E]"
        >
          <div>
            <div className="flex items-start justify-between gap-3">
              <div className="overflow-hidden rounded-lg border border-black/10 shadow-xs dark:border-white/10">
                <SvgFlag
                  iso2={selectedCountry.iso2}
                  className="h-14 w-22"
                  title={lang === 'nl' ? selectedCountry.nameNl : selectedCountry.nameEn}
                />
              </div>
              <span
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-bold ${
                  selectedTier === 2
                    ? 'bg-[#FEF3C7] text-[#92400E] dark:bg-[#451A03] dark:text-[#FFC917]'
                    : selectedTier === 1
                      ? 'bg-[#ECFDF5] text-[#047857] dark:bg-[#064E3B] dark:text-[#6EE7B7]'
                      : 'bg-[#F1F5F9] text-[#526075] dark:bg-[#1E293B] dark:text-[#94A3B8]'
                }`}
              >
                {selectedTier === 2 ? (
                  <>
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    {lang === 'nl' ? 'Beheerst' : 'Mastered'}
                  </>
                ) : selectedTier === 1 ? (
                  <>
                    <Check className="h-3 w-3" aria-hidden="true" />
                    {lang === 'nl' ? 'Ontdekt' : 'Discovered'}
                  </>
                ) : (
                  lang === 'nl' ? 'Nog onontdekt' : 'Undiscovered'
                )}
              </span>
            </div>

            <h2 className="mt-3 font-display text-2xl font-bold text-[#0F1B2D] dark:text-white">
              {lang === 'nl' ? selectedCountry.nameNl : selectedCountry.nameEn}
            </h2>
            <p className="text-xs font-medium text-[#526075] dark:text-[#94A3B8]">
              {CONTINENT_LABELS[selectedCountry.continent][lang]} · {selectedCountry.iso2}
            </p>

            <dl className="mt-4 grid grid-cols-2 gap-3 border-y border-[#EDF1F6] py-3.5 text-xs dark:border-[#1E293B]">
              <div>
                <dt className="text-[#64748B] dark:text-[#94A3B8]">
                  {lang === 'nl' ? 'Hoofdstad' : 'Capital'}
                </dt>
                <dd className="mt-0.5 font-semibold text-[#0F1B2D] dark:text-[#F1F5F9]">
                  {lang === 'nl' ? selectedCountry.capitalNl : selectedCountry.capitalEn}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B] dark:text-[#94A3B8]">
                  {lang === 'nl' ? 'Inwoners' : 'Population'}
                </dt>
                <dd className="mt-0.5 font-mono font-semibold text-[#0F1B2D] tabular-nums dark:text-[#F1F5F9]">
                  {formatPopulation(selectedCountry.populationM, lang)}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B] dark:text-[#94A3B8]">
                  {lang === 'nl' ? 'Oppervlakte' : 'Land Area'}
                </dt>
                <dd className="mt-0.5 font-mono font-semibold text-[#0F1B2D] tabular-nums dark:text-[#F1F5F9]">
                  {getCountryAreaKm2(selectedCountry.iso2).toLocaleString('nl-NL')} km²
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B] dark:text-[#94A3B8]">
                  {lang === 'nl' ? 'Keer goed geraden' : 'Times Solved'}
                </dt>
                <dd className="mt-0.5 font-mono font-semibold text-[#003082] tabular-nums dark:text-[#93C5FD]">
                  {selectedEntry?.count ?? 0}×
                </dd>
              </div>
            </dl>

            <div className="mt-3.5">
              <p className="text-xs font-semibold text-[#526075] dark:text-[#94A3B8]">
                {lang === 'nl' ? 'Vrijgespeeld via:' : 'Mastered in:'}
              </p>
              {selectedEntry && selectedEntry.modes.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {selectedEntry.modes.map((m) => (
                    <span
                      key={m}
                      className="rounded-md border border-[#DCE3EC] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-semibold text-[#003082] dark:border-[#334155] dark:bg-[#0B1220] dark:text-[#93C5FD]"
                    >
                      {MODE_LABELS[m]?.[lang] ?? m}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-1.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {lang === 'nl'
                    ? 'Nog niet ontdekt — oefen dit continent om dit land aan je paspoort toe te voegen.'
                    : 'Not discovered yet — practice this continent to stamp this nation into your passport.'}
                </p>
              )}
            </div>
          </div>

          {/* Direct Practice Launchers for this Continent */}
          <div className="mt-5 space-y-2 border-t border-[#EDF1F6] pt-4 dark:border-[#1E293B]">
            <p className="text-[11px] font-semibold text-[#526075] dark:text-[#94A3B8]">
              {lang === 'nl'
                ? `Oefen ${CONTINENT_LABELS[selectedCountry.continent].nl} direct:`
                : `Practice ${CONTINENT_LABELS[selectedCountry.continent].en} now:`}
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => onLaunchTypingQuiz('countries', selectedCountry.continent)}
                className="inline-flex h-9 items-center justify-center gap-1 rounded-lg border border-[#D4DCE6] bg-[#F8FAFC] px-2 text-xs font-semibold text-[#003082] transition-colors hover:bg-[#EEF3FA] dark:border-[#334155] dark:bg-[#0B1220] dark:text-[#93C5FD]"
              >
                <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{lang === 'nl' ? 'Landen' : 'Countries'}</span>
              </button>
              <button
                type="button"
                onClick={() => onLaunchTypingQuiz('capitals', selectedCountry.continent)}
                className="inline-flex h-9 items-center justify-center gap-1 rounded-lg border border-[#D4DCE6] bg-[#F8FAFC] px-2 text-xs font-semibold text-[#0F766E] transition-colors hover:bg-[#F0FDFA] dark:border-[#334155] dark:bg-[#0B1220] dark:text-[#5EEAD4]"
              >
                <Landmark className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{lang === 'nl' ? 'Steden' : 'Capitals'}</span>
              </button>
              <button
                type="button"
                onClick={() => onLaunchTypingQuiz('flags', selectedCountry.continent)}
                className="inline-flex h-9 items-center justify-center gap-1 rounded-lg border border-[#D4DCE6] bg-[#F8FAFC] px-2 text-xs font-semibold text-[#B45309] transition-colors hover:bg-[#FFFBEB] dark:border-[#334155] dark:bg-[#0B1220] dark:text-[#FFC917]"
              >
                <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{lang === 'nl' ? 'Vlaggen' : 'Flags'}</span>
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* Searchable 197-Country Collection List */}
      <section className="rounded-2xl border border-[#D4DCE6] bg-white p-5 sm:p-6 dark:border-[#243248] dark:bg-[#111B2E]">
        <div className="mb-4 flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', nl: 'Alle', en: 'All' },
                { id: 'unmastered', nl: 'Onontdekt', en: 'Undiscovered' },
                { id: 'discovered', nl: 'Ontdekt', en: 'Discovered' },
                { id: 'mastered', nl: 'Beheerst', en: 'Mastered' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`h-9 rounded-lg px-3 text-xs font-semibold whitespace-nowrap transition-colors ${
                  statusFilter === f.id
                    ? 'bg-[#003082] text-white dark:bg-[#FFC917] dark:text-[#0F1B2D]'
                    : 'border border-[#D4DCE6] bg-[#F8FAFC] text-[#334155] hover:bg-[#EEF3FA] dark:border-[#243248] dark:bg-[#0B1220] dark:text-[#CBD5E1]'
                }`}
              >
                {lang === 'nl' ? f.nl : f.en}
              </button>
            ))}
            <span className="ml-1 font-mono text-xs text-[#64748B] tabular-nums dark:text-[#94A3B8]">
              {filteredCountries.length} {lang === 'nl' ? 'landen' : 'nations'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  lang === 'nl' ? 'Zoek land of hoofdstad…' : 'Search country or capital…'
                }
                className="h-9 w-full rounded-lg border border-[#D4DCE6] bg-[#F8FAFC] pl-9 pr-3 text-xs text-[#0F1B2D] focus:border-[#003082] focus:bg-white focus:outline-hidden dark:border-[#334155] dark:bg-[#0B1220] dark:text-white"
              />
            </div>

            <button
              type="button"
              onClick={() => onLaunchTypingQuiz('countries', scope)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#003082] px-3.5 text-xs font-semibold text-white hover:bg-[#002366] whitespace-nowrap dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
            >
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{lang === 'nl' ? 'Oefen selectie' : 'Practice Scope'}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {filteredCountries.map((c) => {
            const tier = getTier(passport, c.iso2);
            const entry = passport[c.iso2];
            const isSelected = c.iso2 === selectedCountry.iso2;
            const cName = lang === 'nl' ? c.nameNl : c.nameEn;
            const capName = lang === 'nl' ? c.capitalNl : c.capitalEn;

            return (
              <button
                key={c.iso2}
                type="button"
                onClick={() => {
                  setSelectedIso2(c.iso2);
                  setFocusKey(`${scope}-${c.iso2}-${Date.now()}`);
                }}
                className={`flex items-center justify-between gap-2.5 rounded-xl border p-2.5 text-left transition-colors ${
                  isSelected
                    ? 'border-[#003082] bg-[#EEF3FA] dark:border-[#FFC917] dark:bg-[#1E3A5F]/50'
                    : tier === 2
                      ? 'border-[#F59E0B]/45 bg-[#FFFBEB] dark:border-[#D97706]/50 dark:bg-[#451A03]/25'
                      : tier === 1
                        ? 'border-[#99F6E4] bg-[#F0FDFA] dark:border-[#115E59] dark:bg-[#042F2E]/45'
                        : 'border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#CBD5E1] dark:border-[#1E293B] dark:bg-[#0B1220]'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="shrink-0 overflow-hidden rounded border border-black/10 dark:border-white/10">
                    <SvgFlag iso2={c.iso2} className="h-6 w-9" title={cName} />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-[#0F1B2D] dark:text-[#F1F5F9]">
                      {cName}
                    </div>
                    <div className="truncate text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                      {capName}
                    </div>
                  </div>
                </div>
                <span className="shrink-0 font-mono text-[11px] font-bold tabular-nums">
                  {tier === 2 ? (
                    <span className="text-[#B45309] dark:text-[#FFC917]">★ {entry?.modes.length}</span>
                  ) : tier === 1 ? (
                    <span className="text-[#0F766E] dark:text-[#5EEAD4]">✓ {entry?.modes.length}</span>
                  ) : (
                    <span className="text-[#94A3B8] dark:text-[#475569]">—</span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
