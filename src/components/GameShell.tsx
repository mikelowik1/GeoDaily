import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookOpen,
  Check,
  Copy,
  Download,
  Flame,
  Image as ImageIcon,
  Lightbulb,
  MessageCircle,
  QrCode,
  RefreshCw,
  Share2,
  Swords,
  X,
} from 'lucide-react';
import { GameMeta, Lang, UI_TEXT, getGameName } from '../data/i18n';
import { getGameDidYouKnow } from '../data/geoFacts';
import {
  buildChallengeInviteMessage,
  buildStaticChallengeUrl,
} from '../engine/multiplayerTypes';
import { useGameHotkeys } from '../hooks/useGameHotkeys';
import {
  VisualScoreCardOptions,
  canCopyImageToClipboard,
  copyScoreCardPngToClipboard,
  downloadOrShareScoreCardPng,
} from '../utils/scoreCardPng';
import {
  appendShareUrlIfMissing,
  buildWhatsAppShareUrl,
  canNativeShareText,
  copyTextToClipboard,
  getGameShareUrl,
  shareTextNatively,
} from '../utils/shareUtils';
import { ChallengeShareModal, ChallengeShareModalPayload } from './ChallengeShareModal';
import { GameLandingGuide } from './GameLandingGuide';
import { useGameSessionContext } from './GameSessionContext';

export interface GameResultSummary {
  score: number;
  maxScore: number;
  headline: string;
  subline: string;
  shareText: string;
  emojiPreviewRows: string[];
  details?: Array<{ label: string; value: string }>;
  didYouKnow?: string;
}

interface GameShellProps {
  meta: GameMeta;
  lang: Lang;
  modeLabel: string;
  onBack: () => void;
  children: React.ReactNode;
  result?: GameResultSummary | null;
  onPlayNewSeed?: () => void;
  onNextGauntlet?: () => void;
  gauntletProgress?: { current: number; total: number; label?: string; nextLabel?: string } | null;
  statsSummary?: { played: number; avgScore: number; bestScore: number };
  hardMode?: boolean;
  hardModeLocked?: boolean;
  onToggleHardMode?: () => void;
}

