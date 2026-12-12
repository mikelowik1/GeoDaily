import React, { useMemo, useState } from 'react';
import { geoNaturalEarth1, geoPath } from 'd3-geo';
import { ArrowRight, CheckCircle2, Flag } from 'lucide-react';
import {
  COUNTRIES,
  COUNTRY_BY_ISO2,
  COUNTRY_BY_NUMERIC,
  CountryData,
  getCountryAreaKm2,
} from '../../data/countries';
import { GAMES_CATALOG, Lang, UI_TEXT } from '../../data/i18n';
import {
  RegionFilter,
  buildEmojiShareCard,
  generateBorderRoutePuzzle,
  getConnectedComponentFromEndpoints,
  isBorderRouteComplete,
} from '../../engine/gameLogic';
import { getWorldFeatures, hasCountryPolygon } from '../../utils/worldGeo';
import { FuzzyOption, FuzzySearchInput } from '../FuzzySearchInput';
import { GameResultSummary, GameShell } from '../GameShell';
import { SvgFlag } from '../SvgFlag';
import { ZoomableSvgMap } from '../ZoomableSvgMap';
import { playMiss, playSuccess } from '../../utils/sound';
import { recordCountryMastery } from '../../utils/passportStorage';
import { getGameShareUrl } from '../../utils/shareUtils';

interface BorderRouteGameProps {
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
  gauntletProgress?: { current: number; total: number; label?: string; nextLabel?: string } | null;
  statsSummary?: { played: number; avgScore: number; bestScore: number };
}

