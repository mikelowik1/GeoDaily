import React from 'react';
import { AppView } from '../types';

interface HeaderProps {
  activeView: AppView;
  todayDayNumber: number;
  todayPlayed: boolean;
  hasDailyInProgress: boolean;
  isGameActive: boolean;
  onNavigate: (view: AppView) => void;
  onStartDaily: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeView,
  todayDayNumber,
  todayPlayed,
  hasDailyInProgress,
  isGameActive,
  onNavigate,
  onStartDaily,
}) => {
  const navItems: { id: AppView; label: string; shortLabel?: string }[] = [
    { id: 'home', label: 'Start' },
    { id: 'archive', label: 'Archief' },
    { id: 'stats', label: 'Statistieken', shortLabel: 'Stats' },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#DDE4EE] bg-white/95 backdrop-blur-sm dark:border-[#243454] dark:bg-[#0D1526]/95">
      <div className="h-1.5 w-full bg-[#FFC917]" aria-hidden="true" />
      <div className="mx-auto flex max-w-[1160px] items-center justify-between gap-2 px-3 py-3 sm:gap-8 sm:px-6 sm:py-3.5">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="font-display flex shrink-0 items-center gap-2 text-lg font-extrabold tracking-tight text-[#003082] whitespace-nowrap transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#003082] sm:gap-2.5 sm:text-xl dark:text-white dark:focus-visible:outline-[#FFC917]"
        >
          <svg
            width="26"
            height="18"
            viewBox="0 0 36 24"
            fill="none"
            aria-hidden="true"
            className="shrink-0 sm:h-5 sm:w-7"
          >
            <rect width="36" height="24" rx="5" fill="#FFC917" />
            <path
              d="M5 13.5h11.5l3.5-5.5h10.5l-3.5 5.5H31v3H19.5L16 22H5.5L9 16.5H5v-3z"
              fill="#003082"
              transform="translate(0 -3)"
            />
          </svg>
          <span>Spoor-dle</span>
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav aria-label="Hoofdnavigatie" className="flex items-center gap-3 sm:gap-7">
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#003082] sm:text-sm dark:focus-visible:outline-[#FFC917] ${
                  isActive
                    ? 'font-semibold text-[#003082] dark:text-[#FFC917]'
                    : 'text-[#4B5D7A] hover:text-[#003082] dark:text-[#9BB0D1] dark:hover:text-white'
                }`}
              >
                {item.shortLabel ? (
                  <>
                    <span className="sm:hidden">{item.shortLabel}</span>
                    <span className="hidden sm:inline">{item.label}</span>
                  </>
                ) : (
                  item.label
                )}
                {isActive && (
                  <span
                    className="absolute inset-x-0 -bottom-[13px] h-0.5 bg-[#003082] sm:-bottom-[15px] dark:bg-[#FFC917]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary CTA */}
        <div className="shrink-0">
          {isGameActive && activeView !== 'game' ? (
            <button
              type="button"
              onClick={() => onNavigate('game')}
              className="rounded-lg bg-[#003082] px-3 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#002363] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003082] sm:px-4 sm:text-sm dark:bg-[#FFC917] dark:text-[#003082] dark:hover:bg-[#f0bc0f]"
            >
              Hervat rit
            </button>
          ) : (
            <button
              type="button"
              onClick={onStartDaily}
              className="rounded-lg bg-[#FFC917] px-3 py-2 text-xs font-bold text-[#003082] whitespace-nowrap shrink-0 transition-colors hover:bg-[#eab60e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003082] sm:px-4 sm:text-sm"
            >
              <span className="sm:hidden">
                {hasDailyInProgress ? 'Hervat' : `Dag #${todayDayNumber}`}
              </span>
              <span className="hidden sm:inline">
                {todayPlayed
                  ? `Dag #${todayDayNumber} bekijken`
                  : hasDailyInProgress
                    ? `Hervat Dag #${todayDayNumber}`
                    : `Speel Dag #${todayDayNumber}`}
              </span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
