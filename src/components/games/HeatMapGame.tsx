import React, { useMemo, useState } from 'react';
import { geoNaturalEarth1, geoPath } from 'd3-geo';
import { COUNTRIES, COUNTRY_BY_NUMERIC, CountryData, getCountryAreaKm2 } from '../../data/countries';
import { GAMES_CATALOG, Lang, UI_TEXT } from '../../data/i18n';
import {
  CountryGuessFeedback,
  RegionFilter,
  buildEmojiShareCard,
  evaluateCountryGuess,
  getHeatMapColor,
  pickCountryForGame,
} from '../../engine/gameLogic';
import { getWorldFeatures, hasCountryPolygon } from '../../utils/worldGeo';
import { FuzzyOption, FuzzySearchInput } from '../FuzzySearchInput';
import { GameResultSummary, GameShell } from '../GameShell';
import { ZoomableSvgMap } from '../ZoomableSvgMap';
import { playMiss, playSuccess } from '../../utils/sound';
import { recordCountryMastery } from '../../utils/passportStorage';

interface HeatMapGameProps {
  seed: string;
  modeLabel: string;
  region?: RegionFilter;
  lang: Lang;
  colorblind: boolean;
  soundEnabled: boolean;
  onBack: () => void;
  onComplete?: (score: number, maxScore: number, emojiRows: string[]) => void;
  onPlayNewSeed?: () => void;
  onNextGauntlet?: () => void;
  gauntletProgress?: { current: number; total: number } | null;
  statsSummary?: { played: number; avgScore: number; bestScore: number };
}

