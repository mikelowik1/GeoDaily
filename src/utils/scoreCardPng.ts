import { GAMES_CATALOG, Lang } from '../data/i18n';

export interface ScoreCardComparison {
  playerName: string;
  playerScore: number;
  opponentName: string;
  opponentScore: number;
}

export interface VisualScoreCardOptions {
  title: string;
  subtitle: string;
  /** @deprecated Avoid passing spoiler answers; use `badge` for spoiler-free tags only. */
  headline?: string;
  score: number;
  maxScore: number;
  rows: string[];
  badge?: string;
  accentColor?: string;
  footerUrl?: string;
  playerName?: string;
  streak?: number;
  comparison?: ScoreCardComparison;
  lang: Lang;
  filename?: string;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

type TileToken =
  | { kind: 'tile'; fill: string; stroke?: string; glyph?: 'target' | 'flame' | 'skip' | 'flag' }
  | { kind: 'text'; value: string };

const EMOJI_TILE_MAP: Record<
  string,
  { fill: string; stroke?: string; glyph?: 'target' | 'flame' | 'skip' | 'flag' }
> = {
  '🟩': { fill: '#10B981', stroke: '#34D399' },
  '🟦': { fill: '#0EA5E9', stroke: '#38BDF8' },
  '🟨': { fill: '#F59E0B', stroke: '#FCD34D' },
  '🟧': { fill: '#EA580C', stroke: '#FB923C' },
  '🟥': { fill: '#DC2626', stroke: '#F87171' },
  '⬜': { fill: 'rgba(148,163,184,0.22)', stroke: 'rgba(203,213,225,0.35)' },
  '⬛': { fill: 'rgba(15,23,42,0.85)', stroke: 'rgba(148,163,184,0.3)' },
  '🎯': { fill: '#0D9488', stroke: '#5EEAD4', glyph: 'target' },
  '🔥': { fill: '#B91C1C', stroke: '#FCA5A5', glyph: 'flame' },
  '⏭': { fill: '#475569', stroke: '#94A3B8', glyph: 'skip' },
  '🏳': { fill: '#475569', stroke: '#94A3B8', glyph: 'flag' },
};

function tokenizeScoreRow(row: string): TileToken[] {
  const tokens: TileToken[] = [];
  const chars = Array.from(row);
  let textBuf = '';

  const flushText = () => {
    if (textBuf) {
      tokens.push({ kind: 'text', value: textBuf });
      textBuf = '';
    }
  };

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch === '\uFE0F') continue; // skip variation selector
    const tile = EMOJI_TILE_MAP[ch];
    if (tile) {
      flushText();
      tokens.push({ kind: 'tile', ...tile });
    } else {
      textBuf += ch;
    }
  }
  flushText();
  return tokens;
}

function drawVectorTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  tile: Extract<TileToken, { kind: 'tile' }>
) {
  drawRoundedRect(ctx, x, y, size, size, Math.max(5, size * 0.22));
  ctx.fillStyle = tile.fill;
  ctx.fill();
  if (tile.stroke) {
    ctx.strokeStyle = tile.stroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  const cx = x + size / 2;
  const cy = y + size / 2;

  if (tile.glyph === 'target') {
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(2, size * 0.09);
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#FFC917';
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.11, 0, Math.PI * 2);
    ctx.fill();
  } else if (tile.glyph === 'flame') {
    ctx.fillStyle = '#FFC917';
    ctx.beginPath();
    ctx.moveTo(cx, y + size * 0.2);
    ctx.quadraticCurveTo(x + size * 0.78, cy, cx, y + size * 0.8);
    ctx.quadraticCurveTo(x + size * 0.22, cy, cx, y + size * 0.2);
    ctx.fill();
  } else if (tile.glyph === 'skip') {
    ctx.fillStyle = '#E2E8F0';
    ctx.beginPath();
    ctx.moveTo(x + size * 0.28, y + size * 0.28);
    ctx.lineTo(x + size * 0.58, cy);
    ctx.lineTo(x + size * 0.28, y + size * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x + size * 0.64, y + size * 0.28, size * 0.1, size * 0.44);
  } else if (tile.glyph === 'flag') {
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + size * 0.34, y + size * 0.22);
    ctx.lineTo(x + size * 0.34, y + size * 0.78);
    ctx.stroke();
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(x + size * 0.34, y + size * 0.24, size * 0.34, size * 0.24);
  }
}

function drawCompassOrnament(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.72, 0, Math.PI * 2);
  ctx.stroke();

  // Cardinal ticks
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    const inner = i % 2 === 0 ? r * 0.56 : r * 0.78;
    const outer = i % 2 === 0 ? r * 1.06 : r * 0.96;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
    ctx.lineTo(cx + Math.cos(angle) * outer, cy + Math.sin(angle) * outer);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Generates a high-contrast, spoiler-free 1080x1350 PNG scorecard purely client-side via HTML5 Canvas
 * with crisp vector-rendered result tiles (identical across iOS, Android, macOS, and Windows).
 */