export const GameShell: React.FC<GameShellProps> = ({
  meta,
  lang,
  modeLabel,
  onBack,
  children,
  result,
  onPlayNewSeed,
  onNextGauntlet,
  gauntletProgress,
  statsSummary,
  hardMode = false,
  hardModeLocked = false,
  onToggleHardMode,
}) => {
  const t = UI_TEXT[lang];
  const sessionCtx = useGameSessionContext();
  const [showRules, setShowRules] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [copied, setCopied] = useState(false);
  const [sharedNative, setSharedNative] = useState(false);
  const [savedPng, setSavedPng] = useState(false);
  const [copiedPng, setCopiedPng] = useState(false);
  const [challengeModalPayload, setChallengeModalPayload] =
    useState<ChallengeShareModalPayload | null>(null);
  const resultRef = useRef<HTMLElement>(null);
  const prevHasResultRef = useRef(false);

  const hasResult = Boolean(result);
  useEffect(() => {
    if (hasResult && !prevHasResultRef.current) {
      const timer = window.setTimeout(() => {
        resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 120);
      prevHasResultRef.current = true;
      return () => window.clearTimeout(timer);
    }
    if (!hasResult) {
      prevHasResultRef.current = false;
    }
  }, [hasResult]);

  useGameHotkeys({
    enabled: showRules || showStats,
    onEscape: () => {
      setShowRules(false);
      setShowStats(false);
    },
  });

  const fullShareText = result ? appendShareUrlIfMissing(result.shareText, meta.id) : '';
  const nativeShareAvailable = canNativeShareText();
  const clipboardImageSupported = canCopyImageToClipboard();
  const canCreateInlineChallenge = Boolean(
    result && sessionCtx && !sessionCtx.isFriendChallenge
  );

  const buildPngOptions = (): VisualScoreCardOptions | null => {
    if (!result) return null;
    const pct =
      result.maxScore > 0 ? Math.min(100, Math.round((result.score / result.maxScore) * 100)) : 0;
    const modeTag = modeLabel.split('·')[0]?.trim().toUpperCase() || 'DAILY';
    const spoilerFreeBadge = hardMode
      ? lang === 'nl'
        ? 'MOEILIJK'
        : 'HARD MODE'
      : pct === 100
        ? 'PERFECT 100%'
        : modeTag;

    return {
      title: getGameName(meta, lang),
      subtitle: modeLabel,
      badge: spoilerFreeBadge,
      score: result.score,
      maxScore: result.maxScore,
      rows: result.emojiPreviewRows,
      accentColor: hardMode ? '#F97316' : meta.category === 'netherlands' ? '#FFC917' : '#0D9488',
      footerUrl: getGameShareUrl(meta.id),
      playerName: sessionCtx?.playerName,
      streak: sessionCtx?.streak,
      lang,
    };
  };

  const handleCopy = async () => {
    if (!result) return;
    const ok = await copyTextToClipboard(fullShareText);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleNativeShare = async () => {
    if (!result) return;
    const status = await shareTextNatively({
      title: `${getGameName(meta, lang)} · dailyglobe.nl`,
      text: fullShareText,
    });
    if (status === 'shared') {
      setSharedNative(true);
      setTimeout(() => setSharedNative(false), 2000);
    } else if (status === 'unsupported') {
      await handleCopy();
    }
  };

  const handleSavePng = async () => {
    const opts = buildPngOptions();
    if (!opts) return;
    const status = await downloadOrShareScoreCardPng(opts, `dailyglobe-${meta.id}.png`);
    if (status === 'shared' || status === 'downloaded') {
      setSavedPng(true);
      setTimeout(() => setSavedPng(false), 2200);
    }
  };

  const handleCopyPng = async () => {
    const opts = buildPngOptions();
    if (!opts) return;
    const status = await copyScoreCardPngToClipboard(opts);
    if (status === 'copied') {
      setCopiedPng(true);
      setTimeout(() => setCopiedPng(false), 2200);
    } else {
      await handleSavePng();
    }
  };

  const handleOpenChallengeModal = (defaultClassroomMode = false) => {
    if (!result || !sessionCtx) return;
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://dailyglobe.nl';
    const challengeUrl = buildStaticChallengeUrl(
      {
        v: 3,
        seed: sessionCtx.seed,
        gameSelection: meta.id,
        roundCount: 1,
        region: sessionCtx.region,
        hardMode: hardMode || undefined,
        exactSeed: true,
        hostName: sessionCtx.playerName,
        hostColor: sessionCtx.avatarColor,
        hostScore: result.score,
        hostMaxScore: result.maxScore,
        hostRoundScores: [result.score],
      },
      origin
    );
    const locale = lang === 'nl' ? 'nl-NL' : 'en-US';
    const gameTitle = getGameName(meta, lang);
    const inviteMessage = buildChallengeInviteMessage({
      title: gameTitle,
      shareUrl: challengeUrl,
      lang,
      score: result.score,
      maxScore: result.maxScore,
      hardMode,
    });

    setChallengeModalPayload({
      title: gameTitle,
      subtitle: modeLabel,
      shareUrl: challengeUrl,
      inviteMessage,
      lang,
      hardMode,
      scoreLabel: `${sessionCtx.playerName}: ${result.score.toLocaleString(locale)} / ${result.maxScore.toLocaleString(locale)} ${lang === 'nl' ? 'pt' : 'pts'}`,
      defaultClassroomMode,
    });
  };

  return (
    <div className="mx-auto w-full max-w-[1140px] px-4 pb-14 pt-4 sm:px-6 sm:pt-6">
      {/* Unified Game Shell Top Bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E7EE] pb-4 dark:border-[#243248]">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-lg border border-[#D4DCE6] bg-white px-3 text-sm font-medium text-[#0F1B2D] transition-colors hover:bg-[#F1F4F8] sm:h-10 sm:min-h-[40px] sm:px-3.5 dark:border-[#243248] dark:bg-[#111B2E] dark:text-[#E2E8F0] dark:hover:bg-[#162238]"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden whitespace-nowrap sm:inline">{t.backToHub}</span>
          </button>
          <div className="min-w-0">
            <h1 className="truncate font-display text-lg font-bold tracking-tight text-[#0F1B2D] sm:text-2xl dark:text-[#F1F5F9]">
              {getGameName(meta, lang)}
            </h1>
            <p className="truncate text-xs text-[#526075] dark:text-[#94A3B8]">
              {modeLabel}
              {gauntletProgress && gauntletProgress.total > 0
                ? ` · ${
                    gauntletProgress.label && modeLabel.includes(gauntletProgress.label)
                      ? lang === 'nl'
                        ? 'Spel'
                        : 'Game'
                      : (gauntletProgress.label ?? (lang === 'nl' ? 'Marathon' : 'Gauntlet'))
                  } ${gauntletProgress.current}/${gauntletProgress.total}`
                : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onToggleHardMode && (
            <button
              type="button"
              disabled={hardModeLocked}
              onClick={onToggleHardMode}
              title={
                hardModeLocked
                  ? lang === 'nl'
                    ? 'Moeilijke modus kan alleen vóór je eerste zet worden gewisseld'
                    : 'Hard Mode can only be toggled before your first move'
                  : lang === 'nl'
                    ? 'Moeilijke modus: geen hints, geen hulplijnen of gedraaide omtrek (+25% XP)'
                    : 'Hard Mode: no hints, blind maps, or rotated outlines (+25% XP)'
              }
              aria-pressed={hardMode}
              data-testid="gameshell-hardmode-toggle"
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 sm:h-10 sm:min-h-[40px] sm:px-3.5 sm:text-sm ${
                hardMode
                  ? 'border-[#DC2626] bg-[#FEF2F2] text-[#B91C1C] dark:border-[#F97316] dark:bg-[#2A150E] dark:text-[#FDBA74]'
                  : 'border-[#D4DCE6] bg-white text-[#0F1B2D] hover:bg-[#F1F4F8] dark:border-[#243248] dark:bg-[#111B2E] dark:text-[#E2E8F0] dark:hover:bg-[#162238]'
              }`}
            >
              <Flame
                className={`h-4 w-4 ${hardMode ? 'text-[#DC2626] dark:text-[#F97316]' : 'text-[#64748B] dark:text-[#94A3B8]'}`}
                aria-hidden="true"
              />
              <span className="whitespace-nowrap">
                {hardMode
                  ? lang === 'nl'
                    ? 'Moeilijk'
                    : 'Hard'
                  : lang === 'nl'
                    ? 'Normaal'
                    : 'Standard'}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowRules(true)}
            aria-label={t.rules}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-white px-3 text-sm font-medium text-[#0F1B2D] transition-colors hover:bg-[#F1F4F8] sm:h-10 sm:min-h-[40px] sm:px-3.5 dark:border-[#243248] dark:bg-[#111B2E] dark:text-[#E2E8F0] dark:hover:bg-[#162238]"
          >
            <BookOpen className="h-4 w-4 text-[#003082] dark:text-[#FFC917]" aria-hidden="true" />
            <span className="hidden whitespace-nowrap sm:inline">{t.rules}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowStats(true)}
            aria-label={t.stats}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-white px-3 text-sm font-medium text-[#0F1B2D] transition-colors hover:bg-[#F1F4F8] sm:h-10 sm:min-h-[40px] sm:px-3.5 dark:border-[#243248] dark:bg-[#111B2E] dark:text-[#E2E8F0] dark:hover:bg-[#162238]"
          >
            <BarChart3 className="h-4 w-4 text-[#003082] dark:text-[#FFC917]" aria-hidden="true" />
            <span className="hidden whitespace-nowrap sm:inline">{t.stats}</span>
          </button>
        </div>
      </div>

      {/* Active Play Area */}
      <div className="w-full">{children}</div>

      {/* Results Sheet */}
      {result && (
        <section
          ref={resultRef}
          aria-label="Game Results"
          className="mt-8 scroll-mt-24 rounded-2xl border border-[#D4DCE6] bg-white p-5 shadow-sm sm:p-8 dark:border-[#243248] dark:bg-[#111B2E]"
        >
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-start">
            <div className="space-y-2">
              <p className="text-xs font-medium text-[#526075] dark:text-[#94A3B8]">
                {getGameName(meta, lang)} · {modeLabel}
                {hardMode ? (lang === 'nl' ? ' · Moeilijke modus' : ' · Hard Mode') : ''}
              </p>
              <h2 className="font-display text-2xl font-bold text-[#0F1B2D] sm:text-3xl dark:text-[#F1F5F9]">
                {result.headline}
              </h2>
              <p className="text-sm text-[#526075] dark:text-[#94A3B8]">{result.subline}</p>

              <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2 pt-3">
                <div>
                  <span className="block text-xs text-[#64748B] dark:text-[#94A3B8]">Score</span>
                  <span className="font-mono text-3xl font-semibold text-[#003082] tabular-nums dark:text-[#FFC917]">
                    {result.score}
                  </span>
                  <span className="ml-1 font-mono text-sm text-[#64748B] tabular-nums dark:text-[#94A3B8]">
                    / {result.maxScore}
                  </span>
                </div>
                {result.details?.map((d) => (
                  <div key={d.label}>
                    <span className="block text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {d.label}
                    </span>
                    <span className="font-mono text-base font-semibold text-[#0F1B2D] tabular-nums dark:text-[#F1F5F9]">
                      {d.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Spoiler-free Emoji Grid Preview */}
            <div className="rounded-xl border border-[#E2E7EE] bg-[#F7F8FA] px-5 py-4 font-mono text-sm leading-relaxed text-[#0F1B2D] dark:border-[#243248] dark:bg-[#0D1627] dark:text-[#E2E8F0]">
              <div className="mb-1.5 text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                {lang === 'nl' ? 'Deelbare WhatsApp-scorekaart' : 'WhatsApp-ready score card'}
              </div>
              {result.emojiPreviewRows.map((row, idx) => (
                <div key={idx}>{row}</div>
              ))}
              <div className="mt-1.5 truncate text-[11px] text-[#003082] dark:text-[#93C5FD]">
                {getGameShareUrl(meta.id)}
              </div>
            </div>
          </div>

          {/* Wist je dat? Geography Context Fact */}
          <div
            data-testid="did-you-know-card"
            className="mt-5 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-4 dark:border-[#243248] dark:bg-[#0D1627]"
          >
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#003082] dark:text-[#93C5FD]">
              <Lightbulb className="h-3.5 w-3.5 text-[#D97706] dark:text-[#FFC917]" aria-hidden="true" />
              <span>{lang === 'nl' ? 'Wist je dat?' : 'Did you know?'}</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#334155] dark:text-[#CBD5E1]">
              {result.didYouKnow || getGameDidYouKnow(meta.id, modeLabel, lang)}
            </p>
          </div>

          {/* Primary Sharing & Challenge Actions */}
          <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-[#E2E7EE] pt-5 dark:border-[#243248]">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#003082] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#002366] sm:px-5 dark:bg-[#FFC917] dark:text-[#0F1B2D] dark:hover:bg-[#eab60e]"
            >
              {copied ? (
                <Check className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4" aria-hidden="true" />
              )}
              <span className="whitespace-nowrap">{copied ? t.copied : t.shareResult}</span>
            </button>

            <a
              href={buildWhatsAppShareUrl(fullShareText)}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="whatsapp-share-btn"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#15803D] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#166534] dark:bg-[#16A34A] dark:hover:bg-[#15803D]"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span className="whitespace-nowrap">WhatsApp</span>
            </a>

            {canCreateInlineChallenge && (
              <>
                <button
                  type="button"
                  onClick={() => handleOpenChallengeModal(false)}
                  data-testid="inline-challenge-friend-btn"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#003082] bg-[#EEF3FA] px-4 text-sm font-semibold text-[#003082] transition-colors hover:bg-[#DCE7F7] dark:border-[#60A5FA]/60 dark:bg-[#1E3A5F]/50 dark:text-[#93C5FD] dark:hover:bg-[#1E3A5F]"
                >
                  <Swords className="h-4 w-4" aria-hidden="true" />
                  <span className="whitespace-nowrap">
                    {lang === 'nl' ? 'Daag vriend uit' : 'Challenge Friend'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenChallengeModal(true)}
                  data-testid="inline-challenge-qr-btn"
                  aria-label={lang === 'nl' ? 'Toon QR-code voor uitdaging' : 'Show challenge QR code'}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-white px-3.5 text-sm font-semibold text-[#0F1B2D] transition-colors hover:bg-[#F1F4F8] dark:border-[#334155] dark:bg-[#162238] dark:text-[#E2E8F0] dark:hover:bg-[#1E2E4A]"
                >
                  <QrCode className="h-4 w-4 text-[#003082] dark:text-[#FFC917]" aria-hidden="true" />
                  <span className="whitespace-nowrap">QR</span>
                </button>
              </>
            )}

            {nativeShareAvailable && (
              <button
                type="button"
                onClick={handleNativeShare}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#D4DCE6] bg-white px-4 text-sm font-semibold text-[#003082] transition-colors hover:bg-[#EEF3FA] dark:border-[#334155] dark:bg-[#162238] dark:text-[#93C5FD] dark:hover:bg-[#1E2E4A]"
              >
                {sharedNative ? (
                  <Check className="h-4 w-4 text-[#0D9488]" aria-hidden="true" />
                ) : (
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                )}
                <span className="whitespace-nowrap">
                  {sharedNative
                    ? lang === 'nl'
                      ? 'Gedeeld!'
                      : 'Shared!'
                    : lang === 'nl'
                      ? 'Deel direct'
                      : 'Share'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={handleSavePng}
              data-testid="save-png-card-btn"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#D4DCE6] bg-white px-4 text-sm font-semibold text-[#003082] transition-colors hover:bg-[#EEF3FA] dark:border-[#334155] dark:bg-[#162238] dark:text-[#93C5FD] dark:hover:bg-[#1E2E4A]"
            >
              {savedPng ? (
                <Check className="h-4 w-4 text-[#0D9488]" aria-hidden="true" />
              ) : (
                <Download className="h-4 w-4" aria-hidden="true" />
              )}
              <span className="whitespace-nowrap">
                {savedPng
                  ? lang === 'nl'
                    ? 'PNG opgeslagen!'
                    : 'PNG saved!'
                  : lang === 'nl'
                    ? 'Deel als PNG'
                    : 'Save PNG'}
              </span>
            </button>

            {clipboardImageSupported && !nativeShareAvailable && (
              <button
                type="button"
                onClick={handleCopyPng}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#D4DCE6] bg-white px-4 text-sm font-semibold text-[#003082] transition-colors hover:bg-[#EEF3FA] dark:border-[#334155] dark:bg-[#162238] dark:text-[#93C5FD] dark:hover:bg-[#1E2E4A]"
              >
                {copiedPng ? (
                  <Check className="h-4 w-4 text-[#0D9488]" aria-hidden="true" />
                ) : (
                  <ImageIcon className="h-4 w-4" aria-hidden="true" />
                )}
                <span className="whitespace-nowrap">
                  {copiedPng
                    ? lang === 'nl'
                      ? 'Kaart gekopieerd!'
                      : 'Card copied!'
                    : lang === 'nl'
                      ? 'Kopieer afbeelding'
                      : 'Copy Image'}
                </span>
              </button>
            )}

            {onNextGauntlet && (
              <button
                type="button"
                onClick={onNextGauntlet}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#F5B700] px-5 text-sm font-semibold text-[#0F1B2D] transition-colors hover:bg-[#E0A700]"
              >
                <span className="whitespace-nowrap">
                  {gauntletProgress?.nextLabel ??
                    (gauntletProgress && gauntletProgress.current >= gauntletProgress.total
                      ? t.finishGame
                      : t.nextGauntlet)}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}

            {onPlayNewSeed && (
              <button
                type="button"
                onClick={onPlayNewSeed}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#D4DCE6] bg-white px-4 text-sm font-medium text-[#0F1B2D] transition-colors hover:bg-[#F1F4F8] dark:border-[#243248] dark:bg-[#162238] dark:text-[#E2E8F0] dark:hover:bg-[#1E2E4A]"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span className="whitespace-nowrap">{t.playAgain}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onBack}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#D4DCE6] bg-white px-4 text-sm font-medium text-[#0F1B2D] transition-colors hover:bg-[#F1F4F8] dark:border-[#243248] dark:bg-[#162238] dark:text-[#E2E8F0] dark:hover:bg-[#1E2E4A]"
            >
              <span className="whitespace-nowrap">{t.backToHub}</span>
            </button>
          </div>
        </section>
      )}

      {/* Indexable Editorial Game Guide (Rules, Worked Example & FAQs) */}
      {!sessionCtx?.isFriendChallenge && (
        <GameLandingGuide
          gameId={meta.id}
          lang={lang}
          onSelectGame={sessionCtx?.onSelectGame}
        />
      )}

      {/* Rules Modal */}
      {showRules && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.rules}
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowRules(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1B2D]/55 p-4 backdrop-blur-[1px]"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#D4DCE6] bg-white p-6 shadow-xl dark:border-[#243248] dark:bg-[#111B2E]">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#0F1B2D] dark:text-[#F1F5F9]">
                {getGameName(meta, lang)} · {t.rules}
              </h3>
              <button
                type="button"
                aria-label={lang === 'nl' ? 'Sluit spelregels' : 'Close rules'}
                onClick={() => setShowRules(false)}
                className="flex h-11 w-11 items-center justify-center rounded-lg text-[#526075] hover:bg-[#F1F4F8] dark:text-[#94A3B8] dark:hover:bg-[#162238]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-sm leading-relaxed text-[#334155] dark:text-[#CBD5E1]">
              {lang === 'nl' ? meta.rulesNl : meta.rulesEn}
            </p>
          </div>
        </div>
      )}

      {/* Stats Modal */}
      {showStats && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.stats}
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowStats(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1B2D]/55 p-4 backdrop-blur-[1px]"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#D4DCE6] bg-white p-6 shadow-xl dark:border-[#243248] dark:bg-[#111B2E]">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#0F1B2D] dark:text-[#F1F5F9]">
                {getGameName(meta, lang)} · {t.stats}
              </h3>
              <button
                type="button"
                aria-label={lang === 'nl' ? 'Sluit statistieken' : 'Close stats'}
                onClick={() => setShowStats(false)}
                className="flex h-11 w-11 items-center justify-center rounded-lg text-[#526075] hover:bg-[#F1F4F8] dark:text-[#94A3B8] dark:hover:bg-[#162238]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-4 border-t border-[#E2E7EE] pt-4 text-center dark:border-[#243248]">
              <div>
                <div className="font-mono text-2xl font-bold text-[#0F1B2D] tabular-nums dark:text-[#F1F5F9]">
                  {statsSummary?.played ?? 0}
                </div>
                <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {lang === 'nl' ? 'Gespeeld' : 'Played'}
                </div>
              </div>
              <div>
                <div className="font-mono text-2xl font-bold text-[#003082] tabular-nums dark:text-[#FFC917]">
                  {statsSummary?.avgScore ?? 0}
                </div>
                <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {lang === 'nl' ? 'Gemiddeld' : 'Average'}
                </div>
              </div>
              <div>
                <div className="font-mono text-2xl font-bold text-[#0D9488] tabular-nums dark:text-[#2DD4BF]">
                  {statsSummary?.bestScore ?? 0}
                </div>
                <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {lang === 'nl' ? 'Beste' : 'Best'}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Inline Friend Challenge & Classroom QR Modal */}
      <ChallengeShareModal
        payload={challengeModalPayload}
        onClose={() => setChallengeModalPayload(null)}
      />
    </div>
  );
};
