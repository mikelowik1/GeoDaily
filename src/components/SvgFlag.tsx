import React, { useState } from 'react';

interface SvgFlagProps {
  iso2: string;
  className?: string;
  title?: string;
}

/**
 * Renders the crisp official 3:2 vector SVG flag for any of the 197 sovereign nations
 * from local static assets (/flags/{ISO2}.svg) for 100% offline PWA reliability.
 */
export const SvgFlag: React.FC<SvgFlagProps> = ({ iso2, className = 'w-full h-full', title }) => {
  const code = iso2.toUpperCase();
  const [failedCode, setFailedCode] = useState<string | null>(null);

  if (failedCode === code) {
    return (
      <div
        role="img"
        aria-label={title ?? `Flag ${code}`}
        className={`flex items-center justify-center bg-[#E2E8F0] font-mono text-xs font-bold text-[#334155] dark:bg-[#1E293B] dark:text-[#CBD5E1] ${className}`}
      >
        {code}
      </div>
    );
  }

  return (
    <img
      src={`/flags/${code}.svg`}
      alt={title ?? `Flag ${code}`}
      draggable={false}
      decoding="async"
      onError={() => setFailedCode(code)}
      className={`block object-cover select-none ${className}`}
    />
  );
};