export function renderScoreCardCanvas(opts: VisualScoreCardOptions): HTMLCanvasElement {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const pct = opts.maxScore > 0 ? Math.min(100, Math.round((opts.score / opts.maxScore) * 100)) : 0;
  const tierColor =
    pct >= 90 ? '#FFC917' : pct >= 70 ? '#34D399' : pct >= 45 ? '#F59E0B' : '#F87171';

  // Deep cartographic navy gradient background
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#001A4D');
  grad.addColorStop(0.5, '#003082');
  grad.addColorStop(1, '#091224');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle meridian/parallel graticule lines
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 1;
  for (let x = 60; x < W; x += 60) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 60; y < H; y += 60) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // Subtle decorative cartographic compass rose in upper-right corner
  drawCompassOrnament(ctx, W - 110, 170, 140);

  // Top accent stripe
  ctx.fillStyle = opts.accentColor || tierColor;
  ctx.fillRect(0, 0, W, 14);

  // Top brand badge & spoiler-free mode tag
  drawRoundedRect(ctx, 76, 72, 290, 62, 16);
  ctx.fillStyle = '#FFC917';
  ctx.fill();
  ctx.fillStyle = '#003082';
  ctx.font = '800 32px system-ui, -apple-system, sans-serif';
  ctx.fillText('dailyglobe.nl', 112, 114);

  const topBadge = opts.badge?.trim();
  if (topBadge) {
    const isHard =
      topBadge.toUpperCase().includes('HARD') || topBadge.toUpperCase().includes('MOEILIJK');
    ctx.fillStyle = isHard ? 'rgba(249,115,22,0.28)' : 'rgba(255,255,255,0.13)';
    drawRoundedRect(ctx, W - 380, 78, 304, 50, 14);
    ctx.fill();
    ctx.strokeStyle = isHard ? 'rgba(251,146,60,0.65)' : 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = isHard ? '#FED7AA' : '#F1F5F9';
    ctx.font = '700 20px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(topBadge.slice(0, 20), W - 228, 110);
    ctx.textAlign = 'left';
  }

  // Title & Subtitle
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 58px system-ui, -apple-system, sans-serif';
  ctx.fillText(opts.title.slice(0, 28), 76, 224);

  const metaParts = [opts.subtitle.slice(0, 44)];
  if (opts.playerName) metaParts.push(opts.playerName.slice(0, 20));
  if (opts.streak && opts.streak > 0) {
    metaParts.push(opts.lang === 'nl' ? `${opts.streak}d reeks` : `${opts.streak}d streak`);
  }
  ctx.fillStyle = '#93C5FD';
  ctx.font = '600 28px system-ui, -apple-system, sans-serif';
  ctx.fillText(metaParts.join(' · '), 76, 274);

  // Main Score Card Surface
  const hasComparison = Boolean(opts.comparison);
  const scoreBoxH = hasComparison ? 320 : 244;
  drawRoundedRect(ctx, 76, 318, W - 152, scoreBoxH, 28);
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '700 23px system-ui, -apple-system, sans-serif';
  ctx.fillText(opts.lang === 'nl' ? 'EINDSCORE' : 'FINAL SCORE', 124, 376);

  const locale = opts.lang === 'nl' ? 'nl-NL' : 'en-US';
  const formattedScore = opts.score.toLocaleString(locale);
  const formattedMax = opts.maxScore.toLocaleString(locale);

  ctx.fillStyle = '#FFC917';
  ctx.font = '800 92px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText(formattedScore, 124, 474);

  const scoreWidth = ctx.measureText(formattedScore).width;
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '600 38px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText(`/ ${formattedMax}`, 144 + scoreWidth, 472);

  ctx.fillStyle = tierColor;
  ctx.font = '800 44px ui-monospace, monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`${pct}%`, W - 124, 472);
  ctx.textAlign = 'left';

  // Progress bar
  drawRoundedRect(ctx, 124, 510, W - 248, 22, 11);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fill();
  if (pct > 0) {
    drawRoundedRect(ctx, 124, 510, Math.max(22, ((W - 248) * pct) / 100), 22, 11);
    ctx.fillStyle = tierColor;
    ctx.fill();
  }

  // Optional Head-to-Head Comparison Strip
  if (opts.comparison) {
    const cmp = opts.comparison;
    const won = cmp.playerScore > cmp.opponentScore;
    const tied = cmp.playerScore === cmp.opponentScore;
    const verdict = won
      ? opts.lang === 'nl'
        ? `Gewonnen van ${cmp.opponentName}!`
        : `Beat ${cmp.opponentName}!`
      : tied
        ? opts.lang === 'nl'
          ? `Gelijkspel tegen ${cmp.opponentName}`
          : `Tied with ${cmp.opponentName}`
        : opts.lang === 'nl'
          ? `${cmp.opponentName} won (${cmp.opponentScore.toLocaleString(locale)})`
          : `${cmp.opponentName} won (${cmp.opponentScore.toLocaleString(locale)})`;

    drawRoundedRect(ctx, 124, 554, W - 248, 56, 14);
    ctx.fillStyle = won
      ? 'rgba(16, 185, 129, 0.22)'
      : tied
        ? 'rgba(251, 191, 36, 0.22)'
        : 'rgba(148, 163, 184, 0.18)';
    ctx.fill();
    ctx.fillStyle = won ? '#6EE7B7' : tied ? '#FDE68A' : '#E2E8F0';
    ctx.font = '700 24px system-ui, -apple-system, sans-serif';
    ctx.fillText(verdict.slice(0, 44), 148, 591);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 22px ui-monospace, monospace';
    ctx.fillText(
      `${cmp.playerScore.toLocaleString(locale)} vs ${cmp.opponentScore.toLocaleString(locale)}`,
      W - 148,
      590
    );
    ctx.textAlign = 'left';
  }

  // Rows panel (spoiler-free vector-tiled breakdown)
  const panelTop = 318 + scoreBoxH + 30;
  const panelHeight = H - panelTop - 134;
  drawRoundedRect(ctx, 76, panelTop, W - 152, panelHeight, 28);
  ctx.fillStyle = 'rgba(11, 18, 32, 0.76)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#94A3B8';
  ctx.font = '700 21px system-ui, sans-serif';
  ctx.fillText(
    opts.lang === 'nl' ? 'SPOILERVRIJ OVERZICHT' : 'SPOILER-FREE BREAKDOWN',
    124,
    panelTop + 54
  );

  const visibleRows = opts.rows.slice(0, 10);
  const availH = panelHeight - 96;
  const rowStep = Math.min(64, Math.max(38, Math.floor(availH / Math.max(1, visibleRows.length))));
  const tileSize = Math.min(34, Math.max(22, Math.floor(rowStep * 0.62)));
  const rowFontSize = Math.min(30, Math.max(21, Math.floor(rowStep * 0.5)));

  visibleRows.forEach((row, idx) => {
    const rowY = panelTop + 92 + idx * rowStep;
    const tokens = tokenizeScoreRow(row.slice(0, 48));
    let cursorX = 124;

    ctx.font = `600 ${rowFontSize}px ui-monospace, SFMono-Regular, system-ui, sans-serif`;
    ctx.fillStyle = '#F8FAFC';

    for (const token of tokens) {
      if (cursorX > W - 140) break;
      if (token.kind === 'tile') {
        drawVectorTile(ctx, cursorX, rowY - tileSize * 0.78, tileSize, token);
        cursorX += tileSize + 8;
      } else {
        const text = token.value;
        ctx.fillText(text, cursorX, rowY);
        cursorX += ctx.measureText(text).width + 4;
      }
    }
  });

  // Footer call-to-action
  const totalGames = GAMES_CATALOG.length;
  const footerDisplayUrl = (opts.footerUrl || 'dailyglobe.nl').replace(/^https?:\/\//, '');
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '600 25px system-ui, sans-serif';
  ctx.fillText(
    opts.lang === 'nl'
      ? `Speel mee op ${footerDisplayUrl} · ${totalGames} dagelijkse spellen`
      : `Play at ${footerDisplayUrl} · ${totalGames} daily geography games`,
    76,
    H - 64
  );

  return canvas;
}

