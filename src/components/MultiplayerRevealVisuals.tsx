import React, { useMemo } from 'react';
import { geoInterpolate, geoNaturalEarth1, geoPath } from 'd3-geo';
import { Lang } from '../data/i18n';
import { generatePinpointerCities, generateSpoordleRounds, RegionFilter } from '../engine/gameLogic';
import { generateAntipodeRounds, generatePhysicalAtlasRounds } from '../engine/realGeoLogic';
import { cleanStationName, formatTime } from '../engine/spoordleLogic';
import { RoundSubmission } from '../engine/multiplayerTypes';
import { getWorldFeatures } from '../utils/worldGeo';
import { ZoomableSvgMap } from './ZoomableSvgMap';

interface SpoordleMultiRevealProps {
  roundSeed: string;
  submissions: RoundSubmission[];
  lang: Lang;
}

export const SpoordleMultiAvatarReveal: React.FC<SpoordleMultiRevealProps> = ({
  roundSeed,
  submissions,
  lang,
}) => {
  const route = useMemo(() => generateSpoordleRounds(roundSeed, 1)[0], [roundSeed]);
  const startName = cleanStationName(route.vertrek);
  const endName = cleanStationName(route.aankomst);

  const maxMinutes = useMemo(() => {
    const guesses = submissions.map((s) => s.guessPayload.guessedMinutes ?? 60);
    return Math.max(240, route.reistijd + 30, ...guesses);
  }, [route.reistijd, submissions]);

  const toPercent = (min: number) => `${Math.max(2, Math.min(98, (min / maxMinutes) * 100))}%`;

  return (
    <div className="rounded-xl border border-[#DCE3EC] bg-[#F7F8FA] p-5 dark:border-[#243248] dark:bg-[#0D1627]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-medium text-[#526075] dark:text-[#94A3B8]">
            {lang === 'nl' ? 'Spoor-dle Vergelijking' : 'Spoor-dle Multi-Player Reveal'}
          </div>
          <div className="font-display text-base font-bold text-[#0F1B2D] dark:text-[#F1F5F9]">
            {startName} ➔ {endName}
          </div>
        </div>
        <div className="font-mono text-sm font-bold text-[#003082] tabular-nums dark:text-[#FFC917]">
          NS: {formatTime(route.reistijd, lang)}
        </div>
      </div>

      {/* Shared Time Slider with All Friends' Labeled Avatars */}
      <div className="relative mb-6 mt-12 h-3 rounded-full bg-[#DCE3EC] dark:bg-[#243248]">
        {/* True NS Time Pin */}
        <div
          className="absolute -top-6 flex -translate-x-1/2 flex-col items-center"
          style={{ left: toPercent(route.reistijd) }}
        >
          <span className="whitespace-nowrap rounded bg-[#003082] px-2 py-0.5 font-mono text-[10px] font-bold text-[#FFC917] tabular-nums">
            NS {formatTime(route.reistijd, lang)}
          </span>
          <div className="h-8 w-1 rounded-full bg-[#003082] dark:bg-[#FFC917]" />
        </div>

        {/* Friend Estimates */}
        {submissions.map((sub, i) => {
          const est = sub.guessPayload.guessedMinutes ?? 60;
          const gotBonus = (sub.guessPayload.transferBonus ?? 0) > 0;
          const verticalOffset = i % 2 === 0 ? 'top-5' : 'top-12';
          return (
            <div
              key={sub.userId}
              className={`absolute flex -translate-x-1/2 flex-col items-center ${verticalOffset}`}
              style={{ left: toPercent(est) }}
            >
              <div
                className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-white text-[10px] font-bold text-white shadow-sm"
                style={{ backgroundColor: sub.avatarColor }}
                title={`${sub.displayName}: ${formatTime(est, lang)}`}
              >
                {sub.displayName.slice(0, 2).toUpperCase()}
              </div>
              <span className="mt-0.5 whitespace-nowrap font-mono text-[10px] font-semibold text-[#0F1B2D] tabular-nums dark:text-[#E2E8F0]">
                {sub.displayName} ({formatTime(est, lang)}
                {gotBonus ? ' +🚆' : ''})
              </span>
            </div>
          );
        })}
      </div>

      <div className="mt-20 flex justify-between font-mono text-[11px] text-[#64748B] tabular-nums dark:text-[#94A3B8]">
        <span>0m</span>
        <span>{Math.round(maxMinutes * 0.25)}m</span>
        <span>{Math.round(maxMinutes * 0.5)}m</span>
        <span>{Math.round(maxMinutes * 0.75)}m</span>
        <span>{maxMinutes}m</span>
      </div>
    </div>
  );
};

interface PinpointerMultiRevealProps {
  roundSeed: string;
  region: RegionFilter;
  submissions: RoundSubmission[];
  lang: Lang;
  variant?: 'pinpointer' | 'physicalatlas' | 'antipode';
}

