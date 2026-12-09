export type TypingQuizMode = 'countries' | 'capitals' | 'flags';

export type TypingQuizScope =
  | 'World'
  | 'Europe'
  | 'Asia'
  | 'Africa'
  | 'North America'
  | 'South America'
  | 'Oceania';

export const TYPING_QUIZ_SCOPES: readonly TypingQuizScope[] = [
  'World',
  'Europe',
  'Asia',
  'Africa',
  'North America',
  'South America',
  'Oceania',
];

export interface TypingQuizChallenge {
  v: 1;
  mode: TypingQuizMode;
  scope: TypingQuizScope;
  challengerName: string;
  found: number;
  total: number;
  elapsedMs: number;
  completed: boolean;
}

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(token: string): string {
  const padded = token.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((token.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function encodeTypingChallenge(challenge: TypingQuizChallenge): string {
  return toBase64Url(JSON.stringify(challenge));
}

export function decodeTypingChallenge(token: string): TypingQuizChallenge | null {
  try {
    const clean = token.trim();
    if (!clean) return null;
    const raw = JSON.parse(fromBase64Url(clean)) as Partial<TypingQuizChallenge>;
    if (raw.v !== 1) return null;
    if (raw.mode !== 'countries' && raw.mode !== 'capitals' && raw.mode !== 'flags') return null;
    if (!raw.scope || !TYPING_QUIZ_SCOPES.includes(raw.scope as TypingQuizScope)) return null;
    if (
      typeof raw.found !== 'number' ||
      typeof raw.total !== 'number' ||
      typeof raw.elapsedMs !== 'number'
    ) {
      return null;
    }
    return {
      v: 1,
      mode: raw.mode,
      scope: raw.scope as TypingQuizScope,
      challengerName: (raw.challengerName || 'Explorer').slice(0, 32),
      found: Math.max(0, Math.min(raw.total, Math.round(raw.found))),
      total: Math.max(1, Math.round(raw.total)),
      elapsedMs: Math.max(0, Math.round(raw.elapsedMs)),
      completed: Boolean(raw.completed),
    };
  } catch {
    return null;
  }
}
