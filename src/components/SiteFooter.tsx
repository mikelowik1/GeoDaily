import React from 'react';
import { BarChart3, Globe2, Keyboard, Sparkles, TrainFront } from 'lucide-react';
import { Lang, UI_TEXT } from '../data/i18n';

interface SiteFooterProps {
  lang: Lang;
  onNavigateSection: (section: 'hub' | 'practice' | 'archive' | 'friends') => void;
  onOpenPassport: () => void;
  onLaunchSpoordle: () => void;
  onOpenStats: () => void;
  onOpenShortcuts: () => void;
  onToggleLang: (next: Lang) => void;
}

export const SiteFooter: React.FC<SiteFooterProps> = ({
  lang,
  onNavigateSection,
  onOpenPassport,
  onLaunchSpoordle,
  onOpenStats,
  onOpenShortcuts,
  onToggleLang,
}) => {
  const t = UI_TEXT[lang];

  return (
    <footer
      data-testid="site-footer"
      className="mt-8 border-t border-[#DCE3EC] bg-white/90 text-[#526075] dark:border-[#1E293B] dark:bg-[#0F172A]/90 dark:text-[#94A3B8]"
    >
      <div className="mx-auto max-w-[1140px] px-4 py-8 sm:px-6">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-5">
            <button
              type="button"
              onClick={() => onNavigateSection('hub')}
              className="font-display text-lg font-bold tracking-tight text-[#003082] dark:text-[#93C5FD]"
            >
              {t.brand}
            </button>
            <p className="mt-2 max-w-sm text-xs leading-relaxed text-[#526075] dark:text-[#94A3B8]">
              {lang === 'nl'
                ? '20 dagelijkse aardrijkskunde- en NS-spoorspellen, een 197-landen Wereldpaspoort en deelbare uitdagingen met vrienden — gratis, snel en zonder account.'
                : '20 daily geography and Dutch NS rail games, a 197-nation World Passport, and shareable friend challenges — fast, free, and account-free.'}
            </p>
          </div>

          {/* Navigation Links */}
          <div className="lg:col-span-4">
            <h2 className="text-xs font-bold tracking-wide text-[#0F1B2D] uppercase dark:text-[#E2E8F0]">
              {lang === 'nl' ? 'Navigatie' : 'Explore'}
            </h2>
            <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateSection('hub')}
                  className="hover:text-[#003082] dark:hover:text-white"
                >
                  {t.navHub}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onLaunchSpoordle}
                  className="inline-flex items-center gap-1 hover:text-[#003082] dark:hover:text-white"
                >
                  <TrainFront className="h-3.5 w-3.5 text-[#003082] dark:text-[#FFC917]" aria-hidden="true" />
                  <span>Spoor-dle</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateSection('practice')}
                  className="hover:text-[#003082] dark:hover:text-white"
                >
                  {t.navPractice}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenPassport}
                  className="inline-flex items-center gap-1 hover:text-[#003082] dark:hover:text-white"
                >
                  <Globe2 className="h-3.5 w-3.5 text-[#0D9488] dark:text-[#5EEAD4]" aria-hidden="true" />
                  <span>{lang === 'nl' ? 'Wereldpaspoort' : 'World Passport'}</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateSection('archive')}
                  className="hover:text-[#003082] dark:hover:text-white"
                >
                  {t.navArchive}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateSection('friends')}
                  className="inline-flex items-center gap-1 hover:text-[#003082] dark:hover:text-white"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#D97706] dark:text-[#FFC917]" aria-hidden="true" />
                  <span>{t.navFriends}</span>
                </button>
              </li>
            </ul>
          </div>

          {/* Tools & Language */}
          <div className="lg:col-span-3">
            <h2 className="text-xs font-bold tracking-wide text-[#0F1B2D] uppercase dark:text-[#E2E8F0]">
              {lang === 'nl' ? 'Hulpmiddelen' : 'Tools'}
            </h2>
            <div className="mt-3 flex flex-col items-start gap-2 text-xs">
              <button
                type="button"
                onClick={onOpenStats}
                className="inline-flex items-center gap-1.5 hover:text-[#003082] dark:hover:text-white"
              >
                <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{lang === 'nl' ? 'Statistieken & Rangen' : 'Stats & Explorer Ranks'}</span>
              </button>
              <button
                type="button"
                onClick={onOpenShortcuts}
                className="inline-flex items-center gap-1.5 hover:text-[#003082] dark:hover:text-white"
              >
                <Keyboard className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{lang === 'nl' ? 'Sneltoetsen (?)' : 'Keyboard Shortcuts (?)'}</span>
              </button>
              <div className="mt-1 inline-flex rounded-lg bg-[#E8EEF5] p-0.5 dark:bg-[#1E293B]">
                <button
                  type="button"
                  onClick={() => onToggleLang('nl')}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    lang === 'nl'
                      ? 'bg-white text-[#003082] shadow-xs dark:bg-[#0F172A] dark:text-[#93C5FD]'
                      : 'text-[#526075] hover:text-[#0F1B2D] dark:text-[#94A3B8] dark:hover:text-white'
                  }`}
                >
                  NL
                </button>
                <button
                  type="button"
                  onClick={() => onToggleLang('en')}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    lang === 'en'
                      ? 'bg-white text-[#003082] shadow-xs dark:bg-[#0F172A] dark:text-[#93C5FD]'
                      : 'text-[#526075] hover:text-[#0F1B2D] dark:text-[#94A3B8] dark:hover:text-white'
                  }`}
                >
                  EN
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[#EDF1F6] pt-4 text-[11px] text-[#64748B] dark:border-[#1E293B] dark:text-[#64748B]">
          <span>
            {lang === 'nl'
              ? 'Elke dag om 00:00 nieuwe puzzels · Voortgang wordt lokaal opgeslagen'
              : 'Fresh daily puzzles at 00:00 · Progress saved locally in your browser'}
          </span>
          <span className="font-mono">dailyglobe.nl</span>
        </div>
      </div>
    </footer>
  );
};
