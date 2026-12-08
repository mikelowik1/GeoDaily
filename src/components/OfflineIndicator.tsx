import React from 'react';
import { WifiOff } from 'lucide-react';
import { Lang } from '../data/i18n';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface OfflineIndicatorProps {
  lang: Lang;
}

export const OfflineIndicator: React.FC<OfflineIndicatorProps> = ({ lang }) => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg border border-[#D97706]/40 bg-[#FEF3C7] px-3.5 py-2 text-xs font-semibold text-[#92400E] shadow-lg dark:border-[#F59E0B]/40 dark:bg-[#451A03] dark:text-[#FDE68A]"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>
        {lang === 'nl'
          ? 'Offline modus — dagpuzzels uit cache beschikbaar'
          : 'Offline mode — cached daily puzzles ready'}
      </span>
    </div>
  );
};
