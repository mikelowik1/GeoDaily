// Compact parametric SVG flag definitions (3:2 aspect ratio, viewBox="0 0 300 200")
// 100% self-contained & offline — zero external image URLs.

export type FlagSpec =
  | { type: 'hstripes'; colors: string[]; ratios?: number[] }
  | { type: 'vstripes'; colors: string[]; ratios?: number[] }
  | { type: 'nordic'; bg: string; cross: string; inner?: string }
  | { type: 'canton'; bg: string; canton: string; stripes?: string[]; stars?: 'us' | 'cl' | 'au' }
  | { type: 'circle'; bg: string; circle: string; cx?: number; r?: number }
  | { type: 'diamond'; bg: string; diamond: string; circle?: string; band?: string }
  | { type: 'triangle'; bg: string[]; triangle: string; star?: string }
  | { type: 'cross'; bg: string; cross: string; full?: boolean }
  | { type: 'custom'; id: string };

export const FLAG_SPECS: Record<string, FlagSpec> = {
  NL: { type: 'hstripes', colors: ['#AE1C28', '#FFFFFF', '#21468B'] },
  BE: { type: 'vstripes', colors: ['#000000', '#FDDA24', '#EF3340'] },
  LU: { type: 'hstripes', colors: ['#EF3340', '#FFFFFF', '#00A3E0'] },
  DE: { type: 'hstripes', colors: ['#000000', '#DD0000', '#FFCE00'] },
  FR: { type: 'vstripes', colors: ['#002395', '#FFFFFF', '#ED2939'] },
  IT: { type: 'vstripes', colors: ['#009246', '#FFFFFF', '#CE2B37'] },
  IE: { type: 'vstripes', colors: ['#169B62', '#FFFFFF', '#FF883E'] },
  ES: { type: 'hstripes', colors: ['#AA151B', '#F1BF00', '#AA151B'], ratios: [1, 2, 1] },
  PT: { type: 'vstripes', colors: ['#006600', '#FF0000'], ratios: [2, 3] },
  AT: { type: 'hstripes', colors: ['#ED2939', '#FFFFFF', '#ED2939'] },
  CH: { type: 'cross', bg: '#D52B1E', cross: '#FFFFFF', full: false },
  PL: { type: 'hstripes', colors: ['#FFFFFF', '#DC143C'] },
  UA: { type: 'hstripes', colors: ['#0057B7', '#FFD700'] },
  HU: { type: 'hstripes', colors: ['#CD2A3E', '#FFFFFF', '#436F4D'] },
  RO: { type: 'vstripes', colors: ['#002B7F', '#FCD116', '#CE1126'] },
  BG: { type: 'hstripes', colors: ['#FFFFFF', '#00966E', '#D62612'] },
  EE: { type: 'hstripes', colors: ['#0072CE', '#000000', '#FFFFFF'] },
  LV: { type: 'hstripes', colors: ['#9E3039', '#FFFFFF', '#9E3039'], ratios: [2, 1, 2] },
  LT: { type: 'hstripes', colors: ['#FDB913', '#006A44', '#C1272D'] },
  RU: { type: 'hstripes', colors: ['#FFFFFF', '#0039A6', '#D52B1E'] },
  DK: { type: 'nordic', bg: '#C60C30', cross: '#FFFFFF' },
  SE: { type: 'nordic', bg: '#006AA7', cross: '#FECC00' },
  NO: { type: 'nordic', bg: '#BA0C2F', cross: '#FFFFFF', inner: '#00205B' },
  FI: { type: 'nordic', bg: '#FFFFFF', cross: '#003580' },
  IS: { type: 'nordic', bg: '#02529C', cross: '#FFFFFF', inner: '#DC1E35' },
  CZ: { type: 'triangle', bg: ['#FFFFFF', '#D7141A'], triangle: '#11457E' },
  GB: { type: 'custom', id: 'GB' },
  GR: { type: 'custom', id: 'GR' },
  TR: { type: 'custom', id: 'TR' },
  JP: { type: 'circle', bg: '#FFFFFF', circle: '#BC002D', cx: 150, r: 58 },
  BD: { type: 'circle', bg: '#006A4E', circle: '#F42A41', cx: 135, r: 58 },
  ID: { type: 'hstripes', colors: ['#CE1126', '#FFFFFF'] },
  TH: { type: 'hstripes', colors: ['#A51931', '#F4F5F8', '#2D2A4A', '#F4F5F8', '#A51931'], ratios: [1, 1, 2, 1, 1] },
  VN: { type: 'custom', id: 'VN' },
  CN: { type: 'custom', id: 'CN' },
  IN: { type: 'custom', id: 'IN' },
  KR: { type: 'custom', id: 'KR' },
  AE: { type: 'custom', id: 'AE' },
  SA: { type: 'custom', id: 'SA' },
  IL: { type: 'custom', id: 'IL' },
  PK: { type: 'custom', id: 'PK' },
  EG: { type: 'hstripes', colors: ['#CE1126', '#FFFFFF', '#000000'] },
  MA: { type: 'custom', id: 'MA' },
  NG: { type: 'vstripes', colors: ['#008751', '#FFFFFF', '#008751'] },
  CI: { type: 'vstripes', colors: ['#F77F00', '#FFFFFF', '#009E60'] },
  ML: { type: 'vstripes', colors: ['#14B53A', '#FCD116', '#CE1126'] },
  SN: { type: 'vstripes', colors: ['#00853F', '#FDEF42', '#E31B23'] },
  GH: { type: 'hstripes', colors: ['#CF0921', '#FCD20F', '#006B3D'] },
  CM: { type: 'vstripes', colors: ['#007A5E', '#CE1126', '#FCD116'] },
  ET: { type: 'hstripes', colors: ['#078930', '#FCDD09', '#DA121A'] },
  KE: { type: 'hstripes', colors: ['#000000', '#FFFFFF', '#BB0000', '#FFFFFF', '#006600'], ratios: [6, 1, 6, 1, 6] },
  ZA: { type: 'custom', id: 'ZA' },
  MG: { type: 'custom', id: 'MG' },
  CA: { type: 'custom', id: 'CA' },
  US: { type: 'canton', bg: '#FFFFFF', canton: '#3C3B6E', stripes: ['#B22234', '#FFFFFF'], stars: 'us' },
  MX: { type: 'vstripes', colors: ['#006847', '#FFFFFF', '#CE1126'] },
  CU: { type: 'triangle', bg: ['#002A8F', '#FFFFFF', '#002A8F', '#FFFFFF', '#002A8F'], triangle: '#CF142B', star: '#FFFFFF' },
  JM: { type: 'custom', id: 'JM' },
  CR: { type: 'hstripes', colors: ['#002B7F', '#FFFFFF', '#CE1126', '#FFFFFF', '#002B7F'], ratios: [1, 1, 2, 1, 1] },
  CO: { type: 'hstripes', colors: ['#FCD116', '#003893', '#CE1126'], ratios: [2, 1, 1] },
  VE: { type: 'hstripes', colors: ['#CF142B', '#00247D', '#FFCC00'] },
  PE: { type: 'vstripes', colors: ['#D91023', '#FFFFFF', '#D91023'] },
  BR: { type: 'diamond', bg: '#009C3B', diamond: '#FFDF00', circle: '#002776', band: '#FFFFFF' },
  AR: { type: 'hstripes', colors: ['#74ACDF', '#FFFFFF', '#74ACDF'] },
  CL: { type: 'canton', bg: '#FFFFFF', canton: '#0039A6', stripes: ['#FFFFFF', '#D52B1E'], stars: 'cl' },
  BO: { type: 'hstripes', colors: ['#D52B1E', '#F9E300', '#007934'] },
  PY: { type: 'hstripes', colors: ['#D52B1E', '#FFFFFF', '#0038A8'] },
  SR: { type: 'hstripes', colors: ['#377E3F', '#FFFFFF', '#B40A2D', '#FFFFFF', '#377E3F'], ratios: [2, 1, 4, 1, 2] },
  AU: { type: 'custom', id: 'AU' },
  NZ: { type: 'custom', id: 'NZ' },
  GE: { type: 'cross', bg: '#FFFFFF', cross: '#FF0000', full: true },
  SD: { type: 'triangle', bg: ['#D21034', '#FFFFFF', '#000000'], triangle: '#007229' },
  JO: { type: 'triangle', bg: ['#000000', '#FFFFFF', '#007A3D'], triangle: '#CE1126', star: '#FFFFFF' },
  BW: { type: 'hstripes', colors: ['#75AADB', '#FFFFFF', '#000000', '#FFFFFF', '#75AADB'], ratios: [9, 1, 4, 1, 9] },
  TZ: { type: 'custom', id: 'TZ' },
};

export const FLAG_COUNTRY_ISO2S: readonly string[] = Object.keys(FLAG_SPECS);
