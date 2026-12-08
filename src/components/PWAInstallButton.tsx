import React, { useState } from 'react';
import { Download, X } from 'lucide-react';
import { Lang } from '../data/i18n';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  lang: Lang;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ lang }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        data-testid="pwa-install-btn"
        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#003082] px-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#002366] whitespace-nowrap dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{lang === 'nl' ? 'Installeer App' : 'Install App'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          data-testid="pwa-install-btn"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-white px-2.5 text-xs font-medium text-[#334155] transition-colors hover:bg-[#F1F4F8] whitespace-nowrap dark:border-[#24324A] dark:bg-[#131E31] dark:text-[#E2E8F0] dark:hover:bg-[#1C2A42]"
        >
          <Download className="h-3.5 w-3.5 text-[#003082] dark:text-[#60A5FA]" aria-hidden="true" />
          <span>{lang === 'nl' ? 'Zet op beginscherm' : 'Install on iOS'}</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={lang === 'nl' ? 'Installeer op iPhone of iPad' : 'Install on iPhone or iPad'}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1B2D]/55 p-4"
          >
            <div className="w-full max-w-sm rounded-2xl border border-[#D4DCE6] bg-white p-6 shadow-xl dark:border-[#24324A] dark:bg-[#131E31]">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-display text-lg font-bold text-[#0F1B2D] dark:text-[#F1F5F9]">
                  {lang === 'nl' ? 'Installeer op iPhone / iPad' : 'Install on iPhone / iPad'}
                </h3>
                <button
                  type="button"
                  aria-label={lang === 'nl' ? 'Sluiten' : 'Close'}
                  onClick={() => setShowIOSGuide(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[#526075] hover:bg-[#F1F4F8] dark:text-[#94A3B8] dark:hover:bg-[#1C2A42]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="space-y-2 text-sm text-[#334155] dark:text-[#CBD5E1]">
                <li>
                  {lang === 'nl' ? (
                    <>
                      1. Tik op de <strong>Deel</strong>-knop onderin Safari.
                    </>
                  ) : (
                    <>
                      1. Tap the <strong>Share</strong> button in Safari’s toolbar.
                    </>
                  )}
                </li>
                <li>
                  {lang === 'nl' ? (
                    <>
                      2. Kies <strong>Zet op beginscherm</strong> en tik op <strong>Voeg toe</strong>.
                    </>
                  ) : (
                    <>
                      2. Scroll down and tap <strong>Add to Home Screen</strong>.
                    </>
                  )}
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 h-10 w-full rounded-lg bg-[#003082] text-sm font-semibold text-white hover:bg-[#002366] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
              >
                {lang === 'nl' ? 'Sluiten' : 'Close'}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
