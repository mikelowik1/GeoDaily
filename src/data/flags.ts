// Compact parametric SVG flag definitions (3:2 aspect ratio, viewBox="0 0 300 200")
// Covers all 197 sovereign states 100% offline — zero external image URLs.

export type FlagEmblem =
  | { kind: 'star'; color: string; cx?: number; cy?: number; r?: number; stroke?: string }
  | { kind: 'stars'; color: string; points: [number, number, number][] }
  | { kind: 'circle'; color: string; cx?: number; cy?: number; r?: number; inner?: string }
  | { kind: 'sun'; color: string; cx?: number; cy?: number; r?: number }
  | { kind: 'crescent'; color: string; bg: string; cx?: number; cy?: number; r?: number; star?: boolean }
  | { kind: 'shield'; color: string; accent: string; cx?: number; cy?: number }
  | { kind: 'crown'; color: string; cx?: number; cy?: number }
  | { kind: 'cross'; color: string; cx?: number; cy?: number; size?: number }
  | { kind: 'cedar'; color: string }
  | { kind: 'trident'; color: string }
  | { kind: 'diamonds'; color: string }
  | { kind: 'wheel'; color: string }
  | { kind: 'temple'; color: string }
  | { kind: 'checker'; color: string }
  | { kind: 'bird'; color: string; bg?: string }
  | { kind: 'keys'; color: string }
  | { kind: 'hat'; color: string }
  | { kind: 'spears'; color: string; accent: string };

export type FlagSpec =
  | { type: 'hstripes'; colors: string[]; ratios?: number[]; emblem?: FlagEmblem; canton?: { color: string; w: number; h: number; emblem?: FlagEmblem } }
  | { type: 'vstripes'; colors: string[]; ratios?: number[]; emblem?: FlagEmblem }
  | { type: 'nordic'; bg: string; cross: string; inner?: string }
  | { type: 'canton'; bg: string; canton: string; stripes?: string[]; stripeCount?: number; stars?: 'us' | 'cl' | 'lr' | 'my' | 'tg' | 'uy' | 'tw' | 'ws' | 'to' | 'gr' }
  | { type: 'unionjack'; bg: string; stars: [number, number, number, string?][]; badge?: string }
  | { type: 'circle'; bg: string; circle: string; cx?: number; r?: number; emblem?: FlagEmblem }
  | { type: 'diamond'; bg: string; diamond: string; circle?: string; band?: string }
  | { type: 'triangle'; bg: string[]; ratios?: number[]; triangle: string; star?: string; emblem?: FlagEmblem; innerTriangle?: string }
  | { type: 'diagonal'; topLeft: string; bottomRight: string; band: string; border?: string; emblem?: FlagEmblem }
  | { type: 'hoistband'; band: string; bandW?: number; stripes: string[]; ratios?: number[]; emblem?: FlagEmblem }
  | { type: 'cross'; bg: string; cross: string; full?: boolean; quarters?: [string, string, string, string]; emblem?: FlagEmblem }
  | { type: 'solid'; bg: string; border?: string; emblem: FlagEmblem }
  | { type: 'custom'; id: string };