async function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Canvas export failed'))), 'image/png');
  });
}

export function canCopyImageToClipboard(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.clipboard?.write === 'function' &&
    typeof ClipboardItem !== 'undefined'
  );
}

export async function copyScoreCardPngToClipboard(
  opts: VisualScoreCardOptions
): Promise<'copied' | 'unsupported' | 'failed'> {
  if (!canCopyImageToClipboard()) return 'unsupported';
  try {
    const canvas = renderScoreCardCanvas(opts);
    const blob = await canvasToPngBlob(canvas);
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    return 'copied';
  } catch {
    return 'failed';
  }
}

export async function downloadOrShareScoreCardPng(
  opts: VisualScoreCardOptions,
  filenameOverride?: string
): Promise<'shared' | 'downloaded' | 'aborted'> {
  const canvas = renderScoreCardCanvas(opts);
  const filename = filenameOverride ?? opts.filename ?? 'dailyglobe-score.png';
  const blob = await canvasToPngBlob(canvas);

  // Use native Web Share API with PNG file on mobile when supported
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      const file = new File([blob], filename, { type: 'image/png' });
      const navWithCanShare = navigator as Navigator & {
        canShare?: (data?: ShareData) => boolean;
      };
      if (navWithCanShare.canShare?.({ files: [file] })) {
        await navigator.share({
          title: opts.title,
          text: `${opts.title} — ${opts.score}/${opts.maxScore} ${opts.lang === 'nl' ? 'op' : 'on'} ${opts.footerUrl || 'https://dailyglobe.nl'}`,
          files: [file],
        });
        return 'shared';
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'aborted';
      }
      // Fallback to direct PNG download if unsupported
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'downloaded';
}
