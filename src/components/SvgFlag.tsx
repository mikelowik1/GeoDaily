import React from 'react';
import { FLAG_SPECS } from '../data/flags';

interface SvgFlagProps {
  iso2: string;
  className?: string;
  title?: string;
}

function starPath(cx: number, cy: number, rOuter: number, rInner: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? rOuter : rInner;
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    pts.push(`${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`);
  }
  return `M${pts.join(' L')} Z`;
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
      return spec.colors.map((color, idx) => {
        const h = (ratios[idx] / total) * 200;
        const el = <rect key={idx} x={0} y={y} width={300} height={h + 0.5} fill={color} />;
        y += h;
        return el;
      });
    }

    if (spec.type === 'vstripes') {
      const ratios = spec.ratios ?? spec.colors.map(() => 1);
      const total = ratios.reduce((a, b) => a + b, 0);
      let x = 0;
      return spec.colors.map((color, idx) => {
        const w = (ratios[idx] / total) * 300;
        const el = <rect key={idx} x={x} y={0} width={w + 0.5} height={200} fill={color} />;
        x += w;
        return el;
      });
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
            <path
              d="M108,94 Q150,82 192,108"
              stroke={spec.band}
              strokeWidth="7"
              fill="none"
            />
          )}
        </>
      );
    }

    if (spec.type === 'triangle') {
      const h = 200 / spec.bg.length;
      return (
        <>
          {spec.bg.map((c, i) => (
            <rect key={i} x="0" y={i * h} width="300" height={h + 0.5} fill={c} />
          ))}
          <polygon points="0,0 140,100 0,200" fill={spec.triangle} />
          {spec.star && <path d={starPath(46, 100, 22, 9)} fill={spec.star} />}
        </>
      );
    }

    if (spec.type === 'cross') {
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

    if (spec.type === 'canton') {
      if (spec.stars === 'us') {
        const stripeH = 200 / 13;
        return (
          <>
            {Array.from({ length: 13 }).map((_, i) => (
              <rect
                key={i}
                x="0"
                y={i * stripeH}
                width="300"
                height={stripeH + 0.5}
                fill={i % 2 === 0 ? '#B22234' : '#FFFFFF'}
              />
            ))}
            <rect x="0" y="0" width="126" height={stripeH * 7} fill="#3C3B6E" />
            {Array.from({ length: 5 }).map((_, row) =>
              Array.from({ length: 6 }).map((__, col) => (
                <circle
                  key={`${row}-${col}`}
                  cx={12 + col * 20}
                  cy={11 + row * 21}
                  r="3.2"
                  fill="#FFFFFF"
                />
              ))
            )}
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
        return (
          <>
            <rect width="300" height="200" fill="#012169" />
            <path d="M0,0 L300,200 M300,0 L0,200" stroke="#FFFFFF" strokeWidth="36" />
            <path d="M0,0 L300,200 M300,0 L0,200" stroke="#C8102E" strokeWidth="14" />
            <path d="M150,0 V200 M0,100 H300" stroke="#FFFFFF" strokeWidth="52" />
            <path d="M150,0 V200 M0,100 H300" stroke="#C8102E" strokeWidth="30" />
          </>
        );
      case 'GR': {
        const sh = 200 / 9;
        return (
          <>
            {Array.from({ length: 9 }).map((_, i) => (
              <rect
                key={i}
                x="0"
                y={i * sh}
                width="300"
                height={sh + 0.5}
                fill={i % 2 === 0 ? '#0D5EAF' : '#FFFFFF'}
              />
            ))}
            <rect x="0" y="0" width={sh * 5} height={sh * 5} fill="#0D5EAF" />
            <rect x={sh * 2} y="0" width={sh} height={sh * 5} fill="#FFFFFF" />
            <rect x="0" y={sh * 2} width={sh * 5} height={sh} fill="#FFFFFF" />
          </>
        );
      }
      case 'TR':
        return (
          <>
            <rect width="300" height="200" fill="#E30A17" />
            <circle cx="118" cy="100" r="46" fill="#FFFFFF" />
            <circle cx="130" cy="100" r="37" fill="#E30A17" />
            <path d={starPath(180, 100, 22, 8.5)} fill="#FFFFFF" />
          </>
        );
      case 'VN':
        return (
          <>
            <rect width="300" height="200" fill="#DA251D" />
            <path d={starPath(150, 100, 52, 20)} fill="#FFFF00" />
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
      case 'IN':
        return (
          <>
            <rect x="0" y="0" width="300" height="67" fill="#FF9933" />
            <rect x="0" y="67" width="300" height="66" fill="#FFFFFF" />
            <rect x="0" y="133" width="300" height="67" fill="#138808" />
            <circle cx="150" cy="100" r="24" fill="none" stroke="#000080" strokeWidth="4" />
            <circle cx="150" cy="100" r="4" fill="#000080" />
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
      case 'AE':
        return (
          <>
            <rect x="75" y="0" width="225" height="67" fill="#00732F" />
            <rect x="75" y="67" width="225" height="66" fill="#FFFFFF" />
            <rect x="75" y="133" width="225" height="67" fill="#000000" />
            <rect x="0" y="0" width="75" height="200" fill="#FF0000" />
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
      case 'MA':
        return (
          <>
            <rect width="300" height="200" fill="#C1272D" />
            <path d={starPath(150, 100, 42, 16)} fill="none" stroke="#006233" strokeWidth="7" />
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
      case 'MG':
        return (
          <>
            <rect x="0" y="0" width="100" height="200" fill="#FFFFFF" />
            <rect x="100" y="0" width="200" height="100" fill="#FC3D32" />
            <rect x="100" y="100" width="200" height="100" fill="#007E3A" />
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
      case 'AU':
      case 'NZ': {
        const isNz = spec.id === 'NZ';
        return (
          <>
            <rect width="300" height="200" fill="#012169" />
            {/* Mini Union Jack Canton */}
            <g transform="scale(0.5)">
              <rect width="300" height="200" fill="#012169" />
              <path d="M0,0 L300,200 M300,0 L0,200" stroke="#FFFFFF" strokeWidth="36" />
              <path d="M0,0 L300,200 M300,0 L0,200" stroke="#C8102E" strokeWidth="14" />
              <path d="M150,0 V200 M0,100 H300" stroke="#FFFFFF" strokeWidth="52" />
              <path d="M150,0 V200 M0,100 H300" stroke="#C8102E" strokeWidth="30" />
            </g>
            {!isNz && <path d={starPath(75, 148, 22, 9)} fill="#FFFFFF" />}
            {[
              [224, 48],
              [256, 86],
              [194, 92],
              [224, 152],
            ].map(([cx, cy], i) => (
              <path
                key={i}
                d={starPath(cx, cy, 12, 5)}
                fill={isNz ? '#CC142B' : '#FFFFFF'}
                stroke={isNz ? '#FFFFFF' : 'none'}
                strokeWidth={isNz ? 2 : 0}
              />
            ))}
          </>
        );
      }
      case 'TZ':
        return (
          <>
            <polygon points="0,0 300,0 0,200" fill="#1EB53A" />
            <polygon points="300,0 300,200 0,200" fill="#00A3DD" />
            <path d="M0,200 L300,0" stroke="#FCD116" strokeWidth="56" />
            <path d="M0,200 L300,0" stroke="#000000" strokeWidth="36" />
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
