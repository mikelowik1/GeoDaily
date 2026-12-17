import { GameId } from '../data/i18n';
import { getGamePath } from './router';

export const PUBLIC_ORIGIN = 'https://dailyglobe.nl';

export function getGameShareUrl(gameId: GameId): string {
  return `${PUBLIC_ORIGIN}${getGamePath(gameId)}`;
}

export function getMiniDailyShareUrl(): string {
  return `${PUBLIC_ORIGIN}/kleine-daily`;
}

/**
 * Builds a 1-click WhatsApp share URL pre-filled with the emoji score card.
 */
export function buildWhatsAppShareUrl(shareText: string): string {
  return `https://wa.me/?text=${encodeURIComponent(shareText.trim())}`;
}

/**
 * Ensures a share text ends with a direct clickable URL to the game on dailyglobe.nl
 * without duplicating it if already present.
 */
export function appendShareUrlIfMissing(shareText: string, gameId: GameId): string {
  const trimmed = shareText.trimEnd();
  if (/https?:\/\/dailyglobe\.nl\b/i.test(trimmed)) {
    return trimmed;
  }
  return `${trimmed}\n${getGameShareUrl(gameId)}`;
}

/**
 * Reliable cross-browser & iframe-safe clipboard copy with textarea fallback.
 */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy textarea fallback
    }
  }

  if (typeof document === 'undefined') return false;
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function canNativeShareText(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
}

export async function shareTextNatively(payload: {
  title: string;
  text: string;
  url?: string;
}): Promise<'shared' | 'aborted' | 'unsupported'> {
  if (!canNativeShareText()) return 'unsupported';
  try {
    await navigator.share({
      title: payload.title,
      text: payload.text,
    });
    return 'shared';
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return 'aborted';
    }
    return 'unsupported';
  }
}

/**
 * Colorblind-aware accuracy icon for scored rounds (defaults to 0..1000, supports 0..200 etc.).
 */
export function getRoundScoreEmoji(
  score: number,
  colorblind: boolean,
  maxRoundScore = 1000
): string {
  const ratio = maxRoundScore > 0 ? score / maxRoundScore : 0;
  if (ratio >= 0.85) return '🎯';
  if (ratio >= 0.6) return colorblind ? '🟦' : '🟩';
  if (ratio >= 0.3) return '🟨';
  return colorblind ? '🟧' : '🟥';
}

/**
 * Colorblind-aware binary correct/wrong square emoji.
 */
export function getBoolEmoji(correct: boolean, colorblind: boolean): string {
  if (correct) return colorblind ? '🟦' : '🟩';
  return colorblind ? '🟧' : '🟥';
}