export const FLAG_SPECS: Record<string, FlagSpec> = {
  // =========================================================================
  // EUROPE (46)
  // =========================================================================
  NL: { type: 'hstripes', colors: ['#AE1C28', '#FFFFFF', '#21468B'] },
  BE: { type: 'vstripes', colors: ['#000000', '#FDDA24', '#EF3340'] },
  LU: { type: 'hstripes', colors: ['#EF3340', '#FFFFFF', '#00A3E0'] },
  DE: { type: 'hstripes', colors: ['#000000', '#DD0000', '#FFCE00'] },
  FR: { type: 'vstripes', colors: ['#002395', '#FFFFFF', '#ED2939'] },
  MC: { type: 'hstripes', colors: ['#CE1126', '#FFFFFF'] },
  AD: { type: 'vstripes', colors: ['#0018A8', '#FEDF00', '#D0103A'], emblem: { kind: 'shield', color: '#D0103A', accent: '#FEDF00' } },
  GB: { type: 'custom', id: 'GB' },
  IE: { type: 'vstripes', colors: ['#169B62', '#FFFFFF', '#FF883E'] },
  ES: { type: 'hstripes', colors: ['#AA151B', '#F1BF00', '#AA151B'], ratios: [1, 2, 1], emblem: { kind: 'shield', color: '#AA151B', accent: '#F1BF00', cx: 92, cy: 100 } },
  PT: { type: 'vstripes', colors: ['#006600', '#FF0000'], ratios: [2, 3], emblem: { kind: 'shield', color: '#F1BF00', accent: '#003399', cx: 120, cy: 100 } },
  IT: { type: 'vstripes', colors: ['#009246', '#FFFFFF', '#CE2B37'] },
  SM: { type: 'hstripes', colors: ['#FFFFFF', '#5EB6E4'], emblem: { kind: 'shield', color: '#F1BF00', accent: '#3B7A57' } },
  VA: { type: 'vstripes', colors: ['#FFE000', '#FFFFFF'], emblem: { kind: 'keys', color: '#C59B27' } },
  MT: { type: 'vstripes', colors: ['#FFFFFF', '#CF142B'], emblem: { kind: 'cross', color: '#9CA3AF', cx: 36, cy: 36, size: 24 } },
  CH: { type: 'cross', bg: '#D52B1E', cross: '#FFFFFF', full: false },
  LI: { type: 'hstripes', colors: ['#002B7F', '#CE1126'], emblem: { kind: 'crown', color: '#FFD83D', cx: 56, cy: 48 } },
  AT: { type: 'hstripes', colors: ['#ED2939', '#FFFFFF', '#ED2939'] },
  PL: { type: 'hstripes', colors: ['#FFFFFF', '#DC143C'] },
  CZ: { type: 'triangle', bg: ['#FFFFFF', '#D7141A'], triangle: '#11457E' },
  SK: { type: 'hstripes', colors: ['#FFFFFF', '#0B4EA2', '#EE1C25'], emblem: { kind: 'shield', color: '#EE1C25', accent: '#FFFFFF', cx: 92, cy: 100 } },
  HU: { type: 'hstripes', colors: ['#CD2A3E', '#FFFFFF', '#436F4D'] },
  SI: { type: 'hstripes', colors: ['#FFFFFF', '#005DA4', '#ED1C24'], emblem: { kind: 'shield', color: '#005DA4', accent: '#FFFFFF', cx: 76, cy: 64 } },
  HR: { type: 'hstripes', colors: ['#FF0000', '#FFFFFF', '#171796'], emblem: { kind: 'checker', color: '#FF0000' } },
  BA: { type: 'custom', id: 'BA' },
  ME: { type: 'solid', bg: '#C40308', border: '#D4AF37', emblem: { kind: 'shield', color: '#D4AF37', accent: '#1D4ED8' } },
  RS: { type: 'hstripes', colors: ['#C6363C', '#0C4076', '#FFFFFF'], emblem: { kind: 'shield', color: '#C6363C', accent: '#F4C430', cx: 96, cy: 100 } },
  XK: { type: 'custom', id: 'XK' },
  RO: { type: 'vstripes', colors: ['#002B7F', '#FCD116', '#CE1126'] },
  MD: { type: 'vstripes', colors: ['#0046AE', '#FFD200', '#CC092F'], emblem: { kind: 'shield', color: '#8B5A2B', accent: '#CC092F' } },
  BG: { type: 'hstripes', colors: ['#FFFFFF', '#00966E', '#D62612'] },
  MK: { type: 'custom', id: 'MK' },
  AL: { type: 'custom', id: 'AL' },
  GR: { type: 'canton', bg: '#FFFFFF', canton: '#0D5EAF', stripes: ['#0D5EAF', '#FFFFFF'], stripeCount: 9, stars: 'gr' },
  CY: { type: 'custom', id: 'CY' },
  DK: { type: 'nordic', bg: '#C60C30', cross: '#FFFFFF' },
  SE: { type: 'nordic', bg: '#006AA7', cross: '#FECC00' },
  NO: { type: 'nordic', bg: '#BA0C2F', cross: '#FFFFFF', inner: '#00205B' },
  FI: { type: 'nordic', bg: '#FFFFFF', cross: '#003580' },
  IS: { type: 'nordic', bg: '#02529C', cross: '#FFFFFF', inner: '#DC1E35' },
  EE: { type: 'hstripes', colors: ['#0072CE', '#000000', '#FFFFFF'] },
  LV: { type: 'hstripes', colors: ['#9E3039', '#FFFFFF', '#9E3039'], ratios: [2, 1, 2] },
  LT: { type: 'hstripes', colors: ['#FDB913', '#006A44', '#C1272D'] },
  BY: { type: 'custom', id: 'BY' },
  UA: { type: 'hstripes', colors: ['#0057B7', '#FFD700'] },
  RU: { type: 'hstripes', colors: ['#FFFFFF', '#0039A6', '#D52B1E'] },

  // =========================================================================
  // ASIA (48)
  // =========================================================================
  TR: { type: 'custom', id: 'TR' },
  GE: { type: 'cross', bg: '#FFFFFF', cross: '#FF0000', full: true },
  AM: { type: 'hstripes', colors: ['#D90012', '#0033A0', '#F2A800'] },
  AZ: { type: 'hstripes', colors: ['#00B5E2', '#EF3340', '#509E2F'], emblem: { kind: 'crescent', color: '#FFFFFF', bg: '#EF3340', cx: 146, cy: 100, r: 22, star: true } },
  SY: { type: 'hstripes', colors: ['#CE1126', '#FFFFFF', '#000000'], emblem: { kind: 'stars', color: '#007A3D', points: [[112, 100, 14], [188, 100, 14]] } },
  LB: { type: 'hstripes', colors: ['#ED1C24', '#FFFFFF', '#ED1C24'], ratios: [1, 2, 1], emblem: { kind: 'cedar', color: '#00A651' } },
  IQ: { type: 'hstripes', colors: ['#CE1126', '#FFFFFF', '#000000'], emblem: { kind: 'stars', color: '#007A3D', points: [[118, 100, 10], [150, 100, 10], [182, 100, 10]] } },
  IR: { type: 'hstripes', colors: ['#239F40', '#FFFFFF', '#DA0000'], emblem: { kind: 'circle', color: '#DA0000', r: 16, inner: '#FFFFFF' } },
  JO: { type: 'triangle', bg: ['#000000', '#FFFFFF', '#007A3D'], triangle: '#CE1126', star: '#FFFFFF' },
  IL: { type: 'custom', id: 'IL' },
  PS: { type: 'triangle', bg: ['#000000', '#FFFFFF', '#007A3D'], triangle: '#CE1126' },
  KW: { type: 'custom', id: 'KW' },
  BH: { type: 'custom', id: 'BH' },
  QA: { type: 'custom', id: 'QA' },
  SA: { type: 'custom', id: 'SA' },
  AE: { type: 'hoistband', band: '#FF0000', bandW: 75, stripes: ['#00732F', '#FFFFFF', '#000000'] },
  OM: { type: 'custom', id: 'OM' },
  YE: { type: 'hstripes', colors: ['#CE1126', '#FFFFFF', '#000000'] },
  KZ: { type: 'solid', bg: '#00AFCA', emblem: { kind: 'sun', color: '#FEC50C', cx: 150, cy: 96, r: 28 } },
  UZ: { type: 'hstripes', colors: ['#0099B5', '#CE1126', '#FFFFFF', '#CE1126', '#1EB53A'], ratios: [12, 1, 12, 1, 12], emblem: { kind: 'crescent', color: '#FFFFFF', bg: '#0099B5', cx: 42, cy: 32, r: 16, star: true } },
  TM: { type: 'custom', id: 'TM' },
  KG: { type: 'solid', bg: '#E8112D', emblem: { kind: 'sun', color: '#FFEF00', cx: 150, cy: 100, r: 34 } },
  TJ: { type: 'hstripes', colors: ['#CC0000', '#FFFFFF', '#006600'], ratios: [2, 3, 2], emblem: { kind: 'crown', color: '#F8C300', cx: 150, cy: 100 } },
  AF: { type: 'vstripes', colors: ['#000000', '#BF0000', '#009900'], emblem: { kind: 'circle', color: '#FFFFFF', r: 20, inner: '#BF0000' } },
  PK: { type: 'custom', id: 'PK' },
  IN: { type: 'hstripes', colors: ['#FF9933', '#FFFFFF', '#138808'], emblem: { kind: 'wheel', color: '#000080' } },
  NP: { type: 'custom', id: 'NP' },
  BT: { type: 'diagonal', topLeft: '#FFD520', bottomRight: '#FF4E12', band: '#FF4E12', emblem: { kind: 'circle', color: '#FFFFFF', r: 28, inner: '#FF4E12' } },
  BD: { type: 'circle', bg: '#006A4E', circle: '#F42A41', cx: 135, r: 58 },
  LK: { type: 'custom', id: 'LK' },
  MV: { type: 'custom', id: 'MV' },
  MN: { type: 'vstripes', colors: ['#DA2032', '#0066B3', '#DA2032'], emblem: { kind: 'sun', color: '#FFD900', cx: 50, cy: 100, r: 20 } },
  CN: { type: 'custom', id: 'CN' },
  TW: { type: 'canton', bg: '#FE0000', canton: '#000095', stars: 'tw' },
  MM: { type: 'hstripes', colors: ['#FECB00', '#34B233', '#EA2839'], emblem: { kind: 'star', color: '#FFFFFF', r: 44 } },
  LA: { type: 'hstripes', colors: ['#CE1126', '#002868', '#CE1126'], ratios: [1, 2, 1], emblem: { kind: 'circle', color: '#FFFFFF', r: 34 } },
  TH: { type: 'hstripes', colors: ['#A51931', '#F4F5F8', '#2D2A4A', '#F4F5F8', '#A51931'], ratios: [1, 1, 2, 1, 1] },
  KH: { type: 'hstripes', colors: ['#032EA1', '#E00025', '#032EA1'], ratios: [1, 2, 1], emblem: { kind: 'temple', color: '#FFFFFF' } },
  VN: { type: 'solid', bg: '#DA251D', emblem: { kind: 'star', color: '#FFFF00', r: 52 } },
  MY: { type: 'canton', bg: '#FFFFFF', canton: '#010066', stripes: ['#CC0001', '#FFFFFF'], stripeCount: 14, stars: 'my' },
  SG: { type: 'hstripes', colors: ['#EF3340', '#FFFFFF'], emblem: { kind: 'crescent', color: '#FFFFFF', bg: '#EF3340', cx: 66, cy: 50, r: 26, star: true } },
  BN: { type: 'custom', id: 'BN' },
  ID: { type: 'hstripes', colors: ['#CE1126', '#FFFFFF'] },
  TL: { type: 'triangle', bg: ['#DC241F'], triangle: '#FFC726', innerTriangle: '#000000', star: '#FFFFFF' },
  PH: { type: 'triangle', bg: ['#0038A8', '#CE1126'], triangle: '#FFFFFF', emblem: { kind: 'sun', color: '#FCD116', cx: 48, cy: 100, r: 20 } },
  KP: { type: 'hstripes', colors: ['#024FA2', '#FFFFFF', '#ED1C27', '#FFFFFF', '#024FA2'], ratios: [3, 1, 10, 1, 3], emblem: { kind: 'circle', color: '#FFFFFF', cx: 96, cy: 100, r: 30, inner: '#ED1C27' } },
  KR: { type: 'custom', id: 'KR' },
  JP: { type: 'circle', bg: '#FFFFFF', circle: '#BC002D', cx: 150, r: 58 },

  // =========================================================================
  // AFRICA (54)
  // =========================================================================
  MA: { type: 'solid', bg: '#C1272D', emblem: { kind: 'star', color: 'none', stroke: '#006233', r: 42 } },
  DZ: { type: 'vstripes', colors: ['#006233', '#FFFFFF'], emblem: { kind: 'crescent', color: '#D21034', bg: '#FFFFFF', cx: 148, cy: 100, r: 36, star: true } },
  TN: { type: 'circle', bg: '#E70013', circle: '#FFFFFF', cx: 150, r: 50, emblem: { kind: 'crescent', color: '#E70013', bg: '#FFFFFF', cx: 148, cy: 100, r: 28, star: true } },
  LY: { type: 'hstripes', colors: ['#E70013', '#000000', '#239E46'], ratios: [1, 2, 1], emblem: { kind: 'crescent', color: '#FFFFFF', bg: '#000000', cx: 146, cy: 100, r: 24, star: true } },
  EG: { type: 'hstripes', colors: ['#CE1126', '#FFFFFF', '#000000'], emblem: { kind: 'shield', color: '#C09300', accent: '#FFFFFF' } },
  SD: { type: 'triangle', bg: ['#D21034', '#FFFFFF', '#000000'], triangle: '#007229' },
  SS: { type: 'triangle', bg: ['#000000', '#FFFFFF', '#DA121A', '#FFFFFF', '#078930'], ratios: [6, 1, 6, 1, 6], triangle: '#0F47AF', star: '#FCDD09' },
  ER: { type: 'triangle', bg: ['#12AD2B', '#4189DD'], triangle: '#EA0437', emblem: { kind: 'sun', color: '#FFC726', cx: 48, cy: 100, r: 22 } },
  DJ: { type: 'triangle', bg: ['#6AB2E7', '#12AD2B'], triangle: '#FFFFFF', star: '#D7141A' },
  SO: { type: 'solid', bg: '#4189DD', emblem: { kind: 'star', color: '#FFFFFF', r: 44 } },
  ET: { type: 'hstripes', colors: ['#078930', '#FCDD09', '#DA121A'], emblem: { kind: 'circle', color: '#0F47AF', r: 36, inner: '#FCDD09' } },
  KE: { type: 'hstripes', colors: ['#000000', '#FFFFFF', '#BB0000', '#FFFFFF', '#006600'], ratios: [6, 1, 6, 1, 6], emblem: { kind: 'spears', color: '#BB0000', accent: '#FFFFFF' } },
  UG: { type: 'hstripes', colors: ['#000000', '#FCDC04', '#D90000', '#000000', '#FCDC04', '#D90000'], emblem: { kind: 'bird', color: '#000000', bg: '#FFFFFF' } },
  RW: { type: 'hstripes', colors: ['#00A1DE', '#FAD201', '#20603D'], ratios: [2, 1, 1], emblem: { kind: 'sun', color: '#E5BE01', cx: 236, cy: 52, r: 20 } },
  BI: { type: 'custom', id: 'BI' },
  TZ: { type: 'diagonal', topLeft: '#1EB53A', bottomRight: '#00A3DD', band: '#000000', border: '#FCD116' },
  MW: { type: 'hstripes', colors: ['#000000', '#CE1126', '#339E35'], emblem: { kind: 'sun', color: '#CE1126', cx: 150, cy: 64, r: 22 } },
  MR: { type: 'hstripes', colors: ['#D01C1F', '#00A95C', '#D01C1F'], ratios: [1, 3, 1], emblem: { kind: 'crescent', color: '#FFD700', bg: '#00A95C', cx: 150, cy: 106, r: 30, star: true } },
  ML: { type: 'vstripes', colors: ['#14B53A', '#FCD116', '#CE1126'] },
  SN: { type: 'vstripes', colors: ['#00853F', '#FDEF42', '#E31B23'], emblem: { kind: 'star', color: '#00853F', r: 26 } },
  GM: { type: 'hstripes', colors: ['#CE1126', '#FFFFFF', '#0C1C8C', '#FFFFFF', '#3A7728'], ratios: [6, 1, 4, 1, 6] },
  GW: { type: 'hoistband', band: '#CE1126', bandW: 100, stripes: ['#FCD116', '#009E49'], emblem: { kind: 'star', color: '#000000', cx: 50, cy: 100, r: 26 } },
  GN: { type: 'vstripes', colors: ['#CE1126', '#FCD116', '#009460'] },
  SL: { type: 'hstripes', colors: ['#1EB53A', '#FFFFFF', '#0072C6'] },
  LR: { type: 'canton', bg: '#FFFFFF', canton: '#002868', stripes: ['#BF0A30', '#FFFFFF'], stripeCount: 11, stars: 'lr' },
  CI: { type: 'vstripes', colors: ['#F77F00', '#FFFFFF', '#009E60'] },
  BF: { type: 'hstripes', colors: ['#EF2B2D', '#009E49'], emblem: { kind: 'star', color: '#FCD116', r: 30 } },
  GH: { type: 'hstripes', colors: ['#CF0921', '#FCD20F', '#006B3D'], emblem: { kind: 'star', color: '#000000', r: 26 } },
  TG: { type: 'canton', bg: '#006A4E', canton: '#D21034', stripes: ['#006A4E', '#FFCE00'], stripeCount: 5, stars: 'tg' },
  BJ: { type: 'hoistband', band: '#008751', bandW: 112, stripes: ['#FCD116', '#E8112D'] },
  NE: { type: 'hstripes', colors: ['#E05206', '#FFFFFF', '#0DB02B'], emblem: { kind: 'circle', color: '#E05206', r: 24 } },
  TD: { type: 'vstripes', colors: ['#002664', '#FECB00', '#C60C30'] },
  NG: { type: 'vstripes', colors: ['#008751', '#FFFFFF', '#008751'] },
  CM: { type: 'vstripes', colors: ['#007A5E', '#CE1126', '#FCD116'], emblem: { kind: 'star', color: '#FCD116', r: 26 } },
  CF: { type: 'custom', id: 'CF' },
  GQ: { type: 'triangle', bg: ['#3E9A00', '#FFFFFF', '#E32118'], triangle: '#0073CE', emblem: { kind: 'shield', color: '#3E9A00', accent: '#FFD700', cx: 175, cy: 100 } },
  GA: { type: 'hstripes', colors: ['#009E60', '#FCD116', '#3A75C4'] },
  CG: { type: 'diagonal', topLeft: '#009543', bottomRight: '#DC241F', band: '#FBDE4A' },
  CD: { type: 'diagonal', topLeft: '#007FFF', bottomRight: '#007FFF', band: '#CE1021', border: '#F7D618', emblem: { kind: 'star', color: '#F7D618', cx: 56, cy: 48, r: 28 } },
  AO: { type: 'hstripes', colors: ['#CC092F', '#000000'], emblem: { kind: 'sun', color: '#FFCB00', cx: 150, cy: 100, r: 28 } },
  ZM: { type: 'custom', id: 'ZM' },
  ZW: { type: 'triangle', bg: ['#006400', '#FFD200', '#D40000', '#000000', '#D40000', '#FFD200', '#006400'], triangle: '#FFFFFF', star: '#D40000' },
  MZ: { type: 'triangle', bg: ['#007168', '#FFFFFF', '#000000', '#FFFFFF', '#FCE100'], ratios: [6, 1, 6, 1, 6], triangle: '#D21034', star: '#FCE100' },
  NA: { type: 'diagonal', topLeft: '#003580', bottomRight: '#009543', band: '#D21034', border: '#FFFFFF', emblem: { kind: 'sun', color: '#FFCE00', cx: 54, cy: 48, r: 22 } },
  BW: { type: 'hstripes', colors: ['#75AADB', '#FFFFFF', '#000000', '#FFFFFF', '#75AADB'], ratios: [9, 1, 4, 1, 9] },
  ZA: { type: 'custom', id: 'ZA' },
  SZ: { type: 'hstripes', colors: ['#3E5EB9', '#FFD900', '#B10C0C', '#FFD900', '#3E5EB9'], ratios: [3, 1, 8, 1, 3], emblem: { kind: 'spears', color: '#000000', accent: '#FFFFFF' } },
  LS: { type: 'hstripes', colors: ['#00209F', '#FFFFFF', '#009543'], ratios: [3, 4, 3], emblem: { kind: 'hat', color: '#000000' } },
  MG: { type: 'hoistband', band: '#FFFFFF', bandW: 100, stripes: ['#FC3D32', '#007E3A'] },
  CV: { type: 'custom', id: 'CV' },
  ST: { type: 'triangle', bg: ['#12AD2B', '#FFCE00', '#12AD2B'], ratios: [2, 3, 2], triangle: '#D21034', emblem: { kind: 'stars', color: '#000000', points: [[154, 100, 18], [224, 100, 18]] } },
  KM: { type: 'triangle', bg: ['#FFC61E', '#FFFFFF', '#CE1126', '#3A75C4'], triangle: '#3D8E33', emblem: { kind: 'crescent', color: '#FFFFFF', bg: '#3D8E33', cx: 46, cy: 100, r: 22, star: true } },
  MU: { type: 'hstripes', colors: ['#EA2839', '#1A206D', '#FFD500', '#00A551'] },
  SC: { type: 'custom', id: 'SC' },

  // =========================================================================
  // NORTH & CENTRAL AMERICA (23)
  // =========================================================================
  CA: { type: 'custom', id: 'CA' },
  US: { type: 'canton', bg: '#FFFFFF', canton: '#3C3B6E', stripes: ['#B22234', '#FFFFFF'], stripeCount: 13, stars: 'us' },
  MX: { type: 'vstripes', colors: ['#006847', '#FFFFFF', '#CE1126'], emblem: { kind: 'shield', color: '#8B5A2B', accent: '#006847' } },
  BZ: { type: 'hstripes', colors: ['#D90F19', '#171696', '#D90F19'], ratios: [1, 8, 1], emblem: { kind: 'circle', color: '#FFFFFF', r: 46, inner: '#006847' } },
  GT: { type: 'vstripes', colors: ['#4997D0', '#FFFFFF', '#4997D0'], emblem: { kind: 'shield', color: '#3B7A57', accent: '#FCD116' } },
  SV: { type: 'hstripes', colors: ['#0F47AF', '#FFFFFF', '#0F47AF'], emblem: { kind: 'shield', color: '#FCD116', accent: '#0F47AF' } },
  HN: { type: 'hstripes', colors: ['#00BCE4', '#FFFFFF', '#00BCE4'], emblem: { kind: 'stars', color: '#00BCE4', points: [[116, 86, 8], [116, 114, 8], [150, 100, 8], [184, 86, 8], [184, 114, 8]] } },
  NI: { type: 'hstripes', colors: ['#0067C6', '#FFFFFF', '#0067C6'], emblem: { kind: 'shield', color: '#FCD116', accent: '#0067C6' } },
  CR: { type: 'hstripes', colors: ['#002B7F', '#FFFFFF', '#CE1126', '#FFFFFF', '#002B7F'], ratios: [1, 1, 2, 1, 1] },
  PA: { type: 'custom', id: 'PA' },
  CU: { type: 'triangle', bg: ['#002A8F', '#FFFFFF', '#002A8F', '#FFFFFF', '#002A8F'], triangle: '#CF142B', star: '#FFFFFF' },
  BS: { type: 'triangle', bg: ['#00778B', '#FFC72C', '#00778B'], triangle: '#000000' },
  JM: { type: 'custom', id: 'JM' },
  HT: { type: 'hstripes', colors: ['#00209F', '#D21034'], emblem: { kind: 'shield', color: '#FFFFFF', accent: '#009E49' } },
  DO: { type: 'cross', bg: '#FFFFFF', cross: '#FFFFFF', quarters: ['#002D62', '#CE1126', '#CE1126', '#002D62'], emblem: { kind: 'shield', color: '#002D62', accent: '#FCD116' } },
  KN: { type: 'diagonal', topLeft: '#009E49', bottomRight: '#CE1126', band: '#000000', border: '#FCD116', emblem: { kind: 'stars', color: '#FFFFFF', points: [[104, 134, 16], [196, 66, 16]] } },
  AG: { type: 'custom', id: 'AG' },
  DM: { type: 'custom', id: 'DM' },
  LC: { type: 'custom', id: 'LC' },
  BB: { type: 'vstripes', colors: ['#00267F', '#FFC726', '#00267F'], emblem: { kind: 'trident', color: '#000000' } },
  VC: { type: 'vstripes', colors: ['#002674', '#FCD022', '#007C2E'], ratios: [1, 2, 1], emblem: { kind: 'diamonds', color: '#007C2E' } },
  GD: { type: 'custom', id: 'GD' },
  TT: { type: 'diagonal', topLeft: '#CE1126', bottomRight: '#CE1126', band: '#000000', border: '#FFFFFF' },

  // =========================================================================
  // SOUTH AMERICA (12)
  // =========================================================================
  CO: { type: 'hstripes', colors: ['#FCD116', '#003893', '#CE1126'], ratios: [2, 1, 1] },
  VE: { type: 'hstripes', colors: ['#FFCC00', '#00247D', '#CF142B'], emblem: { kind: 'stars', color: '#FFFFFF', points: [[102, 108, 6], [116, 94, 6], [134, 86, 6], [150, 84, 6], [166, 86, 6], [184, 94, 6], [198, 108, 6]] } },
  GY: { type: 'triangle', bg: ['#009E49'], triangle: '#FCD116', innerTriangle: '#CE1126' },
  SR: { type: 'hstripes', colors: ['#377E3F', '#FFFFFF', '#B40A2D', '#FFFFFF', '#377E3F'], ratios: [2, 1, 4, 1, 2], emblem: { kind: 'star', color: '#ECC81D', r: 30 } },
  EC: { type: 'hstripes', colors: ['#FFD100', '#0033A0', '#EF3340'], ratios: [2, 1, 1], emblem: { kind: 'shield', color: '#8B5A2B', accent: '#FFD100' } },
  PE: { type: 'vstripes', colors: ['#D91023', '#FFFFFF', '#D91023'] },
  BR: { type: 'diamond', bg: '#009C3B', diamond: '#FFDF00', circle: '#002776', band: '#FFFFFF' },
  BO: { type: 'hstripes', colors: ['#D52B1E', '#F9E300', '#007934'] },
  PY: { type: 'hstripes', colors: ['#D52B1E', '#FFFFFF', '#0038A8'], emblem: { kind: 'circle', color: '#FCD116', r: 16, inner: '#007934' } },
  CL: { type: 'canton', bg: '#FFFFFF', canton: '#0039A6', stripes: ['#FFFFFF', '#D52B1E'], stars: 'cl' },
  AR: { type: 'hstripes', colors: ['#74ACDF', '#FFFFFF', '#74ACDF'], emblem: { kind: 'sun', color: '#F6B40E', cx: 150, cy: 100, r: 22 } },
  UY: { type: 'canton', bg: '#FFFFFF', canton: '#FFFFFF', stripes: ['#FFFFFF', '#0038A8'], stripeCount: 9, stars: 'uy' },

  // =========================================================================
  // OCEANIA (14)
  // =========================================================================
  AU: { type: 'unionjack', bg: '#012169', stars: [[75, 148, 22], [224, 48, 12], [256, 86, 12], [194, 92, 12], [224, 152, 12]] },
  NZ: { type: 'unionjack', bg: '#012169', stars: [[224, 48, 12, '#CC142B'], [256, 86, 12, '#CC142B'], [194, 92, 12, '#CC142B'], [224, 152, 12, '#CC142B']] },
  PG: { type: 'custom', id: 'PG' },
  FJ: { type: 'unionjack', bg: '#68BFE5', stars: [], badge: '#CE1126' },
  SB: { type: 'diagonal', topLeft: '#0051BA', bottomRight: '#215B33', band: '#FCD116', emblem: { kind: 'stars', color: '#FFFFFF', points: [[34, 28, 9], [82, 28, 9], [58, 52, 9], [34, 76, 9], [82, 76, 9]] } },
  VU: { type: 'custom', id: 'VU' },
  WS: { type: 'canton', bg: '#CE1126', canton: '#002B7F', stars: 'ws' },
  TO: { type: 'canton', bg: '#C10000', canton: '#FFFFFF', stars: 'to' },
  KI: { type: 'custom', id: 'KI' },
  FM: { type: 'solid', bg: '#75B2DD', emblem: { kind: 'stars', color: '#FFFFFF', points: [[150, 48, 16], [150, 152, 16], [96, 100, 16], [204, 100, 16]] } },
  MH: { type: 'custom', id: 'MH' },
  PW: { type: 'circle', bg: '#0085CA', circle: '#FFD100', cx: 132, r: 54 },
  NR: { type: 'hstripes', colors: ['#002B7F', '#FFC61E', '#002B7F'], ratios: [11, 2, 11], emblem: { kind: 'sun', color: '#FFFFFF', cx: 74, cy: 146, r: 22 } },
  TV: { type: 'unionjack', bg: '#5B97B1', stars: [[166, 162, 9, '#FFCE00'], [194, 148, 9, '#FFCE00'], [216, 134, 9, '#FFCE00'], [238, 110, 9, '#FFCE00'], [264, 92, 9, '#FFCE00'], [264, 54, 9, '#FFCE00'], [232, 68, 9, '#FFCE00'], [212, 98, 9, '#FFCE00'], [194, 118, 9, '#FFCE00']] },
};

export const FLAG_COUNTRY_ISO2S: readonly string[] = Object.keys(FLAG_SPECS);
