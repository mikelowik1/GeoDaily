import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Eye,
  Flame,
  Keyboard,
  Moon,
  Settings,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { UI_TEXT } from '../data/i18n';
import { UserPrefs } from '../utils/storage';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderSettingsMenuProps {
  prefs: UserPrefs;
  onUpdatePrefs: (patch: Partial<UserPrefs>) => void;
  onOpenShortcuts: () => void;
  onOpenTransfer?: () => void;
}

export const HeaderSettingsMenu: React.FC<HeaderSettingsMenuProps> = ({
  prefs,
  onUpdatePrefs,
  onOpenShortcuts,
  onOpenTransfer,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const t = UI_TEXT[prefs.lang];
  const isDark = prefs.theme === 'dark';

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const activeDotCount =
    (prefs.colorblind ? 1 : 0) + (prefs.hardMode ? 1 : 0) + (!prefs.soundEnabled ? 1 : 0);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        data-testid="header-settings-btn"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={prefs.lang === 'nl' ? 'Instellingen en voorkeuren' : 'Settings and preferences'}
        title={prefs.lang === 'nl' ? 'Instellingen' : 'Settings'}
        onClick={() => setOpen((prev) => !prev)}
        className={`relative inline-flex h-10 w-10 items-center justify-center rounded-lg border transition-colors ${
          open
            ? 'border-[#003082] bg-[#EEF3FA] text-[#003082] dark:border-[#FFC917] dark:bg-[#1E293B] dark:text-[#FFC917]'
            : 'border-[#D4DCE6] bg-white text-[#334155] hover:bg-[#F1F4F8] dark:border-[#334155] dark:bg-[#151F32] dark:text-[#E2E8F0] dark:hover:bg-[#1E293B]'
        }`}
      >
        <Settings className="h-4 w-4" aria-hidden="true" />
        {activeDotCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#F5B700] ring-2 ring-white dark:ring-[#151F32]"
          />
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={prefs.lang === 'nl' ? 'Voorkeuren' : 'Preferences'}
          data-testid="header-settings-popover"
          className="absolute right-0 top-12 z-50 w-72 rounded-2xl border border-[#D4DCE6] bg-white p-4 shadow-xl sm:w-80 dark:border-[#243247] dark:bg-[#111B2E]"
        >
          <div className="mb-3 flex items-center justify-between border-b border-[#EDF1F6] pb-2.5 dark:border-[#1E293B]">
            <h2 className="font-display text-sm font-bold text-[#0F1B2D] dark:text-white">
              {prefs.lang === 'nl' ? 'Instellingen' : 'Settings'}
            </h2>
            <button
              type="button"
              aria-label={prefs.lang === 'nl' ? 'Sluit instellingen' : 'Close settings'}
              onClick={() => setOpen(false)}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F1F4F8] dark:text-[#94A3B8] dark:hover:bg-[#1E293B]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="space-y-3 text-xs">
            {/* Language */}
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-[#334155] dark:text-[#CBD5E1]">
                {prefs.lang === 'nl' ? 'Taal' : 'Language'}
              </span>
              <div className="inline-flex rounded-lg bg-[#E8EEF5] p-0.5 dark:bg-[#1E293B]">
                <button
                  type="button"
                  onClick={() => onUpdatePrefs({ lang: 'nl' })}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                    prefs.lang === 'nl'
                      ? 'bg-white text-[#003082] shadow-xs dark:bg-[#0F172A] dark:text-[#93C5FD]'
                      : 'text-[#526075] hover:text-[#0F1B2D] dark:text-[#94A3B8] dark:hover:text-white'
                  }`}
                >
                  Nederlands
                </button>
                <button
                  type="button"
                  onClick={() => onUpdatePrefs({ lang: 'en' })}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                    prefs.lang === 'en'
                      ? 'bg-white text-[#003082] shadow-xs dark:bg-[#0F172A] dark:text-[#93C5FD]'
                      : 'text-[#526075] hover:text-[#0F1B2D] dark:text-[#94A3B8] dark:hover:text-white'
                  }`}
                >
                  English
                </button>
              </div>
            </div>

            {/* Theme */}
            <button
              type="button"
              aria-pressed={isDark}
              onClick={() => onUpdatePrefs({ theme: isDark ? 'light' : 'dark' })}
              className="flex w-full items-center justify-between rounded-xl border border-[#E2E7EE] bg-[#F8FAFC] px-3 py-2.5 text-left transition-colors hover:border-[#003082] dark:border-[#1E293B] dark:bg-[#0D1627] dark:hover:border-[#60A5FA]"
            >
              <span className="flex items-center gap-2 font-medium text-[#0F1B2D] dark:text-[#F1F5F9]">
                {isDark ? (
                  <Sun className="h-4 w-4 text-[#FBBF24]" aria-hidden="true" />
                ) : (
                  <Moon className="h-4 w-4 text-[#003082]" aria-hidden="true" />
                )}
                <span>{isDark ? t.darkMode : t.lightMode}</span>
              </span>
              <span className="font-mono text-[11px] font-semibold text-[#526075] dark:text-[#94A3B8]">
                {isDark
                  ? prefs.lang === 'nl'
                    ? 'Aan'
                    : 'On'
                  : prefs.lang === 'nl'
                    ? 'Licht'
                    : 'Light'}
              </span>
            </button>

            {/* Sound FX */}
            <button
              type="button"
              aria-pressed={prefs.soundEnabled}
              onClick={() => onUpdatePrefs({ soundEnabled: !prefs.soundEnabled })}
              className="flex w-full items-center justify-between rounded-xl border border-[#E2E7EE] bg-[#F8FAFC] px-3 py-2.5 text-left transition-colors hover:border-[#003082] dark:border-[#1E293B] dark:bg-[#0D1627] dark:hover:border-[#60A5FA]"
            >
              <span className="flex items-center gap-2 font-medium text-[#0F1B2D] dark:text-[#F1F5F9]">
                {prefs.soundEnabled ? (
                  <Volume2 className="h-4 w-4 text-[#003082] dark:text-[#93C5FD]" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-4 w-4 text-[#94A3B8]" aria-hidden="true" />
                )}
                <span>{t.soundFx}</span>
              </span>
              <span
                className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-bold ${
                  prefs.soundEnabled
                    ? 'bg-[#EEF3FA] text-[#003082] dark:bg-[#1E3A5F] dark:text-[#93C5FD]'
                    : 'bg-[#E2E8F0] text-[#64748B] dark:bg-[#1E293B] dark:text-[#94A3B8]'
                }`}
              >
                {prefs.soundEnabled
                  ? prefs.lang === 'nl'
                    ? 'Aan'
                    : 'On'
                  : prefs.lang === 'nl'
                    ? 'Uit'
                    : 'Off'}
              </span>
            </button>

            {/* Colorblind Palette */}
            <button
              type="button"
              aria-pressed={prefs.colorblind}
              onClick={() => onUpdatePrefs({ colorblind: !prefs.colorblind })}
              className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left transition-colors ${
                prefs.colorblind
                  ? 'border-[#0072B2] bg-[#EBF5FB] dark:border-[#38BDF8] dark:bg-[#0C2540]'
                  : 'border-[#E2E7EE] bg-[#F8FAFC] hover:border-[#003082] dark:border-[#1E293B] dark:bg-[#0D1627] dark:hover:border-[#60A5FA]'
              }`}
            >
              <span className="flex items-center gap-2 font-medium text-[#0F1B2D] dark:text-[#F1F5F9]">
                <Eye
                  className={`h-4 w-4 ${prefs.colorblind ? 'text-[#0072B2] dark:text-[#7DD3FC]' : 'text-[#526075] dark:text-[#94A3B8]'}`}
                  aria-hidden="true"
                />
                <span>{t.colorblind}</span>
              </span>
              <span
                className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-bold ${
                  prefs.colorblind
                    ? 'bg-[#0072B2] text-white dark:bg-[#38BDF8] dark:text-[#0B1220]'
                    : 'bg-[#E2E8F0] text-[#64748B] dark:bg-[#1E293B] dark:text-[#94A3B8]'
                }`}
              >
                {prefs.colorblind
                  ? prefs.lang === 'nl'
                    ? 'Aan'
                    : 'On'
                  : prefs.lang === 'nl'
                    ? 'Uit'
                    : 'Off'}
              </span>
            </button>

            {/* Default Hard Mode */}
            <button
              type="button"
              aria-pressed={Boolean(prefs.hardMode)}
              onClick={() => onUpdatePrefs({ hardMode: !prefs.hardMode })}
              className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left transition-colors ${
                prefs.hardMode
                  ? 'border-[#DC2626]/60 bg-[#FEF2F2] dark:border-[#F97316]/60 dark:bg-[#2A150E]'
                  : 'border-[#E2E7EE] bg-[#F8FAFC] hover:border-[#003082] dark:border-[#1E293B] dark:bg-[#0D1627] dark:hover:border-[#60A5FA]'
              }`}
            >
              <span className="flex items-center gap-2">
                <Flame
                  className={`h-4 w-4 ${prefs.hardMode ? 'text-[#DC2626] dark:text-[#F97316]' : 'text-[#526075] dark:text-[#94A3B8]'}`}
                  aria-hidden="true"
                />
                <span>
                  <span className="block font-medium text-[#0F1B2D] dark:text-[#F1F5F9]">
                    {prefs.lang === 'nl' ? 'Moeilijke modus' : 'Hard Mode'}
                  </span>
                  <span className="block text-[10px] text-[#64748B] dark:text-[#94A3B8]">
                    {prefs.lang === 'nl'
                      ? 'Geen hints / blinde kaart (+25% XP)'
                      : 'No hints / blind maps (+25% XP)'}
                  </span>
                </span>
              </span>
              <span
                className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-bold ${
                  prefs.hardMode
                    ? 'bg-[#DC2626] text-white dark:bg-[#F97316] dark:text-[#0B1220]'
                    : 'bg-[#E2E8F0] text-[#64748B] dark:bg-[#1E293B] dark:text-[#94A3B8]'
                }`}
              >
                {prefs.hardMode
                  ? prefs.lang === 'nl'
                    ? 'Aan'
                    : 'On'
                  : prefs.lang === 'nl'
                    ? 'Uit'
                    : 'Off'}
              </span>
            </button>

            {onOpenTransfer && (
              <button
                type="button"
                data-testid="settings-transfer-btn"
                onClick={() => {
                  setOpen(false);
                  onOpenTransfer();
                }}
                className="flex w-full items-center justify-between rounded-xl border border-[#E2E7EE] bg-[#F8FAFC] px-3 py-2.5 text-left transition-colors hover:border-[#003082] dark:border-[#1E293B] dark:bg-[#0D1627] dark:hover:border-[#60A5FA]"
              >
                <span className="flex items-center gap-2">
                  <ArrowLeftRight
                    className="h-4 w-4 text-[#003082] dark:text-[#93C5FD]"
                    aria-hidden="true"
                  />
                  <span>
                    <span className="block font-medium text-[#0F1B2D] dark:text-[#F1F5F9]">
                      {prefs.lang === 'nl' ? 'Verplaats voortgang' : 'Transfer Progress'}
                    </span>
                    <span className="block text-[10px] text-[#64748B] dark:text-[#94A3B8]">
                      {prefs.lang === 'nl'
                        ? 'Code of JSON-export (alleen in deze browser)'
                        : 'Code or JSON export (saved only in this browser)'}
                    </span>
                  </span>
                </span>
              </button>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EDF1F6] pt-2.5 dark:border-[#1E293B]">
              <button
                type="button"
                data-testid="shortcuts-help-btn"
                onClick={() => {
                  setOpen(false);
                  onOpenShortcuts();
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-white px-2.5 text-xs font-semibold text-[#334155] hover:bg-[#F1F4F8] dark:border-[#334155] dark:bg-[#151F32] dark:text-[#E2E8F0] dark:hover:bg-[#1E293B]"
              >
                <Keyboard className="h-3.5 w-3.5 text-[#003082] dark:text-[#FFC917]" aria-hidden="true" />
                <span>{prefs.lang === 'nl' ? 'Sneltoetsen (?)' : 'Shortcuts (?)'}</span>
              </button>

              <PWAInstallButton lang={prefs.lang} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