export const PinpointerMultiPinReveal: React.FC<PinpointerMultiRevealProps> = ({
  roundSeed,
  region,
  submissions,
  lang,
  variant = 'pinpointer',
}) => {
  const target = useMemo(() => {
    if (variant === 'physicalatlas') {
      const f = generatePhysicalAtlasRounds(roundSeed, 1, region)[0];
      return {
        title: lang === 'nl' ? f.nameNl : f.nameEn,
        subtitle: lang === 'nl' ? f.hintNl : f.hintEn,
        lat: f.lat,
        lon: f.lon,
      };
    }
    if (variant === 'antipode') {
      const a = generateAntipodeRounds(roundSeed, 1)[0];
      return {
        title:
          lang === 'nl'
            ? `Tegenvoeter van ${a.origin.nameNl}`
            : `Antipode of ${a.origin.nameEn}`,
        subtitle: lang === 'nl' ? a.origin.countryNl : a.origin.countryEn,
        lat: a.antipodeLat,
        lon: a.antipodeLon,
      };
    }
    const city = generatePinpointerCities(roundSeed, 1, region)[0];
    return {
      title: lang === 'nl' ? city.nameNl : city.nameEn,
      subtitle: lang === 'nl' ? city.countryNl : city.countryEn,
      lat: city.lat,
      lon: city.lon,
    };
  }, [roundSeed, region, variant, lang]);

  const worldFeatures = useMemo(() => getWorldFeatures(), []);
  const projection = useMemo(() => {
    if (region === 'Europe' && variant !== 'antipode') {
      return geoNaturalEarth1().center([14, 53]).scale(680).translate([430, 220]);
    }
    return geoNaturalEarth1().scale(158).translate([430, 225]);
  }, [region, variant]);

  const paths = useMemo(() => {
    const pathGen = geoPath(projection);
    return worldFeatures.map((f) => ({ id: f.featureKey, d: pathGen(f) ?? '' }));
  }, [worldFeatures, projection]);

  const targetPt = projection([target.lon, target.lat]);

  return (
    <div className="overflow-hidden rounded-xl border border-[#DCE3EC] bg-[#DDE9F5] dark:border-[#243248] dark:bg-[#0E1E36]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE3EC] bg-white px-4 py-2.5 dark:border-[#243248] dark:bg-[#111B2E]">
        <span className="font-display text-sm font-bold text-[#0F1B2D] dark:text-[#F1F5F9]">
          {target.title} · <span className="font-sans font-normal text-[#526075] dark:text-[#94A3B8]">{target.subtitle}</span>
        </span>
        <span className="text-xs text-[#526075] dark:text-[#94A3B8]">
          {submissions.length} {lang === 'nl' ? 'spelers gepind' : 'player pins'}
        </span>
      </div>
      <ZoomableSvgMap
        width={860}
        height={400}
        svgClassName="h-[260px] w-full sm:h-[320px]"
        ariaLabel="Multiplayer pins reveal map"
        lang={lang}
        maxScale={10}
        resetKey={roundSeed}
        enableDoubleClickZoom
        testId="multiplayer-pin-reveal-map"
      >
        {({ scale }) => {
          const strokeFactor = 1 / Math.pow(scale, 0.7);
          const markerFactor = 1 / Math.pow(scale, 0.75);
          return (
            <>
              {paths.map((p) => (
                <path
                  key={p.id}
                  d={p.d}
                  fill="#FFFFFF"
                  stroke="#B8C4D4"
                  strokeWidth={0.6 * strokeFactor}
                />
              ))}

              {/* Geodesic arcs & pins for each player */}
              {submissions.map((sub) => {
                const lat = sub.guessPayload.pinLat;
                const lon = sub.guessPayload.pinLon;
                if (typeof lat !== 'number' || typeof lon !== 'number') return null;
                const pt = projection([lon, lat]);
                if (!pt || !targetPt) return null;

                const interp = geoInterpolate([lon, lat], [target.lon, target.lat]);
                const arcPts: string[] = [];
                for (let i = 0; i <= 24; i++) {
                  const p = projection(interp(i / 24));
                  if (p) arcPts.push(`${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`);
                }

                return (
                  <g key={sub.userId}>
                    <path
                      d={arcPts.join(' ')}
                      fill="none"
                      stroke={sub.avatarColor}
                      strokeWidth={2 * markerFactor}
                      strokeDasharray={`${5 * markerFactor} ${3 * markerFactor}`}
                    />
                    <circle
                      cx={pt[0]}
                      cy={pt[1]}
                      r={6.5 * markerFactor}
                      fill={sub.avatarColor}
                      stroke="#FFFFFF"
                      strokeWidth={2 * markerFactor}
                    />
                    <text
                      x={pt[0]}
                      y={pt[1] - 10 * markerFactor}
                      textAnchor="middle"
                      fill="#0F1B2D"
                      fontSize={10 * markerFactor}
                      fontWeight="700"
                    >
                      {sub.displayName}
                    </text>
                  </g>
                );
              })}

              {/* True Target Marker */}
              {targetPt && (
                <g transform={`translate(${targetPt[0]}, ${targetPt[1]})`}>
                  <circle r={11 * markerFactor} fill="#0D9488" opacity="0.25" />
                  <circle
                    r={6 * markerFactor}
                    fill="#0D9488"
                    stroke="#FFFFFF"
                    strokeWidth={2 * markerFactor}
                  />
                </g>
              )}
            </>
          );
        }}
      </ZoomableSvgMap>
    </div>
  );
};
