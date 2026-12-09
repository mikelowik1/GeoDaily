import React from 'react';
import { FLAG_SPECS, FlagEmblem } from '../data/flags';

interface SvgFlagProps {
  iso2: string;
  className?: string;
  title?: string;
}

function starPath(cx: number, cy: number, rOuter: number, rInner: number, points = 5): string {
  const pts: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? rOuter : rInner;
    const angle = (Math.PI / points) * i - Math.PI / 2;
    pts.push(`${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`);
  }
  return `M${pts.join(' L')} Z`;
}

function renderUnionJack(scale = 1) {
  return (
    <g transform={scale === 1 ? undefined : `scale(${scale})`}>
      <rect width="300" height="200" fill="#012169" />
      <path d="M0,0 L300,200 M300,0 L0,200" stroke="#FFFFFF" strokeWidth="36" />
      <path d="M0,0 L300,200 M300,0 L0,200" stroke="#C8102E" strokeWidth="14" />
      <path d="M150,0 V200 M0,100 H300" stroke="#FFFFFF" strokeWidth="52" />
      <path d="M150,0 V200 M0,100 H300" stroke="#C8102E" strokeWidth="30" />
    </g>
  );
}

function renderEmblem(emblem?: FlagEmblem) {
  if (!emblem) return null;
  switch (emblem.kind) {
    case 'star': {
      const cx = emblem.cx ?? 150;
      const cy = emblem.cy ?? 100;
      const r = emblem.r ?? 28;
      return (
        <path
          d={starPath(cx, cy, r, r * 0.4)}
          fill={emblem.color}
          stroke={emblem.stroke}
          strokeWidth={emblem.stroke ? 7 : 0}
        />
      );
    }
    case 'stars':
      return (
        <>
          {emblem.points.map(([cx, cy, r], idx) => (
            <path key={idx} d={starPath(cx, cy, r, r * 0.4)} fill={emblem.color} />
          ))}
        </>
      );
    case 'circle': {
      const cx = emblem.cx ?? 150;
      const cy = emblem.cy ?? 100;
      const r = emblem.r ?? 28;
      return (
        <>
          <circle cx={cx} cy={cy} r={r} fill={emblem.color} />
          {emblem.inner && (
            <path d={starPath(cx, cy, r * 0.65, r * 0.28)} fill={emblem.inner} />
          )}
        </>
      );
    }
    case 'sun': {
      const cx = emblem.cx ?? 150;
      const cy = emblem.cy ?? 100;
      const r = emblem.r ?? 24;
      return (
        <g>
          <path d={starPath(cx, cy, r * 1.25, r * 0.72, 12)} fill={emblem.color} />
          <circle cx={cx} cy={cy} r={r * 0.68} fill={emblem.color} />
        </g>
      );
    }
    case 'crescent': {
      const cx = emblem.cx ?? 145;
      const cy = emblem.cy ?? 100;
      const r = emblem.r ?? 26;
      return (
        <g>
          <circle cx={cx} cy={cy} r={r} fill={emblem.color} />
          <circle cx={cx + r * 0.34} cy={cy} r={r * 0.82} fill={emblem.bg} />
          {emblem.star && (
            <path
              d={starPath(cx + r * 0.75, cy, r * 0.38, r * 0.16)}
              fill={emblem.color}
            />
          )}
        </g>
      );
    }
    case 'shield': {
      const cx = emblem.cx ?? 150;
      const cy = emblem.cy ?? 100;
      return (
        <g>
          <path
            d={`M${cx - 18},${cy - 22} H${cx + 18} V${cy + 4} Q${cx + 18},${cy + 22} ${cx},${cy + 28} Q${cx - 18},${cy + 22} ${cx - 18},${cy + 4} Z`}
            fill={emblem.color}
            stroke={emblem.accent}
            strokeWidth="3.5"
          />
          <circle cx={cx} cy={cy - 2} r="7" fill={emblem.accent} />
        </g>
      );
    }
    case 'crown': {
      const cx = emblem.cx ?? 150;
      const cy = emblem.cy ?? 100;
      return (
        <g fill={emblem.color}>
          <path
            d={`M${cx - 24},${cy + 12} L${cx - 20},${cy - 10} L${cx - 8},${cy + 2} L${cx},${cy - 14} L${cx + 8},${cy + 2} L${cx + 20},${cy - 10} L${cx + 24},${cy + 12} Z`}
          />
          <rect x={cx - 24} y={cy + 12} width="48" height="7" rx="2" />
        </g>
      );
    }
    case 'cross': {
      const cx = emblem.cx ?? 150;
      const cy = emblem.cy ?? 100;
      const s = emblem.size ?? 24;
      return (
        <g fill={emblem.color}>
          <rect x={cx - s * 0.22} y={cy - s * 0.6} width={s * 0.44} height={s * 1.2} />
          <rect x={cx - s * 0.6} y={cy - s * 0.22} width={s * 1.2} height={s * 0.44} />
        </g>
      );
    }
    case 'cedar':
      return (
        <path
          d="M150,58 L174,94 L162,94 L182,126 L158,126 L158,144 L142,144 L142,126 L118,126 L138,94 L126,94 Z"
          fill={emblem.color}
        />
      );
    case 'trident':
      return (
        <path
          d="M150,54 L158,72 L154,72 L154,118 L166,112 L170,74 L178,66 L176,120 L154,132 L154,148 L146,148 L146,132 L124,120 L122,66 L130,74 L134,112 L146,118 L146,72 L142,72 Z"
          fill={emblem.color}
        />
      );
    case 'diamonds':
      return (
        <g fill={emblem.color}>
          <polygon points="124,62 140,86 124,110 108,86" />
          <polygon points="176,62 192,86 176,110 160,86" />
          <polygon points="150,94 166,118 150,142 134,118" />
        </g>
      );
    case 'wheel':
      return (
        <g>
          <circle cx="150" cy="100" r="24" fill="none" stroke={emblem.color} strokeWidth="4" />
          <circle cx="150" cy="100" r="4.5" fill={emblem.color} />
          {Array.from({ length: 12 }).map((_, i) => {
            const a = (i * Math.PI) / 6;
            return (
              <line
                key={i}
                x1={150 + Math.cos(a) * 5}
                y1={100 + Math.sin(a) * 5}
                x2={150 + Math.cos(a) * 23}
                y2={100 + Math.sin(a) * 23}
                stroke={emblem.color}
                strokeWidth="2"
              />
            );
          })}
        </g>
      );
    case 'temple':
      return (
        <g fill={emblem.color}>
          <rect x="108" y="114" width="84" height="16" />
          <rect x="116" y="96" width="68" height="18" />
          <polygon points="150,64 162,96 138,96" />
          <polygon points="126,76 136,96 116,96" />
          <polygon points="174,76 184,96 164,96" />
        </g>
      );
    case 'checker':
      return (
        <g>
          <rect x="128" y="72" width="44" height="54" rx="4" fill="#FFFFFF" stroke="#171796" strokeWidth="3" />
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) =>
              (r + c) % 2 === 0 ? (
                <rect
                  key={`${r}-${c}`}
                  x={132 + c * 12}
                  y={78 + r * 14}
                  width="12"
                  height="14"
                  fill={emblem.color}
                />
              ) : null
            )
          )}
        </g>
      );
    case 'bird':
      return (
        <g>
          {emblem.bg && <circle cx="150" cy="100" r="28" fill={emblem.bg} />}
          <circle cx="150" cy="88" r="7" fill={emblem.color} />
          <ellipse cx="150" cy="106" rx="11" ry="12" fill={emblem.color} />
        </g>
      );
    case 'keys':
      return (
        <g stroke={emblem.color} strokeWidth="5" fill="none">
          <line x1="202" y1="74" x2="246" y2="126" />
          <line x1="246" y1="74" x2="202" y2="126" />
          <circle cx="204" cy="124" r="8" />
          <circle cx="244" cy="124" r="8" />
        </g>
      );
    case 'hat':
      return (
        <g fill={emblem.color}>
          <polygon points="150,72 178,124 122,124" />
          <circle cx="150" cy="72" r="6" fill="none" stroke={emblem.color} strokeWidth="3.5" />
        </g>
      );
    case 'spears':
      return (
        <g>
          <line x1="116" y1="62" x2="184" y2="138" stroke={emblem.accent} strokeWidth="5" />
          <line x1="184" y1="62" x2="116" y2="138" stroke={emblem.accent} strokeWidth="5" />
          <ellipse cx="150" cy="100" rx="22" ry="34" fill={emblem.color} stroke={emblem.accent} strokeWidth="4" />
          <ellipse cx="150" cy="100" rx="6" ry="20" fill={emblem.accent} />
        </g>
      );
    default:
      return null;
  }
}

