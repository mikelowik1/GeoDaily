import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  Download,
  Link2,
  Maximize2,
  Minimize2,
  QrCode,
  Share2,
  X,
} from 'lucide-react';
import { Lang } from '../data/i18n';
import { useGameHotkeys } from '../hooks/useGameHotkeys';
import { canNativeShareText, copyTextToClipboard, shareTextNatively } from '../utils/shareUtils';

export interface ChallengeShareModalPayload {
  title: string;
  subtitle: string;
  shareUrl: string;
  inviteMessage: string;
  lang: Lang;
  hardMode?: boolean;
  groupCount?: number;
  scoreLabel?: string;
  defaultClassroomMode?: boolean;
}

interface ChallengeShareModalProps {
  payload: ChallengeShareModalPayload | null;
  onClose: () => void;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

async function downloadClassroomQrPng(payload: ChallengeShareModalPayload): Promise<void> {
  const W = 1080;
  const H = 1280;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Deep navy cartographic backdrop
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#001A4D');
  grad.addColorStop(0.55, '#003082');
  grad.addColorStop(1, '#091224');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Gold top accent stripe
  ctx.fillStyle = '#FFC917';
  ctx.fillRect(0, 0, W, 14);

  // Header brand + title
  ctx.fillStyle = '#FFC917';
  ctx.font = '800 32px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('dailyglobe.nl', W / 2, 92);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 50px system-ui, -apple-system, sans-serif';
  ctx.fillText(payload.title.slice(0, 32), W / 2, 166);

  ctx.fillStyle = '#BFDBFE';
  ctx.font = '600 26px system-ui, -apple-system, sans-serif';
  const metaText = [payload.subtitle, payload.scoreLabel].filter(Boolean).join(' · ');
  ctx.fillText(metaText.slice(0, 56), W / 2, 214);

  // Crisp high-contrast white QR quiet-zone card
  const boxSize = 720;
  const boxX = (W - boxSize) / 2;
  const boxY = 272;
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, boxX, boxY, boxSize, boxSize, 32);
  ctx.fill();

