import { GAMES_CATALOG, Lang } from '../data/i18n';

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
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Generates a high-contrast, spoiler-free 1080x1350 PNG scorecard purely client-side via HTML5 Canvas
 * (ideal for WhatsApp, Instagram Stories, and Discord — 100% static, zero backend).
 */
export function renderScoreCardCanvas(opts: VisualScoreCardOptions): HTMLCanvasElement {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#001F5B');
  grad.addColorStop(0.55, '#003082');
  grad.addColorStop(1, '#0B162C');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle cartographic grid lines
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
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

  // Top accent stripe matching game category
  ctx.fillStyle = opts.accentColor || '#FFC917';
  ctx.fillRect(0, 0, W, 12);

  // Top brand pill & spoiler-free mode badge
  drawRoundedRect(ctx, 76, 76, 290, 62, 16);
  ctx.fillStyle = '#FFC917';
  ctx.fill();
  ctx.fillStyle = '#003082';
  ctx.font = '800 32px system-ui, -apple-system, sans-serif';
  ctx.fillText('dailyglobe.nl', 112, 118);

  const topBadge = opts.badge?.trim();
  if (topBadge) {
    const isHard = topBadge.toUpperCase().includes('HARD');
    ctx.fillStyle = isHard ? 'rgba(249,115,22,0.28)' : 'rgba(255,255,255,0.14)';
    drawRoundedRect(ctx, W - 380, 82, 304, 50, 14);
    ctx.fill();
    ctx.strokeStyle = isHard ? 'rgba(251,146,60,0.65)' : 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = isHard ? '#FED7AA' : '#E2E8F0';
    ctx.font = '700 20px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(topBadge.slice(0, 20), W - 228, 114);
    ctx.textAlign = 'left';
  }

  // Title & Subtitle
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 60px system-ui, -apple-system, sans-serif';
  ctx.fillText(opts.title.slice(0, 28), 76, 232);

  ctx.fillStyle = '#93C5FD';
  ctx.font = '600 30px system-ui, -apple-system, sans-serif';
  ctx.fillText(opts.subtitle.slice(0, 48), 76, 282);

  // Main Score Card Surface
  drawRoundedRect(ctx, 76, 332, W - 152, 250, 28);
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 2;
  ctx.stroke();

  const pct = opts.maxScore > 0 ? Math.min(100, Math.round((opts.score / opts.maxScore) * 100)) : 0;

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '700 24px system-ui, -apple-system, sans-serif';
  ctx.fillText(opts.lang === 'nl' ? 'EINDSCORE' : 'FINAL SCORE', 124, 392);

  const locale = opts.lang === 'nl' ? 'nl-NL' : 'en-US';
  const formattedScore = opts.score.toLocaleString(locale);
  const formattedMax = opts.maxScore.toLocaleString(locale);

  ctx.fillStyle = '#FFC917';
  ctx.font = '800 94px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText(formattedScore, 124, 492);

  const scoreWidth = ctx.measureText(formattedScore).width;
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '600 40px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText(`/ ${formattedMax}`, 144 + scoreWidth, 490);

  ctx.fillStyle = pct >= 75 ? '#34D399' : pct >= 45 ? '#FFC917' : '#FCA5A5';
  ctx.font = '800 44px ui-monospace, monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`${pct}%`, W - 124, 490);
  ctx.textAlign = 'left';

  // Progress bar
  drawRoundedRect(ctx, 124, 528, W - 248, 22, 11);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fill();
  if (pct > 0) {
    drawRoundedRect(ctx, 124, 528, Math.max(22, ((W - 248) * pct) / 100), 22, 11);
    ctx.fillStyle = pct >= 75 ? '#34D399' : pct >= 45 ? '#FFC917' : '#F87171';
    ctx.fill();
  }

  // Rows panel (spoiler-free breakdown)
  drawRoundedRect(ctx, 76, 616, W - 152, 560, 28);
  ctx.fillStyle = 'rgba(11, 18, 32, 0.72)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#94A3B8';
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText(
    opts.lang === 'nl' ? 'SPOILERVRIJ OVERZICHT' : 'SPOILER-FREE BREAKDOWN',
    124,
    672
  );

  const visibleRows = opts.rows.slice(0, 12);
  const rowStep = visibleRows.length > 8 ? 38 : visibleRows.length > 5 ? 52 : 68;
  const rowFontSize = visibleRows.length > 8 ? 24 : visibleRows.length > 5 ? 28 : 34;
  ctx.font = `600 ${rowFontSize}px ui-monospace, SFMono-Regular, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", monospace`;
  ctx.fillStyle = '#F8FAFC';

  visibleRows.forEach((row, idx) => {
    const y = 738 + idx * rowStep;
    ctx.fillText(row.slice(0, 44), 124, y);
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
    H - 72
  );

  return canvas;
}

export async function downloadOrShareScoreCardPng(
  opts: VisualScoreCardOptions,
  filenameOverride?: string
): Promise<'shared' | 'downloaded' | 'aborted'> {
  const canvas = renderScoreCardCanvas(opts);
  const filename = filenameOverride ?? opts.filename ?? 'dailyglobe-score.png';

  const blob: Blob = await new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Canvas export failed'))), 'image/png');
  });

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