export const SvgFlag: React.FC<SvgFlagProps> = ({ iso2, className = 'w-full h-full', title }) => {
  const spec = FLAG_SPECS[iso2];

  const renderInner = () => {
    if (!spec) {
      return (
        <>
          <rect width="300" height="200" fill="#E2E8F0" />
          <text x="150" y="112" textAnchor="middle" fill="#475569" fontSize="34" fontWeight="700">
            {iso2}
          </text>
        </>
      );
    }

    if (spec.type === 'hstripes') {
      const ratios = spec.ratios ?? spec.colors.map(() => 1);
      const total = ratios.reduce((a, b) => a + b, 0);
      let y = 0;
      return (
        <>
          {spec.colors.map((color, idx) => {
            const h = (ratios[idx] / total) * 200;
            const el = <rect key={idx} x={0} y={y} width={300} height={h + 0.6} fill={color} />;
            y += h;
            return el;
          })}
          {spec.canton && (
            <>
              <rect x="0" y="0" width={spec.canton.w} height={spec.canton.h} fill={spec.canton.color} />
              {renderEmblem(spec.canton.emblem)}
            </>
          )}
          {renderEmblem(spec.emblem)}
        </>
      );
    }

    if (spec.type === 'vstripes') {
      const ratios = spec.ratios ?? spec.colors.map(() => 1);
      const total = ratios.reduce((a, b) => a + b, 0);
      let x = 0;
      return (
        <>
          {spec.colors.map((color, idx) => {
            const w = (ratios[idx] / total) * 300;
            const el = <rect key={idx} x={x} y={0} width={w + 0.6} height={200} fill={color} />;
            x += w;
            return el;
          })}
          {renderEmblem(spec.emblem)}
        </>
      );
    }

    if (spec.type === 'hoistband') {
      const bandW = spec.bandW ?? 90;
      const ratios = spec.ratios ?? spec.stripes.map(() => 1);
      const total = ratios.reduce((a, b) => a + b, 0);
      let y = 0;
      return (
        <>
          {spec.stripes.map((color, idx) => {
            const h = (ratios[idx] / total) * 200;
            const el = <rect key={idx} x={bandW} y={y} width={300 - bandW} height={h + 0.6} fill={color} />;
            y += h;
            return el;
          })}
          <rect x="0" y="0" width={bandW} height="200" fill={spec.band} />
          {renderEmblem(spec.emblem)}
        </>
      );
    }

    if (spec.type === 'nordic') {
      return (
        <>
          <rect width="300" height="200" fill={spec.bg} />
          <rect x="82" y="0" width="38" height="200" fill={spec.cross} />
          <rect x="0" y="81" width="300" height="38" fill={spec.cross} />
          {spec.inner && (
            <>
              <rect x="91" y="0" width="20" height="200" fill={spec.inner} />
              <rect x="0" y="90" width="300" height="20" fill={spec.inner} />
            </>
          )}
        </>
      );
    }

    if (spec.type === 'circle') {
      return (
        <>
          <rect width="300" height="200" fill={spec.bg} />
          <circle cx={spec.cx ?? 150} cy={100} r={spec.r ?? 56} fill={spec.circle} />
          {renderEmblem(spec.emblem)}
        </>
      );
    }

    if (spec.type === 'diamond') {
      return (
        <>
          <rect width="300" height="200" fill={spec.bg} />
          <polygon points="150,20 272,100 150,180 28,100" fill={spec.diamond} />
          {spec.circle && <circle cx="150" cy="100" r="44" fill={spec.circle} />}
          {spec.band && (
            <path d="M108,94 Q150,82 192,108" stroke={spec.band} strokeWidth="7" fill="none" />
          )}
        </>
      );
    }

    if (spec.type === 'triangle') {
      const ratios = spec.ratios ?? spec.bg.map(() => 1);
      const total = ratios.reduce((a, b) => a + b, 0);
      let y = 0;
      return (
        <>
          {spec.bg.map((c, i) => {
            const h = (ratios[i] / total) * 200;
            const el = <rect key={i} x="0" y={y} width="300" height={h + 0.6} fill={c} />;
            y += h;
            return el;
          })}
          <polygon points="0,0 148,100 0,200" fill={spec.triangle} />
          {spec.innerTriangle && (
            <polygon points="0,8 102,100 0,192" fill={spec.innerTriangle} />
          )}
          {spec.star && (
            <path
              d={starPath(spec.innerTriangle ? 38 : 48, 100, 22, 9)}
              fill={spec.star}
            />
          )}
          {renderEmblem(spec.emblem)}
        </>
      );
    }

    if (spec.type === 'diagonal') {
      return (
        <>
          <polygon points="0,0 300,0 0,200" fill={spec.topLeft} />
          <polygon points="300,0 300,200 0,200" fill={spec.bottomRight} />
          {spec.border && (
            <path d="M0,200 L300,0" stroke={spec.border} strokeWidth="58" />
          )}
          <path d="M0,200 L300,0" stroke={spec.band} strokeWidth="38" />
          {renderEmblem(spec.emblem)}
        </>
      );
    }

    if (spec.type === 'cross') {
      if (spec.quarters) {
        return (
          <>
            <rect x="0" y="0" width="150" height="100" fill={spec.quarters[0]} />
            <rect x="150" y="0" width="150" height="100" fill={spec.quarters[1]} />
            <rect x="0" y="100" width="150" height="100" fill={spec.quarters[2]} />
            <rect x="150" y="100" width="150" height="100" fill={spec.quarters[3]} />
            <rect x="132" y="0" width="36" height="200" fill={spec.cross} />
            <rect x="0" y="82" width="300" height="36" fill={spec.cross} />
            {renderEmblem(spec.emblem)}
          </>
        );
      }
      if (spec.full) {
        return (
          <>
            <rect width="300" height="200" fill={spec.bg} />
            <rect x="130" y="0" width="40" height="200" fill={spec.cross} />
            <rect x="0" y="80" width="300" height="40" fill={spec.cross} />
            {[
              [65, 40],
              [235, 40],
              [65, 160],
              [235, 160],
            ].map(([cx, cy], i) => (
              <g key={i}>
                <rect x={cx - 4} y={cy - 14} width="8" height="28" fill={spec.cross} />
                <rect x={cx - 14} y={cy - 4} width="28" height="8" fill={spec.cross} />
              </g>
            ))}
          </>
        );
      }
      return (
        <>
          <rect width="300" height="200" fill={spec.bg} />
          <rect x="130" y="42" width="40" height="116" fill={spec.cross} />
          <rect x="92" y="80" width="116" height="40" fill={spec.cross} />
        </>
      );
    }

    if (spec.type === 'solid') {
      return (
        <>
          <rect width="300" height="200" fill={spec.bg} />
          {spec.border && (
            <rect x="8" y="8" width="284" height="184" fill="none" stroke={spec.border} strokeWidth="10" />
          )}
          {renderEmblem(spec.emblem)}
        </>
      );
    }

    if (spec.type === 'unionjack') {
      return (
        <>
          <rect width="300" height="200" fill={spec.bg} />
          {renderUnionJack(0.5)}
          {spec.stars.map(([cx, cy, r, fill], idx) => (
            <path
              key={idx}
              d={starPath(cx, cy, r, r * 0.42)}
              fill={fill ?? '#FFFFFF'}
              stroke={fill === '#CC142B' ? '#FFFFFF' : 'none'}
              strokeWidth={fill === '#CC142B' ? 2 : 0}
            />
          ))}
          {spec.badge && (
            <g>
              <path
                d="M206,68 H254 V110 Q254,134 230,144 Q206,134 206,110 Z"
                fill="#FFFFFF"
                stroke="#1E293B"
                strokeWidth="2"
              />
              <rect x="206" y="68" width="48" height="16" fill={spec.badge} />
              <rect x="226" y="84" width="8" height="58" fill={spec.badge} />
              <rect x="206" y="104" width="48" height="8" fill={spec.badge} />
            </g>
          )}
        </>
      );
    }

    if (spec.type === 'canton') {
      const count = spec.stripeCount ?? (spec.stripes ? spec.stripes.length : 0);
      const sh = count > 0 ? 200 / count : 0;

      const renderStripes = () =>
        spec.stripes && count > 0
          ? Array.from({ length: count }).map((_, i) => (
              <rect
                key={i}
                x="0"
                y={i * sh}
                width="300"
                height={sh + 0.6}
                fill={spec.stripes![i % spec.stripes!.length]}
              />
            ))
          : <rect width="300" height="200" fill={spec.bg} />;

      if (spec.stars === 'us') {
        return (
          <>
            {renderStripes()}
            <rect x="0" y="0" width="126" height={sh * 7} fill={spec.canton} />
            {Array.from({ length: 5 }).map((_, row) =>
              Array.from({ length: 6 }).map((__, col) => (
                <circle key={`${row}-${col}`} cx={12 + col * 20} cy={11 + row * 21} r="3.2" fill="#FFFFFF" />
              ))
            )}
          </>
        );
      }

      if (spec.stars === 'gr') {
        return (
          <>
            {renderStripes()}
            <rect x="0" y="0" width={sh * 5} height={sh * 5} fill={spec.canton} />
            <rect x={sh * 2} y="0" width={sh} height={sh * 5} fill="#FFFFFF" />
            <rect x="0" y={sh * 2} width={sh * 5} height={sh} fill="#FFFFFF" />
          </>
        );
      }

      if (spec.stars === 'lr') {
        return (
          <>
            {renderStripes()}
            <rect x="0" y="0" width={sh * 5} height={sh * 5} fill={spec.canton} />
            <path d={starPath((sh * 5) / 2, (sh * 5) / 2, 24, 9.5)} fill="#FFFFFF" />
          </>
        );
      }

      if (spec.stars === 'my') {
        return (
          <>
            {renderStripes()}
            <rect x="0" y="0" width="150" height={sh * 8} fill={spec.canton} />
            <circle cx="62" cy={sh * 4} r="30" fill="#FFCC00" />
            <circle cx="72" cy={sh * 4} r="25" fill={spec.canton} />
            <path d={starPath(102, sh * 4, 20, 9, 14)} fill="#FFCC00" />
          </>
        );
      }

      if (spec.stars === 'tg') {
        return (
          <>
            {renderStripes()}
            <rect x="0" y="0" width={sh * 3} height={sh * 3} fill={spec.canton} />
            <path d={starPath((sh * 3) / 2, (sh * 3) / 2, 26, 10)} fill="#FFFFFF" />
          </>
        );
      }

      if (spec.stars === 'uy') {
        return (
          <>
            {renderStripes()}
            <rect x="0" y="0" width={sh * 5} height={sh * 5} fill="#FFFFFF" />
            <path d={starPath((sh * 5) / 2, (sh * 5) / 2, 30, 16, 12)} fill="#FCD116" />
            <circle cx={(sh * 5) / 2} cy={(sh * 5) / 2} r="15" fill="#FCD116" />
          </>
        );
      }

      if (spec.stars === 'tw') {
        return (
          <>
            <rect width="300" height="200" fill={spec.bg} />
            <rect x="0" y="0" width="150" height="100" fill={spec.canton} />
            <path d={starPath(75, 50, 32, 16, 12)} fill="#FFFFFF" />
            <circle cx="75" cy="50" r="15" fill="#FFFFFF" />
          </>
        );
      }

      if (spec.stars === 'ws') {
        return (
          <>
            <rect width="300" height="200" fill={spec.bg} />
            <rect x="0" y="0" width="150" height="100" fill={spec.canton} />
            {[[75, 22, 9], [75, 78, 10], [44, 48, 9], [104, 44, 9], [90, 62, 6]].map(([cx, cy, r], i) => (
              <path key={i} d={starPath(cx, cy, r, r * 0.4)} fill="#FFFFFF" />
            ))}
          </>
        );
      }

      if (spec.stars === 'to') {
        return (
          <>
            <rect width="300" height="200" fill={spec.bg} />
            <rect x="0" y="0" width="130" height="100" fill="#FFFFFF" />
            <rect x="54" y="18" width="22" height="64" fill="#C10000" />
            <rect x="33" y="39" width="64" height="22" fill="#C10000" />
          </>
        );
      }

      return (
        <>
          <rect x="0" y="0" width="300" height="100" fill="#FFFFFF" />
          <rect x="0" y="100" width="300" height="100" fill="#D52B1E" />
          <rect x="0" y="0" width="100" height="100" fill={spec.canton} />
          <path d={starPath(50, 50, 24, 9.5)} fill="#FFFFFF" />
        </>
      );
    }

    // Custom iconic national flags
    switch (spec.id) {
      case 'GB':
        return renderUnionJack(1);
      case 'TR':
        return (
          <>
            <rect width="300" height="200" fill="#E30A17" />
            <circle cx="118" cy="100" r="46" fill="#FFFFFF" />
            <circle cx="130" cy="100" r="37" fill="#E30A17" />
            <path d={starPath(180, 100, 22, 8.5)} fill="#FFFFFF" />
          </>
        );
      case 'CN':
        return (
          <>
            <rect width="300" height="200" fill="#DE2910" />
            <path d={starPath(56, 56, 26, 10)} fill="#FFDE00" />
            <path d={starPath(102, 26, 9, 3.6)} fill="#FFDE00" />
            <path d={starPath(118, 46, 9, 3.6)} fill="#FFDE00" />
            <path d={starPath(118, 72, 9, 3.6)} fill="#FFDE00" />
            <path d={starPath(102, 92, 9, 3.6)} fill="#FFDE00" />
          </>
        );
      case 'KR':
        return (
          <>
            <rect width="300" height="200" fill="#FFFFFF" />
            <circle cx="150" cy="100" r="46" fill="#CD2E3A" />
            <path d="M104,100 A46,46 0 0,0 196,100 A23,23 0 0,1 150,100 A23,23 0 0,0 104,100 Z" fill="#0047A0" />
            <g stroke="#000000" strokeWidth="7">
              <line x1="56" y1="42" x2="86" y2="24" />
              <line x1="62" y1="54" x2="92" y2="36" />
              <line x1="214" y1="24" x2="244" y2="42" />
              <line x1="208" y1="36" x2="238" y2="54" />
              <line x1="56" y1="158" x2="86" y2="176" />
              <line x1="62" y1="146" x2="92" y2="164" />
              <line x1="214" y1="176" x2="244" y2="158" />
              <line x1="208" y1="164" x2="238" y2="146" />
            </g>
          </>
        );
      case 'SA':
        return (
          <>
            <rect width="300" height="200" fill="#006C35" />
            <rect x="76" y="74" width="148" height="16" rx="4" fill="#FFFFFF" />
            <rect x="92" y="124" width="116" height="8" rx="3" fill="#FFFFFF" />
          </>
        );
      case 'IL':
        return (
          <>
            <rect width="300" height="200" fill="#FFFFFF" />
            <rect x="0" y="18" width="300" height="24" fill="#0038B8" />
            <rect x="0" y="158" width="300" height="24" fill="#0038B8" />
            <polygon points="150,62 184,122 116,122" fill="none" stroke="#0038B8" strokeWidth="6" />
            <polygon points="150,138 184,78 116,78" fill="none" stroke="#0038B8" strokeWidth="6" />
          </>
        );
      case 'PK':
        return (
          <>
            <rect width="300" height="200" fill="#01411C" />
            <rect x="0" y="0" width="75" height="200" fill="#FFFFFF" />
            <circle cx="192" cy="100" r="46" fill="#FFFFFF" />
            <circle cx="204" cy="92" r="38" fill="#01411C" />
            <path d={starPath(214, 78, 16, 6.5)} fill="#FFFFFF" />
          </>
        );
      case 'ZA':
        return (
          <>
            <rect x="0" y="0" width="300" height="100" fill="#E03C31" />
            <rect x="0" y="100" width="300" height="100" fill="#001489" />
            <path d="M0,0 L120,100 L0,200 M120,100 H300" stroke="#FFFFFF" strokeWidth="52" fill="none" />
            <path d="M0,0 L120,100 L0,200 M120,100 H300" stroke="#007749" strokeWidth="32" fill="none" />
            <polygon points="0,24 90,100 0,176" fill="#FFB81C" />
            <polygon points="0,42 68,100 0,158" fill="#000000" />
          </>
        );
      case 'CA':
        return (
          <>
            <rect x="0" y="0" width="75" height="200" fill="#D80621" />
            <rect x="75" y="0" width="150" height="200" fill="#FFFFFF" />
            <rect x="225" y="0" width="75" height="200" fill="#D80621" />
            <polygon
              points="150,42 162,74 188,68 176,96 196,108 164,122 170,136 154,132 154,158 146,158 146,132 130,136 136,122 104,108 124,96 112,68 138,74"
              fill="#D80621"
            />
          </>
        );
      case 'JM':
        return (
          <>
            <rect width="300" height="200" fill="#009B3A" />
            <polygon points="0,0 130,100 0,200" fill="#000000" />
            <polygon points="300,0 170,100 300,200" fill="#000000" />
            <path d="M0,0 L300,200 M300,0 L0,200" stroke="#FED100" strokeWidth="28" />
          </>
        );
      case 'AL':
        return (
          <>
            <rect width="300" height="200" fill="#E41E20" />
            <path
              d="M150,44 L132,62 L140,76 L112,64 L104,92 L124,104 L110,122 L134,126 L132,154 L150,142 L168,154 L166,126 L190,122 L176,104 L196,92 L188,64 L160,76 L168,62 Z"
              fill="#000000"
            />
          </>
        );
      case 'BA':
        return (
          <>
            <rect width="300" height="200" fill="#002395" />
            <polygon points="78,0 242,0 242,200" fill="#FECB00" />
            {Array.from({ length: 7 }).map((_, i) => (
              <path key={i} d={starPath(62 + i * 24, 14 + i * 28, 10, 4)} fill="#FFFFFF" />
            ))}
          </>
        );
      case 'XK':
        return (
          <>
            <rect width="300" height="200" fill="#244AA5" />
            <polygon points="150,66 178,94 172,134 150,152 124,126 128,88" fill="#D0A650" />
            {[[104, 48], [122, 38], [141, 34], [159, 34], [178, 38], [196, 48]].map(([cx, cy], i) => (
              <path key={i} d={starPath(cx, cy, 8, 3.3)} fill="#FFFFFF" />
            ))}
          </>
        );
      case 'MK':
        return (
          <>
            <rect width="300" height="200" fill="#D20000" />
            <g fill="#FFE600">
              <polygon points="150,100 0,0 38,0" />
              <polygon points="150,100 262,0 300,0" />
              <polygon points="150,100 300,200 262,200" />
              <polygon points="150,100 38,200 0,200" />
              <polygon points="150,100 136,0 164,0" />
              <polygon points="150,100 136,200 164,200" />
              <polygon points="150,100 0,86 0,114" />
              <polygon points="150,100 300,86 300,114" />
            </g>
            <circle cx="150" cy="100" r="34" fill="#D20000" />
            <circle cx="150" cy="100" r="26" fill="#FFE600" />
          </>
        );
      case 'CY':
        return (
          <>
            <rect width="300" height="200" fill="#FFFFFF" />
            <path d="M104,116 Q130,80 176,84 L204,70 L186,104 Q158,128 112,126 Z" fill="#D57800" />
            <path d="M112,146 Q150,164 188,146" fill="none" stroke="#4E5B31" strokeWidth="7" strokeLinecap="round" />
          </>
        );
      case 'BY':
        return (
          <>
            <rect x="0" y="0" width="300" height="134" fill="#CE1720" />
            <rect x="0" y="134" width="300" height="66" fill="#007C30" />
            <rect x="0" y="0" width="38" height="200" fill="#FFFFFF" />
            {[16, 50, 84, 118, 152, 184].map((cy, i) => (
              <polygon key={i} points={`19,${cy - 12} 31,${cy} 19,${cy + 12} 7,${cy}`} fill="#CE1720" />
            ))}
          </>
        );
      case 'KW':
        return (
          <>
            <rect x="0" y="0" width="300" height="67" fill="#007A3D" />
            <rect x="0" y="67" width="300" height="66" fill="#FFFFFF" />
            <rect x="0" y="133" width="300" height="67" fill="#CE1126" />
            <polygon points="0,0 76,67 76,133 0,200" fill="#000000" />
          </>
        );
      case 'BH':
      case 'QA': {
        const isQa = spec.id === 'QA';
        const fg = isQa ? '#8A1538' : '#CE1126';
        const teeth = isQa ? 9 : 5;
        const step = 200 / teeth;
        const pts = ['0,0', '84,0'];
        for (let i = 0; i < teeth; i++) {
          pts.push(`116,${(i * step + step / 2).toFixed(1)}`);
          pts.push(`84,${((i + 1) * step).toFixed(1)}`);
        }
        pts.push('0,200');
        return (
          <>
            <rect width="300" height="200" fill={fg} />
            <polygon points={pts.join(' ')} fill="#FFFFFF" />
          </>
        );
      }
      case 'OM':
        return (
          <>
            <rect x="75" y="0" width="225" height="67" fill="#FFFFFF" />
            <rect x="75" y="67" width="225" height="66" fill="#DB161B" />
            <rect x="75" y="133" width="225" height="67" fill="#008000" />
            <rect x="0" y="0" width="75" height="200" fill="#DB161B" />
            <circle cx="38" cy="38" r="14" fill="none" stroke="#FFFFFF" strokeWidth="4" />
          </>
        );
      case 'TM':
        return (
          <>
            <rect width="300" height="200" fill="#00843D" />
            <rect x="44" y="0" width="40" height="200" fill="#D22630" />
            {[24, 62, 100, 138, 176].map((cy, i) => (
              <polygon key={i} points={`64,${cy - 10} 76,${cy} 64,${cy + 10} 52,${cy}`} fill="#F5B700" />
            ))}
            <circle cx="152" cy="54" r="24" fill="#FFFFFF" />
            <circle cx="144" cy="48" r="20" fill="#00843D" />
            {[[104, 42], [116, 30], [122, 48], [108, 60], [126, 66]].map(([cx, cy], i) => (
              <path key={i} d={starPath(cx, cy, 6.5, 2.8)} fill="#FFFFFF" />
            ))}
          </>
        );
      case 'NP':
        return (
          <>
            <rect width="300" height="200" fill="#F8FAFC" />
            <polygon points="48,14 218,108 118,108 232,188 48,188" fill="#DC143C" stroke="#003893" strokeWidth="10" strokeLinejoin="miter" />
            <circle cx="96" cy="74" r="15" fill="#FFFFFF" />
            <circle cx="96" cy="68" r="13" fill="#DC143C" />
            <path d={starPath(96, 146, 20, 11, 12)} fill="#FFFFFF" />
          </>
        );
      case 'LK':
        return (
          <>
            <rect width="300" height="200" fill="#FFBE29" />
            <rect x="14" y="14" width="38" height="172" fill="#00534E" />
            <rect x="52" y="14" width="38" height="172" fill="#EB7400" />
            <rect x="104" y="14" width="182" height="172" fill="#8D153A" />
            <path d="M150,128 L164,86 L218,86 L230,118 L212,134 L164,134 Z" fill="#FFBE29" />
          </>
        );
      case 'MV':
        return (
          <>
            <rect width="300" height="200" fill="#D21034" />
            <rect x="44" y="34" width="212" height="132" fill="#007E3A" />
            <circle cx="158" cy="100" r="34" fill="#FFFFFF" />
            <circle cx="170" cy="100" r="30" fill="#007E3A" />
          </>
        );
      case 'BN':
        return (
          <>
            <rect width="300" height="200" fill="#F7E017" />
            <path d="M0,48 L300,152" stroke="#FFFFFF" strokeWidth="38" />
            <path d="M0,78 L300,182" stroke="#000000" strokeWidth="32" />
            <circle cx="150" cy="102" r="24" fill="none" stroke="#CF1126" strokeWidth="8" />
          </>
        );
      case 'BI':
        return (
          <>
            <rect width="300" height="200" fill="#1EB53A" />
            <polygon points="0,0 150,100 300,0" fill="#CE1126" />
            <polygon points="0,200 150,100 300,200" fill="#CE1126" />
            <path d="M0,0 L300,200 M300,0 L0,200" stroke="#FFFFFF" strokeWidth="26" />
            <circle cx="150" cy="100" r="42" fill="#FFFFFF" />
            {[[150, 78], [132, 112], [168, 112]].map(([cx, cy], i) => (
              <path key={i} d={starPath(cx, cy, 11, 5, 6)} fill="#CE1126" />
            ))}
          </>
        );
      case 'CF':
        return (
          <>
            <rect x="0" y="0" width="300" height="50" fill="#003082" />
            <rect x="0" y="50" width="300" height="50" fill="#FFFFFF" />
            <rect x="0" y="100" width="300" height="50" fill="#289728" />
            <rect x="0" y="150" width="300" height="50" fill="#FFCE00" />
            <rect x="128" y="0" width="44" height="200" fill="#D21034" />
            <path d={starPath(48, 25, 16, 6.5)} fill="#FFCE00" />
          </>
        );
      case 'ZM':
        return (
          <>
            <rect width="300" height="200" fill="#198A00" />
            <rect x="195" y="88" width="35" height="112" fill="#DE2010" />
            <rect x="230" y="88" width="35" height="112" fill="#000000" />
            <rect x="265" y="88" width="35" height="112" fill="#EF7D00" />
            <path d="M210,58 Q248,36 286,58 L248,70 Z" fill="#EF7D00" />
          </>
        );
      case 'CV':
        return (
          <>
            <rect width="300" height="200" fill="#003893" />
            <rect x="0" y="112" width="300" height="36" fill="#FFFFFF" />
            <rect x="0" y="124" width="300" height="12" fill="#CF2027" />
            {Array.from({ length: 10 }).map((_, i) => {
              const a = (i * Math.PI * 2) / 10;
              return (
                <path
                  key={i}
                  d={starPath(112 + Math.cos(a) * 42, 130 + Math.sin(a) * 42, 7.5, 3)}
                  fill="#F7D116"
                />
              );
            })}
          </>
        );
      case 'SC':
        return (
          <>
            <polygon points="0,200 0,0 100,0" fill="#003F87" />
            <polygon points="0,200 100,0 200,0" fill="#FCD856" />
            <polygon points="0,200 200,0 300,0 300,67" fill="#D62828" />
            <polygon points="0,200 300,67 300,134" fill="#FFFFFF" />
            <polygon points="0,200 300,134 300,200" fill="#007A3D" />
          </>
        );
      case 'PA':
        return (
          <>
            <rect x="0" y="0" width="150" height="100" fill="#FFFFFF" />
            <rect x="150" y="0" width="150" height="100" fill="#D21034" />
            <rect x="0" y="100" width="150" height="100" fill="#005293" />
            <rect x="150" y="100" width="150" height="100" fill="#FFFFFF" />
            <path d={starPath(75, 50, 22, 9)} fill="#005293" />
            <path d={starPath(225, 150, 22, 9)} fill="#D21034" />
          </>
        );
      case 'AG':
        return (
          <>
            <rect width="300" height="200" fill="#CE1126" />
            <polygon points="0,0 300,0 150,200" fill="#000000" />
            <path d={starPath(150, 82, 42, 22, 12)} fill="#FCD116" />
            <polygon points="58,78 242,78 150,200" fill="#0072C6" />
            <polygon points="94,126 206,126 150,200" fill="#FFFFFF" />
          </>
        );
      case 'DM':
        return (
          <>
            <rect width="300" height="200" fill="#006B3F" />
            <rect x="132" y="0" width="36" height="200" fill="#FCD116" />
            <rect x="0" y="82" width="300" height="36" fill="#FCD116" />
            <rect x="140" y="0" width="20" height="200" fill="#000000" />
            <rect x="0" y="90" width="300" height="20" fill="#000000" />
            <rect x="146" y="0" width="8" height="200" fill="#FFFFFF" />
            <rect x="0" y="96" width="300" height="8" fill="#FFFFFF" />
            <circle cx="150" cy="100" r="36" fill="#D41C30" />
            <circle cx="150" cy="100" r="16" fill="#6D28D9" />
          </>
        );
      case 'LC':
        return (
          <>
            <rect width="300" height="200" fill="#66CCFF" />
            <polygon points="150,22 222,178 78,178" fill="#FFFFFF" />
            <polygon points="150,46 210,178 90,178" fill="#000000" />
            <polygon points="150,104 222,178 78,178" fill="#FCD116" />
          </>
        );
      case 'GD':
        return (
          <>
            <rect width="300" height="200" fill="#CE1126" />
            <polygon points="24,24 276,24 150,100" fill="#FCD116" />
            <polygon points="24,176 276,176 150,100" fill="#FCD116" />
            <polygon points="24,24 24,176 150,100" fill="#007A5E" />
            <polygon points="276,24 276,176 150,100" fill="#007A5E" />
            <circle cx="150" cy="100" r="24" fill="#CE1126" />
            <path d={starPath(150, 100, 16, 6.5)} fill="#FCD116" />
            {[[75, 12], [150, 12], [225, 12], [75, 188], [150, 188], [225, 188]].map(([cx, cy], i) => (
              <path key={i} d={starPath(cx, cy, 8, 3.5)} fill="#FCD116" />
            ))}
          </>
        );
      case 'PG':
        return (
          <>
            <polygon points="0,0 300,0 300,200" fill="#CE1126" />
            <polygon points="0,0 300,200 0,200" fill="#000000" />
            {[[68, 96, 10], [68, 164, 11], [44, 128, 9], [92, 122, 9], [82, 142, 6]].map(([cx, cy, r], i) => (
              <path key={i} d={starPath(cx, cy, r, r * 0.4)} fill="#FFFFFF" />
            ))}
            <path d="M180,68 Q216,32 252,66 Q226,76 208,98 Q192,76 180,68 Z" fill="#FCD116" />
          </>
        );
      case 'VU':
        return (
          <>
            <rect x="0" y="0" width="300" height="100" fill="#D21034" />
            <rect x="0" y="100" width="300" height="100" fill="#009543" />
            <path d="M0,0 L122,100 L0,200 M122,100 H300" stroke="#000000" strokeWidth="42" fill="none" />
            <path d="M0,0 L122,100 L0,200 M122,100 H300" stroke="#FDCE12" strokeWidth="14" fill="none" />
            <polygon points="0,24 94,100 0,176" fill="#000000" />
            <circle cx="38" cy="100" r="16" fill="none" stroke="#FDCE12" strokeWidth="5" />
          </>
        );
      case 'KI':
        return (
          <>
            <rect x="0" y="0" width="300" height="108" fill="#CE1126" />
            <path d={starPath(150, 106, 46, 26, 14)} fill="#FCD116" />
            <path d="M112,48 Q150,30 188,48 Q150,44 112,48 Z" fill="#FCD116" />
            <rect x="0" y="108" width="300" height="92" fill="#003F87" />
            {[122, 152, 182].map((y, i) => (
              <path
                key={i}
                d={`M0,${y} Q37.5,${y - 10} 75,${y} T150,${y} T225,${y} T300,${y}`}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="12"
              />
            ))}
          </>
        );
      case 'MH':
        return (
          <>
            <rect width="300" height="200" fill="#003893" />
            <polygon points="0,192 300,24 300,72" fill="#DD7500" />
            <polygon points="0,196 300,72 300,118" fill="#FFFFFF" />
            <path d={starPath(62, 62, 34, 13, 12)} fill="#FFFFFF" />
          </>
        );
      default:
        return <rect width="300" height="200" fill="#CBD5E1" />;
    }
  };

  return (
    <svg
      viewBox="0 0 300 200"
      className={className}
      role="img"
      aria-label={title ?? `Flag of ${iso2}`}
      preserveAspectRatio="xMidYMid slice"
    >
      {renderInner()}
    </svg>
  );
};