  const qrCanvas = document.createElement('canvas');
  await QRCode.toCanvas(qrCanvas, payload.shareUrl, {
    width: 624,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#0F1B2D',
      light: '#FFFFFF',
    },
  });
  ctx.drawImage(qrCanvas, boxX + 48, boxY + 48, 624, 624);

  // Footer scan instructions
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 30px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    payload.lang === 'nl'
      ? 'Scan met je telefoon om exact dezelfde puzzels te spelen'
      : 'Scan with your phone to play the exact same puzzles',
    W / 2,
    1078
  );

  ctx.fillStyle = '#93C5FD';
  ctx.font = '600 22px ui-monospace, SFMono-Regular, monospace';
  const shortDisplay = payload.shareUrl.replace(/^https?:\/\//, '');
  ctx.fillText(
    shortDisplay.length > 58 ? `${shortDisplay.slice(0, 55)}…` : shortDisplay,
    W / 2,
    1140
  );

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '500 22px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    payload.lang === 'nl'
      ? 'Zonder account · 100% gratis · dailyglobe.nl'
      : 'Zero signup · 100% free · dailyglobe.nl',
    W / 2,
    1204
  );

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png')
  );
  if (!blob) return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `dailyglobe-qr-${payload.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24) || 'challenge'}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const ChallengeShareModal: React.FC<ChallengeShareModalProps> = ({
  payload,
  onClose,
}) => {
  const [classroomMode, setClassroomMode] = useState(Boolean(payload?.defaultClassroomMode));
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [sharedNative, setSharedNative] = useState(false);
  const [qrError, setQrError] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    setClassroomMode(Boolean(payload?.defaultClassroomMode));
    setCopiedMsg(false);
    setCopiedUrl(false);
    setSharedNative(false);
  }, [payload]);

  useEffect(() => {
    if (!payload || !canvasRef.current) return;
    let cancelled = false;
    const size = classroomMode ? 320 : 216;
    setQrError(false);
    QRCode.toCanvas(canvasRef.current, payload.shareUrl, {
      width: size,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0F1B2D',
        light: '#FFFFFF',
      },
    }).catch(() => {
      if (!cancelled) setQrError(true);
    });
    return () => {
      cancelled = true;
    };
  }, [payload, classroomMode]);

  useGameHotkeys({
    enabled: Boolean(payload),
    onEscape: onClose,
  });

  if (!payload) return null;

  const { lang } = payload;
  const nativeShareAvailable = canNativeShareText();

  const handleCopyMessage = async () => {
    const ok = await copyTextToClipboard(payload.inviteMessage);
    if (ok) {
      setCopiedMsg(true);
      setTimeout(() => setCopiedMsg(false), 2200);
    }
  };

  const handleCopyUrl = async () => {
    const ok = await copyTextToClipboard(payload.shareUrl);
    if (ok) {
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2200);
    }
  };

  const handleNativeShare = async () => {
    const status = await shareTextNatively({
      title: `${payload.title} · dailyglobe.nl`,
      text: payload.inviteMessage,
    });
    if (status === 'shared') {
      setSharedNative(true);
      setTimeout(() => setSharedNative(false), 2200);
    } else if (status === 'unsupported') {
      await handleCopyMessage();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'nl' ? 'Deel uitdaging & QR-code' : 'Share Challenge & QR Code'}
      data-testid="challenge-share-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1B2D]/65 p-4 backdrop-blur-[2px]"
    >
      <div
        className={`w-full overflow-hidden rounded-2xl border border-[#D4DCE6] bg-white shadow-2xl transition-all dark:border-[#243248] dark:bg-[#111B2E] ${
          classroomMode ? 'max-w-xl' : 'max-w-md'
        }`}
      >
        {/* Top Bar */}
        <div className="flex items-start justify-between gap-3 border-b border-[#E2E7EE] bg-[#003082] px-5 py-4 text-white dark:border-[#243248]">
          <div className="min-w-0">
            <p className="text-xs font-medium text-white/80">
              {payload.subtitle}
              {payload.hardMode ? (lang === 'nl' ? ' · Moeilijke modus' : ' · Hard Mode') : ''}
              {payload.groupCount && payload.groupCount >= 2
                ? ` · ${payload.groupCount} ${lang === 'nl' ? 'spelers' : 'players'}`
                : ''}
            </p>
            <h2 className="mt-0.5 truncate font-display text-xl font-extrabold text-[#FFC917]">
              {payload.title}
            </h2>
            {payload.scoreLabel && (
              <p className="mt-0.5 font-mono text-xs font-semibold text-white/90 tabular-nums">
                {payload.scoreLabel}
              </p>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => setClassroomMode((v) => !v)}
              aria-label={
                classroomMode
                  ? lang === 'nl'
                    ? 'Compacte weergave'
                    : 'Compact view'
                  : lang === 'nl'
                    ? 'Digibord / grote QR-weergave'
                    : 'Classroom / large QR view'
              }
              title={
                classroomMode
                  ? lang === 'nl'
                    ? 'Compacte weergave'
                    : 'Compact view'
                  : lang === 'nl'
                    ? 'Digibord / grote QR-weergave'
                    : 'Classroom / large QR view'
              }
              data-testid="toggle-classroom-qr-btn"
              className="flex h-11 w-11 items-center justify-center rounded-lg text-white/85 transition-colors hover:bg-white/15 hover:text-white"
            >
              {classroomMode ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={lang === 'nl' ? 'Sluiten' : 'Close'}
              className="flex h-11 w-11 items-center justify-center rounded-lg text-white/85 transition-colors hover:bg-white/15 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body: Always-Light White Quiet Zone QR Frame + Actions */}
        <div className="space-y-5 p-5 sm:p-6">
          <div className="flex flex-col items-center">
            <div className="rounded-2xl border border-[#DCE3EC] bg-white p-5 shadow-xs">
              {qrError ? (
                <div className="flex h-[216px] w-[216px] flex-col items-center justify-center gap-2 text-center text-xs text-[#64748B]">
                  <QrCode className="h-8 w-8" />
                  <span>
                    {lang === 'nl'
                      ? 'QR kon niet worden geladen. Gebruik de link hieronder.'
                      : 'QR could not render. Use the short link below.'}
                  </span>
                </div>
              ) : (
                <canvas
                  ref={canvasRef}
                  data-testid="challenge-qr-canvas"
                  aria-label={
                    lang === 'nl'
                      ? `QR-code voor ${payload.title}`
                      : `QR code for ${payload.title}`
                  }
                  className="block"
                />
              )}
            </div>
            <p className="mt-3 text-center text-xs font-medium text-[#526075] dark:text-[#94A3B8]">
              {classroomMode
                ? lang === 'nl'
                  ? 'Scan met een telefooncamera — iedereen speelt exact dezelfde puzzels zonder inloggen.'
                  : 'Scan with any phone camera — everyone plays the exact same seeded puzzles with zero login.'
                : lang === 'nl'
                  ? 'Scan op de bank of projecteer op het digibord'
                  : 'Scan on the couch or present in the classroom'}
            </p>
          </div>

          {/* Compact Short URL Readout */}
          <div className="flex items-center gap-2 rounded-xl border border-[#DCE3EC] bg-[#F7F8FA] px-3 py-2 dark:border-[#243248] dark:bg-[#0D1627]">
            <Link2 className="h-4 w-4 shrink-0 text-[#64748B] dark:text-[#94A3B8]" aria-hidden="true" />
            <span
              data-testid="challenge-short-url"
              className="min-w-0 flex-1 truncate font-mono text-xs text-[#0F1B2D] dark:text-[#E2E8F0]"
            >
              {payload.shareUrl}
            </span>
            <button
              type="button"
              onClick={handleCopyUrl}
              data-testid="copy-short-url-btn"
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg bg-white px-2.5 text-xs font-semibold text-[#003082] ring-1 ring-[#D4DCE6] transition-colors hover:bg-[#EEF3FA] dark:bg-[#162238] dark:text-[#93C5FD] dark:ring-[#334155]"
            >
              {copiedUrl ? <Check className="h-3.5 w-3.5 text-[#0D9488]" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedUrl ? (lang === 'nl' ? 'Gekopieerd' : 'Copied') : (lang === 'nl' ? 'Link' : 'Link')}</span>
            </button>
          </div>

          {/* Primary & Secondary Actions */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopyMessage}
              data-testid="copy-challenge-invite-btn"
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#003082] px-4 text-sm font-bold text-white transition-colors hover:bg-[#002366] dark:bg-[#FFC917] dark:text-[#0F1B2D] dark:hover:bg-[#eab60e]"
            >
              {copiedMsg ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              <span className="whitespace-nowrap">
                {copiedMsg
                  ? lang === 'nl'
                    ? 'Uitnodiging gekopieerd!'
                    : 'Invite copied!'
                  : lang === 'nl'
                    ? 'Kopieer uitnodiging'
                    : 'Copy Invite Message'}
              </span>
            </button>

            {nativeShareAvailable && (
              <button
                type="button"
                onClick={handleNativeShare}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#D4DCE6] bg-white px-4 text-sm font-semibold text-[#003082] transition-colors hover:bg-[#EEF3FA] dark:border-[#334155] dark:bg-[#162238] dark:text-[#93C5FD]"
              >
                {sharedNative ? <Check className="h-4 w-4 text-[#0D9488]" /> : <Share2 className="h-4 w-4" />}
                <span className="whitespace-nowrap">{lang === 'nl' ? 'Deel' : 'Share'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                void downloadClassroomQrPng(payload);
              }}
              data-testid="download-qr-png-btn"
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#D4DCE6] bg-white px-4 text-sm font-semibold text-[#003082] transition-colors hover:bg-[#EEF3FA] dark:border-[#334155] dark:bg-[#162238] dark:text-[#93C5FD]"
            >
              <Download className="h-4 w-4" />
              <span className="whitespace-nowrap">{lang === 'nl' ? 'QR PNG' : 'QR PNG'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