export const BorderRouteGame: React.FC<BorderRouteGameProps> = ({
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
  const meta = GAMES_CATALOG.find((g) => g.id === 'borderroute')!;
  const puzzle = useMemo(() => generateBorderRoutePuzzle(seed, region), [seed, region]);

  const startCountry = COUNTRY_BY_ISO2.get(puzzle.startIso2)!;
  const endCountry = COUNTRY_BY_ISO2.get(puzzle.endIso2)!;

  const [guesses, setGuesses] = useState<string[]>([]);
  const [hoveredName, setHoveredName] = useState<string | null>(null);
  const [gaveUp, setGaveUp] = useState(false);
  const solved = useMemo(
    () => isBorderRouteComplete(puzzle.startIso2, puzzle.endIso2, guesses),
    [puzzle.startIso2, puzzle.endIso2, guesses]
  );
  const failed = !solved && (guesses.length >= puzzle.maxGuesses || gaveUp);
  const done = solved || failed;

  const connectedSet = useMemo(
    () => getConnectedComponentFromEndpoints(puzzle.startIso2, puzzle.endIso2, guesses),
    [puzzle.startIso2, puzzle.endIso2, guesses]
  );

  const worldFeatures = useMemo(() => getWorldFeatures(), []);

  // Auto-frame projection centered on the midpoint between Start and End countries
  const { mapPaths, microstateMarkers } = useMemo(() => {
    const midLon = (startCountry.lon + endCountry.lon) / 2;
    const midLat = (startCountry.lat + endCountry.lat) / 2;
    const span = Math.max(
      Math.abs(startCountry.lon - endCountry.lon),
      Math.abs(startCountry.lat - endCountry.lat)
    );
    const scale = Math.min(820, Math.max(185, 6200 / (span + 16)));
    const proj = geoNaturalEarth1()
      .rotate([-midLon, 0])
      .center([0, midLat])
      .scale(scale)
      .translate([340, 175]);
    const pathGen = geoPath(proj);
    const markers = COUNTRIES.filter(
      (c) =>
        c.borders.length > 0 &&
        (!hasCountryPolygon(c.isoNumeric) || getCountryAreaKm2(c.iso2) < 2500)
    )
      .map((country) => {
        const pt = proj([country.lon, country.lat]);
        if (!pt) return null;
        return { country, x: pt[0], y: pt[1] };
      })
      .filter((m): m is { country: CountryData; x: number; y: number } => m !== null);
    return {
      mapPaths: worldFeatures.map((f) => ({
        feature: f,
        d: pathGen(f) ?? '',
        country: COUNTRY_BY_NUMERIC.get(f.isoNumeric),
      })),
      microstateMarkers: markers,
    };
  }, [worldFeatures, startCountry, endCountry]);

  const options = useMemo<FuzzyOption<CountryData>[]>(
    () =>
      COUNTRIES.filter((c) => c.iso2 !== puzzle.startIso2 && c.iso2 !== puzzle.endIso2).map(
        (c) => ({
          id: c.iso2,
          label: lang === 'nl' ? c.nameNl : c.nameEn,
          secondary: c.continent,
          searchTerms: [c.nameEn, c.nameNl, c.iso2, ...c.aliases],
          value: c,
        })
      ),
    [lang, puzzle.startIso2, puzzle.endIso2]
  );

  const submitCountry = (country: CountryData) => {
    if (
      done ||
      country.iso2 === puzzle.startIso2 ||
      country.iso2 === puzzle.endIso2 ||
      guesses.includes(country.iso2)
    ) {
      return;
    }
    const next = [...guesses, country.iso2];
    setGuesses(next);

    const nowSolved = isBorderRouteComplete(puzzle.startIso2, puzzle.endIso2, next);
    const onOptimal = puzzle.optimalPath.includes(country.iso2);

    if (nowSolved || onOptimal) {
      playSuccess(soundEnabled);
    } else {
      playMiss(soundEnabled);
    }

    if (nowSolved) {
      recordCountryMastery(
        [puzzle.startIso2, puzzle.endIso2, ...next.filter((iso) => puzzle.optimalPath.includes(iso))],
        'borderroute'
      );
    }

    if (nowSolved || next.length >= puzzle.maxGuesses) {
      const extra = Math.max(0, next.length - puzzle.optimalSteps);
      const score = nowSolved ? Math.max(400, 1000 - extra * 150) : 0;
      const optIcon = colorblind ? '🟦' : '🟩';
      const detourIcon = colorblind ? '🟧' : '🟨';
      const row = next
        .map((iso) => (puzzle.optimalPath.includes(iso) ? optIcon : detourIcon))
        .join('');
      onComplete?.(score, 1000, [
        `${nowSolved ? '✓' : '✗'} ${next.length}/${puzzle.optimalSteps} ${lang === 'nl' ? 'stappen' : 'stops'}`,
        row || '⬜',
      ]);
    }
  };

  const handleGuess = (opt: FuzzyOption<CountryData>) => {
    submitCountry(opt.value);
  };

  const handleGiveUp = () => {
    if (done) return;
    setGaveUp(true);
    const optIcon = colorblind ? '🟦' : '🟩';
    const detourIcon = colorblind ? '🟧' : '🟨';
    const row = guesses
      .map((iso) => (puzzle.optimalPath.includes(iso) ? optIcon : detourIcon))
      .join('');
    onComplete?.(0, 1000, [
      `✗ ${guesses.length}/${puzzle.optimalSteps} ${lang === 'nl' ? 'stappen' : 'stops'}`,
      row || '⬜',
    ]);
  };

  const extraSteps = Math.max(0, guesses.length - puzzle.optimalSteps);
  const finalScore = solved ? Math.max(400, 1000 - extraSteps * 150) : 0;

  const spoilerFreeRows = [
    `${solved ? '✓' : '✗'} ${guesses.length}/${puzzle.optimalSteps} ${lang === 'nl' ? 'stappen' : 'stops'}`,
    guesses
      .map((iso) =>
        puzzle.optimalPath.includes(iso) ? (colorblind ? '🟦' : '🟩') : colorblind ? '🟧' : '🟨'
      )
      .join('') || '⬜',
  ];

  const summary: GameResultSummary | null = done
    ? {
        score: finalScore,
        maxScore: 1000,
        headline: solved
          ? lang === 'nl'
            ? 'Grensroute Verbonden!'
            : 'Border Route Connected!'
          : lang === 'nl'
            ? 'Niet op tijd verbonden'
            : 'Route Revealed',
        subline: `${lang === 'nl' ? 'Kortste route' : 'Shortest path'}: ${puzzle.optimalPath
          .map((iso) => {
            const c = COUNTRY_BY_ISO2.get(iso);
            return c ? (lang === 'nl' ? c.nameNl : c.nameEn) : iso;
          })
          .join(' → ')}`,
        emojiPreviewRows: spoilerFreeRows,
        shareText: buildEmojiShareCard({
          gameName: lang === 'nl' ? 'Grensroute' : 'Border Route',
          dateLabel: modeLabel,
          score: finalScore,
          maxScore: 1000,
          rows: spoilerFreeRows,
          url: getGameShareUrl('borderroute'),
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
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Zoomed Route Map */}
        <div className="overflow-hidden rounded-2xl border border-[#CBD5E1] bg-[#DFECF8] dark:border-[#243247] dark:bg-[#0A1628] lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE3EC] bg-white px-5 py-3.5 dark:border-[#243247] dark:bg-[#111B2E]">
            <div className="flex items-center gap-2 text-base font-bold text-[#0F1B2D] dark:text-white">
              <span className="inline-flex items-center gap-1.5 font-display">
                <span className="h-3.5 w-5 overflow-hidden rounded-[2px] border border-black/10">
                  <SvgFlag iso2={startCountry.iso2} title={startCountry.nameEn} />
                </span>
                {lang === 'nl' ? startCountry.nameNl : startCountry.nameEn}
              </span>
              <ArrowRight className="h-4 w-4 text-[#003082] dark:text-[#60A5FA]" aria-hidden="true" />
              <span className="inline-flex items-center gap-1.5 font-display">
                <span className="h-3.5 w-5 overflow-hidden rounded-[2px] border border-black/10">
                  <SvgFlag iso2={endCountry.iso2} title={endCountry.nameEn} />
                </span>
                {lang === 'nl' ? endCountry.nameNl : endCountry.nameEn}
              </span>
            </div>
            <span className="font-mono text-xs text-[#526075] tabular-nums dark:text-[#94A3B8]">
              {lang === 'nl' ? 'Optimaal' : 'Optimal'}: {puzzle.optimalSteps}{' '}
              {lang === 'nl' ? 'tussenlanden' : 'stops'}
            </span>
          </div>

          <ZoomableSvgMap
            width={680}
            height={350}
            svgClassName="h-[290px] w-full sm:h-[360px]"
            ariaLabel="Border route map"
            lang={lang}
            maxScale={10}
            resetKey={`${seed}-${region}`}
            enableDoubleClickZoom
            testId="borderroute-map"
          >
            {({ scale, shouldSuppressClick }) => (
              <>
                {mapPaths.map(({ feature, d, country }) => {
                  const iso = country?.iso2;
                  let fill: string | undefined;
                  let extraClass = 'fill-white dark:fill-[#1A2940]';
                  const isHighlighted =
                    iso === puzzle.startIso2 ||
                    iso === puzzle.endIso2 ||
                    (iso ? guesses.includes(iso) : false) ||
                    (done && iso ? puzzle.optimalPath.includes(iso) : false);
                  if (iso === puzzle.startIso2) {
                    extraClass = 'fill-[#003082] dark:fill-[#3B82F6]';
                  } else if (iso === puzzle.endIso2) {
                    fill = colorblind ? '#E69F00' : '#F5B700';
                    extraClass = '';
                  } else if (iso && guesses.includes(iso)) {
                    fill = connectedSet.has(iso)
                      ? colorblind
                        ? '#0072B2'
                        : '#0D9488'
                      : '#94A3B8';
                    extraClass = '';
                  } else if (done && iso && puzzle.optimalPath.includes(iso)) {
                    fill = '#93C5FD';
                    extraClass = '';
                  }
                  const clickable = Boolean(
                    country &&
                      !done &&
                      iso !== puzzle.startIso2 &&
                      iso !== puzzle.endIso2 &&
                      !guesses.includes(country.iso2)
                  );
                  return (
                    <path
                      key={feature.featureKey}
                      d={d}
                      fill={fill}
                      vectorEffect="non-scaling-stroke"
                      strokeLinejoin="round"
                      strokeWidth={isHighlighted ? 1.15 : 0.8}
                      className={`stroke-[#8CA0B8] dark:stroke-[#3B506B] ${extraClass} ${
                        clickable ? 'cursor-pointer transition-opacity hover:opacity-80' : ''
                      }`}
                      onMouseEnter={() => {
                        if (country) {
                          setHoveredName(lang === 'nl' ? country.nameNl : country.nameEn);
                        }
                      }}
                      onMouseLeave={() => setHoveredName(null)}
                      onClick={() => {
                        if (shouldSuppressClick()) return;
                        if (country && clickable) submitCountry(country);
                      }}
                    />
                  );
                })}
                {microstateMarkers.map(({ country, x, y }) => {
                  const iso = country.iso2;
                  let fill: string | undefined;
                  let extraClass = 'fill-white dark:fill-[#2B3E5A]';
                  if (iso === puzzle.startIso2) {
                    extraClass = 'fill-[#003082] dark:fill-[#3B82F6]';
                  } else if (iso === puzzle.endIso2) {
                    fill = colorblind ? '#E69F00' : '#F5B700';
                    extraClass = '';
                  } else if (guesses.includes(iso)) {
                    fill = connectedSet.has(iso)
                      ? colorblind
                        ? '#0072B2'
                        : '#0D9488'
                      : '#94A3B8';
                    extraClass = '';
                  } else if (done && puzzle.optimalPath.includes(iso)) {
                    fill = '#93C5FD';
                    extraClass = '';
                  }
                  const clickable =
                    !done &&
                    iso !== puzzle.startIso2 &&
                    iso !== puzzle.endIso2 &&
                    !guesses.includes(iso);
                  return (
                    <circle
                      key={`ms-${iso}`}
                      cx={x}
                      cy={y}
                      r={3.5 / Math.pow(scale, 0.72)}
                      fill={fill}
                      vectorEffect="non-scaling-stroke"
                      strokeWidth={1.1}
                      className={`stroke-[#0F1B2D] dark:stroke-[#E2E8F0] ${extraClass} ${
                        clickable ? 'cursor-pointer transition-opacity hover:opacity-85' : ''
                      }`}
                      onMouseEnter={() =>
                        setHoveredName(lang === 'nl' ? country.nameNl : country.nameEn)
                      }
                      onMouseLeave={() => setHoveredName(null)}
                      onClick={() => {
                        if (shouldSuppressClick()) return;
                        if (clickable) submitCountry(country);
                      }}
                    />
                  );
                })}
              </>
            )}
          </ZoomableSvgMap>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DCE3EC] bg-white px-4 py-2 text-xs text-[#526075] dark:border-[#243247] dark:bg-[#111B2E] dark:text-[#94A3B8]">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#003082] dark:bg-[#3B82F6]" />
                <span>{lang === 'nl' ? 'Start' : 'Start'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-xs"
                  style={{ backgroundColor: colorblind ? '#E69F00' : '#F5B700' }}
                />
                <span>{lang === 'nl' ? 'Bestemming' : 'Destination'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-xs"
                  style={{ backgroundColor: colorblind ? '#0072B2' : '#0D9488' }}
                />
                <span>{lang === 'nl' ? 'Gekoppeld' : 'Linked'}</span>
              </span>
            </div>
            <span className="font-medium text-[#003082] dark:text-[#93C5FD]">
              {hoveredName
                ? `${lang === 'nl' ? 'Klik om toe te voegen' : 'Click to add'}: ${hoveredName}`
                : lang === 'nl'
                  ? 'Scroll om te zoomen · klik of typ een land'
                  : 'Scroll to zoom · click or type a country'}
            </span>
          </div>
        </div>

        {/* Input & Guessed Chain */}
        <div className="rounded-2xl border border-[#D4DCE6] bg-white p-5 dark:border-[#243247] dark:bg-[#111B2E] lg:col-span-5">
          <div className="mb-3 flex items-center justify-between text-xs font-medium text-[#526075] dark:text-[#94A3B8]">
            <span>
              {lang === 'nl' ? 'Stappen gebruikt' : 'Guesses used'}: {guesses.length} /{' '}
              {puzzle.maxGuesses}
            </span>
            <span>
              {lang === 'nl' ? 'Incl. Kanaaltunnel & Sontbrug' : 'Incl. Eurotunnel & Øresund'}
            </span>
          </div>

          <FuzzySearchInput
            options={options}
            onSelect={handleGuess}
            excludeIds={new Set(guesses)}
            disabled={done}
            placeholder={t.guessPlaceholderCountry}
            submitLabel={t.submitGuess}
            ariaLabel="Add bordering country"
          />

          <div className="mt-5 space-y-2">
            {guesses.length === 0 ? (
              <p className="text-sm text-[#7C8BA1] dark:text-[#94A3B8]">
                {lang === 'nl'
                  ? 'Voeg landen toe die aan het start- of eindland grenzen om de keten te sluiten.'
                  : 'Add countries bordering the start or destination to link the chain.'}
              </p>
            ) : (
              guesses.map((iso) => {
                const c = COUNTRY_BY_ISO2.get(iso)!;
                const onOptimal = puzzle.optimalPath.includes(iso);
                const connected = connectedSet.has(iso);
                return (
                  <div
                    key={iso}
                    className="flex items-center justify-between rounded-lg border border-[#E2E7EE] bg-[#F7F8FA] px-3.5 py-2.5 text-sm dark:border-[#243247] dark:bg-[#151F32]"
                  >
                    <div className="flex items-center gap-2">
                      <CheckCircle2
                        className={`h-4 w-4 shrink-0 ${
                          onOptimal
                            ? 'text-[#0D9488] dark:text-[#2DD4BF]'
                            : connected
                              ? 'text-[#D97706] dark:text-[#FBBF24]'
                              : 'text-[#94A3B8]'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="h-3.5 w-5 shrink-0 overflow-hidden rounded-[2px] border border-black/10">
                        <SvgFlag iso2={c.iso2} title={c.nameEn} />
                      </span>
                      <span className="font-medium text-[#0F1B2D] dark:text-white">
                        {lang === 'nl' ? c.nameNl : c.nameEn}
                      </span>
                    </div>
                    <span className="text-xs font-medium text-[#526075] dark:text-[#94A3B8]">
                      {onOptimal
                        ? lang === 'nl'
                          ? 'Op kortste route'
                          : 'On optimal path'
                        : connected
                          ? lang === 'nl'
                            ? 'Gekoppeld (omweg)'
                            : 'Linked (detour)'
                          : lang === 'nl'
                            ? 'Nog niet gekoppeld'
                            : 'Not yet linked'}
                    </span>
                  </div>
                );
              })
            )}
          </div>

          {!done && (
            <div className="mt-5 border-t border-[#EDF1F6] pt-3 dark:border-[#243247]">
              <button
                type="button"
                onClick={handleGiveUp}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-[#DC2626] dark:text-[#94A3B8] dark:hover:text-[#F87171]"
              >
                <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{lang === 'nl' ? 'Opgeven & kortste route tonen' : 'Give up & reveal shortest path'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </GameShell>
  );
};