export const HeatMapGame: React.FC<HeatMapGameProps> = ({
  seed,
  modeLabel,
  region = 'World',
  lang,
  colorblind,
  soundEnabled,
  onBack,
  onComplete,
  onPlayNewSeed,
  onNextGauntlet,
  gauntletProgress,
  statsSummary,
}) => {
  const t = UI_TEXT[lang];
  const meta = GAMES_CATALOG.find((g) => g.id === 'heatmap')!;
  const target = useMemo(
    () => pickCountryForGame('heatmap', seed, region),
    [seed, region]
  );

  const [guesses, setGuesses] = useState<CountryGuessFeedback[]>([]);
  const [hoveredName, setHoveredName] = useState<string | null>(null);

  const solved = guesses.some((g) => g.isCorrect);
  const worldFeatures = useMemo(() => getWorldFeatures(), []);

  const { paths, microstateMarkers } = useMemo(() => {
    const proj =
      region === 'Europe'
        ? geoNaturalEarth1().center([14, 53]).scale(680).translate([430, 220])
        : geoNaturalEarth1().scale(158).translate([430, 225]);
    const pathGen = geoPath(proj);
    const markers = COUNTRIES.filter(
      (c) => !hasCountryPolygon(c.isoNumeric) || getCountryAreaKm2(c.iso2) < 2500
    )
      .map((country) => {
        const pt = proj([country.lon, country.lat]);
        if (!pt) return null;
        return { country, x: pt[0], y: pt[1] };
      })
      .filter((m): m is { country: CountryData; x: number; y: number } => m !== null);
    return {
      paths: worldFeatures.map((f) => ({
        feature: f,
        d: pathGen(f) ?? '',
        country: COUNTRY_BY_NUMERIC.get(f.isoNumeric),
      })),
      microstateMarkers: markers,
    };
  }, [worldFeatures, region]);

  const guessMap = useMemo(
    () => new Map(guesses.map((g) => [g.guess.iso2, g])),
    [guesses]
  );

  const options = useMemo<FuzzyOption<CountryData>[]>(
    () =>
      COUNTRIES.map((c) => ({
        id: c.iso2,
        label: lang === 'nl' ? c.nameNl : c.nameEn,
        secondary: c.continent,
        searchTerms: [c.nameEn, c.nameNl, c.iso2, ...c.aliases],
        value: c,
      })),
    [lang]
  );

  const submitCountry = (country: CountryData) => {
    if (solved || guessMap.has(country.iso2)) return;
    const fb = evaluateCountryGuess(country, target);
    const next = [...guesses, fb];
    setGuesses(next);

    if (fb.isCorrect) {
      playSuccess(soundEnabled);
      recordCountryMastery(target.iso2, 'heatmap');
      const score = Math.max(200, 1000 - (next.length - 1) * 75);
      const rows = [
        next
          .map((g) => {
            if (g.isCorrect) return '🎯';
            if (g.distanceKm < 1200) return '🟥';
            if (g.distanceKm < 2800) return '🟧';
            if (g.distanceKm < 5500) return '🟨';
            return '⬜';
          })
          .join(''),
      ];
      onComplete?.(score, 1000, rows);
    } else {
      playMiss(soundEnabled);
    }
  };

  const sortedGuesses = useMemo(
    () => [...guesses].sort((a, b) => a.distanceKm - b.distanceKm),
    [guesses]
  );

  const score = solved ? Math.max(200, 1000 - (guesses.length - 1) * 75) : 0;
  const targetName = lang === 'nl' ? target.nameNl : target.nameEn;

  const summary: GameResultSummary | null = solved
    ? {
        score,
        maxScore: 1000,
        headline: `${targetName}!`,
        subline:
          lang === 'nl'
            ? `Gevonden op de warmtekaart in ${guesses.length} gokken.`
            : `Located on the heat map in ${guesses.length} guesses.`,
        emojiPreviewRows: [
          guesses
            .map((g) =>
              g.isCorrect
                ? '🎯'
                : g.distanceKm < 1200
                  ? '🟥'
                  : g.distanceKm < 2800
                    ? '🟧'
                    : g.distanceKm < 5500
                      ? '🟨'
                      : '⬜'
            )
            .join(''),
        ],
        shareText: buildEmojiShareCard({
          gameName: lang === 'nl' ? 'Warmtekaart' : 'Heat Map',
          dateLabel: modeLabel,
          score,
          maxScore: 1000,
          rows: [
            guesses
              .map((g) =>
                g.isCorrect
                  ? '🎯'
                  : g.distanceKm < 1200
                    ? '🟥'
                    : g.distanceKm < 2800
                      ? '🟧'
                      : g.distanceKm < 5500
                        ? '🟨'
                        : '⬜'
              )
              .join(''),
          ],
        }),
      }
    : null;

  return (
    <GameShell
      meta={meta}
      lang={lang}
      modeLabel={modeLabel}
      onBack={onBack}
      result={summary}
      onPlayNewSeed={onPlayNewSeed}
      onNextGauntlet={onNextGauntlet}
      gauntletProgress={gauntletProgress}
      statsSummary={statsSummary}
    >
      <div className="space-y-5">
        {/* Interactive Vector World Heat Map */}
        <div className="relative overflow-hidden rounded-2xl border border-[#CBD5E1] bg-[#DFECF8] dark:border-[#243247] dark:bg-[#0A1628]">
          <ZoomableSvgMap
            width={860}
            height={440}
            svgClassName="h-[300px] w-full sm:h-[410px]"
            ariaLabel="Interactive world heat map"
            lang={lang}
            maxScale={12}
            resetKey={`${seed}-${region}`}
            testId="heatmap-map"
          >
            {({ scale, shouldSuppressClick }) => (
              <>
                {paths.map(({ feature, d, country }) => {
                  const fb = country ? guessMap.get(country.iso2) : undefined;
                  const fill = fb
                    ? getHeatMapColor(fb.distanceKm, fb.isCorrect, colorblind).fill
                    : undefined;
                  return (
                    <path
                      key={feature.featureKey}
                      d={d}
                      fill={fill}
                      vectorEffect="non-scaling-stroke"
                      strokeLinejoin="round"
                      strokeWidth={fb ? 1.15 : 0.75}
                      className={`stroke-[#8CA0B8] dark:stroke-[#3B506B] ${
                        !fb ? 'fill-white dark:fill-[#1A2940]' : ''
                      } ${country && !solved ? 'cursor-pointer transition-opacity hover:opacity-80' : ''}`}
                      onMouseEnter={() => {
                        if (country) {
                          setHoveredName(lang === 'nl' ? country.nameNl : country.nameEn);
                        }
                      }}
                      onMouseLeave={() => setHoveredName(null)}
                      onClick={() => {
                        if (shouldSuppressClick()) return;
                        if (country && !solved) submitCountry(country);
                      }}
                    />
                  );
                })}
                {/* Clickable microstate markers so tiny nations remain easy to spot & click on 50m world map */}
                {microstateMarkers.map(({ country, x, y }) => {
                  const fb = guessMap.get(country.iso2);
                  const fill = fb
                    ? getHeatMapColor(fb.distanceKm, fb.isCorrect, colorblind).fill
                    : undefined;
                  const r = (fb ? 4.2 : 3.0) / Math.pow(scale, 0.72);
                  return (
                    <circle
                      key={`ms-${country.iso2}`}
                      cx={x}
                      cy={y}
                      r={r}
                      fill={fill}
                      vectorEffect="non-scaling-stroke"
                      strokeWidth={1.1}
                      className={`stroke-[#0F1B2D] dark:stroke-[#E2E8F0] ${
                        !fb ? 'fill-white dark:fill-[#2B3E5A]' : ''
                      } ${!solved ? 'cursor-pointer transition-opacity hover:opacity-85' : ''}`}
                      onMouseEnter={() =>
                        setHoveredName(lang === 'nl' ? country.nameNl : country.nameEn)
                      }
                      onMouseLeave={() => setHoveredName(null)}
                      onClick={() => {
                        if (shouldSuppressClick()) return;
                        if (!solved) submitCountry(country);
                      }}
                    />
                  );
                })}
              </>
            )}
          </ZoomableSvgMap>

          {/* Subtle legend + hover readout */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DCE3EC] bg-white px-4 py-2.5 text-xs text-[#526075] dark:border-[#243247] dark:bg-[#111B2E] dark:text-[#94A3B8]">
            <div className="flex items-center gap-3">
              <span className="font-medium text-[#0F1B2D] dark:text-white">
                {lang === 'nl' ? 'Temperatuur:' : 'Heat scale:'}
              </span>
              {[
                { km: 10000, label: lang === 'nl' ? 'Koud' : 'Cold' },
                { km: 4000, label: lang === 'nl' ? 'Lauw' : 'Warm' },
                { km: 1800, label: lang === 'nl' ? 'Heet' : 'Hot' },
                { km: 600, label: lang === 'nl' ? 'Bloedheet' : 'Scorching' },
              ].map((s) => (
                <span key={s.label} className="inline-flex items-center gap-1.5">
                  <span
                    className="h-3 w-3 rounded-sm border border-[#CBD5E1] dark:border-[#334155]"
                    style={{
                      backgroundColor: getHeatMapColor(s.km, false, colorblind).fill,
                    }}
                  />
                  <span>{s.label}</span>
                </span>
              ))}
            </div>
            <span className="font-medium text-[#003082] dark:text-[#93C5FD]">
              {hoveredName
                ? `${lang === 'nl' ? 'Klik om te raden' : 'Click to guess'}: ${hoveredName}`
                : lang === 'nl'
                  ? 'Scroll om te zoomen · klik een land of typ'
                  : 'Scroll to zoom · click a country or type'}
            </span>
          </div>
        </div>

        {/* Search + Closest Guesses Ranked List */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="rounded-2xl border border-[#D4DCE6] bg-white p-5 dark:border-[#243247] dark:bg-[#111B2E] lg:col-span-5">
            <div className="mb-3 text-xs font-medium text-[#526075] dark:text-[#94A3B8]">
              {lang === 'nl' ? 'Aantal gokken' : 'Guesses made'}:{' '}
              <span className="font-mono font-semibold text-[#0F1B2D] tabular-nums dark:text-white">
                {guesses.length}
              </span>
            </div>
            <FuzzySearchInput
              options={options}
              onSelect={(opt) => submitCountry(opt.value)}
              excludeIds={new Set(guesses.map((g) => g.guess.iso2))}
              disabled={solved}
              placeholder={t.guessPlaceholderCountry}
              submitLabel={t.submitGuess}
              ariaLabel="Guess country on heat map"
            />
          </div>

          <div className="rounded-2xl border border-[#D4DCE6] bg-white p-5 dark:border-[#243247] dark:bg-[#111B2E] lg:col-span-7">
            <div className="mb-3 text-xs font-semibold text-[#526075] dark:text-[#94A3B8]">
              {lang === 'nl' ? 'Dichtstbijzijnde gokken' : 'Closest Guesses'}
            </div>
            {sortedGuesses.length === 0 ? (
              <p className="text-sm text-[#7C8BA1] dark:text-[#94A3B8]">
                {lang === 'nl'
                  ? 'Nog geen landen geraden. Begin door op een land te klikken of er een in te typen.'
                  : 'No countries guessed yet. Click any country on the map or type one to start.'}
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {sortedGuesses.slice(0, 8).map((g) => {
                  const heat = getHeatMapColor(g.distanceKm, g.isCorrect, colorblind);
                  return (
                    <div
                      key={g.guess.iso2}
                      className="flex items-center justify-between rounded-lg border border-[#E2E7EE] bg-[#F7F8FA] px-3 py-2 text-sm dark:border-[#243247] dark:bg-[#151F32]"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="h-3.5 w-3.5 shrink-0 rounded-sm border border-[#0F1B2D]/15 dark:border-white/15"
                          style={{ backgroundColor: heat.fill }}
                        />
                        <span className="font-medium text-[#0F1B2D] dark:text-white">
                          {lang === 'nl' ? g.guess.nameNl : g.guess.nameEn}
                        </span>
                      </div>
                      <span className="font-mono text-xs text-[#526075] tabular-nums dark:text-[#CBD5E1]">
                        {g.isCorrect
                          ? lang === 'nl'
                            ? 'Gevonden!'
                            : 'Found!'
                          : `${g.distanceKm.toLocaleString()} km · ${lang === 'nl' ? heat.labelNl : heat.labelEn}`}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </GameShell>
  );
};
