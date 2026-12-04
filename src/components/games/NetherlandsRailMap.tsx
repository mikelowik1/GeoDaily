import React, { useMemo } from 'react';
import {
  ComputedRailRoute,
  DUTCH_STATIONS,
  NL_IJSSELMEER_COORDS,
  NL_OUTLINE_COORDS,
  NL_WADDEN_ISLANDS,
  NS_RAIL_EDGES,
  STATION_MAP,
} from '../../data/dutchStations';

interface NetherlandsRailMapProps {
  route: ComputedRailRoute;
  revealed: boolean;
  colorblind?: boolean;
  compact?: boolean;
}

// Equirectangular projection tailored to Netherlands (lon 3.2..7.3, lat 50.65..53.65)
const LON_MIN = 3.15;
const LON_MAX = 7.35;
const LAT_MIN = 50.68;
const LAT_MAX = 53.62;
const WIDTH = 420;
const HEIGHT = 480;

function projectNl(lon: number, lat: number): [number, number] {
  const x = ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * WIDTH;
  const y = HEIGHT - ((lat - LAT_MIN) / (LAT_MAX - LAT_MIN)) * HEIGHT;
  return [x, y];
}

function polyToPath(coords: readonly [number, number][]): string {
  return (
    coords
      .map(([lon, lat], i) => {
        const [x, y] = projectNl(lon, lat);
        return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ') + ' Z'
  );
}

export const NetherlandsRailMap: React.FC<NetherlandsRailMapProps> = ({
  route,
  revealed,
  colorblind = false,
  compact = false,
}) => {
  const outlinePath = useMemo(() => polyToPath(NL_OUTLINE_COORDS), []);
  const ijsselmeerPath = useMemo(() => polyToPath(NL_IJSSELMEER_COORDS), []);
  const waddenPaths = useMemo(() => NL_WADDEN_ISLANDS.map(polyToPath), []);

  const fromStation = STATION_MAP.get(route.fromId)!;
  const toStation = STATION_MAP.get(route.toId)!;

  const [fx, fy] = projectNl(fromStation.lon, fromStation.lat);
  const [tx, ty] = projectNl(toStation.lon, toStation.lat);

  // Curved great-arc line before reveal, exact multi-station polyline on reveal
  const directCurve = useMemo(() => {
    const mx = (fx + tx) / 2;
    const my = (fy + ty) / 2;
    const dx = tx - fx;
    const dy = ty - fy;
    const cx = mx - dy * 0.14;
    const cy = my + dx * 0.14;
    return `M${fx.toFixed(1)},${fy.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${tx.toFixed(1)},${ty.toFixed(1)}`;
  }, [fx, fy, tx, ty]);

  const revealedPolyline = useMemo(() => {
    return route.pathStationIds
      .map((id, idx) => {
        const st = STATION_MAP.get(id);
        if (!st) return '';
        const [x, y] = projectNl(st.lon, st.lat);
        return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [route.pathStationIds]);

  const accentStroke = colorblind ? '#0072B2' : '#003082';
  const transferColor = colorblind ? '#E69F00' : '#F5B700';

  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-[#DCE3EC] bg-[#EAF1F8] ${
        compact ? 'h-56 lg:h-full lg:min-h-[240px]' : 'h-[360px] sm:h-[430px]'
      }`}
    >
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="h-full w-full"
        role="img"
        aria-label={`Dutch railway map showing route from ${fromStation.name} to ${toStation.name}`}
      >
        {/* Subtle North Sea gridlines */}
        <g stroke="#D6E3F0" strokeWidth="0.8">
          {[80, 160, 240, 320, 400].map((y) => (
            <line key={`h-${y}`} x1="0" y1={y} x2={WIDTH} y2={y} />
          ))}
          {[84, 168, 252, 336].map((x) => (
            <line key={`v-${x}`} x1={x} y1="0" x2={x} y2={HEIGHT} />
          ))}
        </g>

        {/* Mainland & Wadden Islands */}
        <path d={outlinePath} fill="#FFFFFF" stroke="#B7C5D6" strokeWidth="1.5" />
        {waddenPaths.map((p, i) => (
          <path key={i} d={p} fill="#FFFFFF" stroke="#B7C5D6" strokeWidth="1.2" />
        ))}
        {/* IJsselmeer water */}
        <path d={ijsselmeerPath} fill="#DCE8F4" stroke="#B7C5D6" strokeWidth="1" />

        {/* Subtle NS national network background corridors */}
        <g stroke="#CBD5E1" strokeWidth="1.2" strokeLinecap="round" opacity="0.7">
          {NS_RAIL_EDGES.map((edge, idx) => {
            const a = STATION_MAP.get(edge.from);
            const b = STATION_MAP.get(edge.to);
            if (!a || !b) return null;
            const [x1, y1] = projectNl(a.lon, a.lat);
            const [x2, y2] = projectNl(b.lon, b.lat);
            return <line key={idx} x1={x1} y1={y1} x2={x2} y2={y2} />;
          })}
        </g>

        {/* Faint station dots */}
        {!compact &&
          DUTCH_STATIONS.map((st) => {
            const [x, y] = projectNl(st.lon, st.lat);
            return <circle key={st.id} cx={x} cy={y} r={st.majorHub ? 2.2 : 1.3} fill="#94A3B8" />;
          })}

        {/* Active route path */}
        {!revealed ? (
          <path
            d={directCurve}
            fill="none"
            stroke={accentStroke}
            strokeWidth="3.5"
            strokeDasharray="8 6"
            strokeLinecap="round"
          />
        ) : (
          <g>
            <path
              d={revealedPolyline}
              fill="none"
              stroke={transferColor}
              strokeWidth="6.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.45"
            />
            <path
              d={revealedPolyline}
              fill="none"
              stroke={accentStroke}
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Transfer hubs along the route */}
            {route.validTransferIds.map((tid) => {
              const st = STATION_MAP.get(tid);
              if (!st) return null;
              const [x, y] = projectNl(st.lon, st.lat);
              return (
                <g key={tid}>
                  <circle cx={x} cy={y} r="5.5" fill={transferColor} stroke="#0F1B2D" strokeWidth="1.8" />
                </g>
              );
            })}
          </g>
        )}

        {/* Origin Marker */}
        <g>
          <circle cx={fx} cy={fy} r="8" fill={accentStroke} stroke="#FFFFFF" strokeWidth="2.5" />
          <circle cx={fx} cy={fy} r="3" fill="#FFFFFF" />
        </g>

        {/* Destination Marker */}
        <g>
          <circle cx={tx} cy={ty} r="8" fill={transferColor} stroke="#0F1B2D" strokeWidth="2.2" />
          <circle cx={tx} cy={ty} r="3" fill="#0F1B2D" />
        </g>

        {/* Clean High-Contrast Station Labels */}
        {!compact && (
          <>
            <g
              transform={`translate(${Math.min(Math.max(fx - (fx < tx ? 14 : -14), 78), WIDTH - 78)}, ${
                fy > HEIGHT - 45 ? fy - 24 : fy + 28
              })`}
            >
              <rect x="-74" y="-12" width="148" height="22" rx="6" fill="#0F1B2D" opacity="0.94" />
              <text
                x="0"
                y="3"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="11"
                fontWeight="600"
              >
                {fromStation.name.length > 21
                  ? `${fromStation.name.slice(0, 19)}…`
                  : fromStation.name}
              </text>
            </g>
            <g
              transform={`translate(${Math.min(Math.max(tx + (tx >= fx ? 14 : -14), 78), WIDTH - 78)}, ${
                ty < 52 ? ty + 28 : ty - 22
              })`}
            >
              <rect x="-74" y="-12" width="148" height="22" rx="6" fill="#F5B700" stroke="#0F1B2D" strokeWidth="1" />
              <text
                x="0"
                y="3"
                textAnchor="middle"
                fill="#0F1B2D"
                fontSize="11"
                fontWeight="700"
              >
                {toStation.name.length > 21 ? `${toStation.name.slice(0, 19)}…` : toStation.name}
              </text>
            </g>
          </>
        )}
      </svg>

      {!compact && (
        <div className="pointer-events-none absolute bottom-3 left-3 rounded-md bg-white/90 px-2.5 py-1 text-[11px] font-medium text-[#334155] border border-[#D4DCE6]">
          NS Rail Vector · {fromStation.id} → {toStation.id}
        </div>
      )}
    </div>
  );
};
