import React, { useState, useRef, useEffect, useMemo } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import { Lang } from '../../../data/i18n';
import { STATION_ALIASES } from '../../../engine/spoordleLogic';

interface TransferAutocompleteProps {
  stations: string[];
  excludeStations?: string[];
  value: string;
  lang?: Lang;
  onChange: (val: string) => void;
  onSubmit: () => void;
  onSkip: () => void;
  transferCount: number;
}

const MAX_VISIBLE_RESULTS = 60;

export const TransferAutocomplete: React.FC<TransferAutocompleteProps> = ({
  stations,
  excludeStations = [],
  value,
  lang = 'nl',
  onChange,
  onSubmit,
  onSkip,
  transferCount,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [focusedIdx, setFocusedIdx] = useState(-1);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);

  const excludedSet = useMemo(
    () => new Set(excludeStations.map((s) => s.trim().toLowerCase())),
    [excludeStations]
  );

  const availableStations = useMemo(
    () => stations.filter((s) => !excludedSet.has(s.trim().toLowerCase())),
    [stations, excludedSet]
  );

  const filtered = useMemo(() => {
    const query = value.trim().toLowerCase();
    if (!query) return availableStations;

    const startsWith: string[] = [];
    const contains: string[] = [];
    const aliasMatch: string[] = [];

    for (const s of availableStations) {
      const lower = s.toLowerCase();
      if (lower.startsWith(query)) {
        startsWith.push(s);
      } else if (lower.includes(query)) {
        contains.push(s);
      } else {
        const aliases = STATION_ALIASES[lower];
        if (aliases && aliases.some((a) => a.includes(query))) {
          aliasMatch.push(s);
        }
      }
    }
    return [...startsWith, ...aliasMatch, ...contains];
  }, [availableStations, value]);

  const visibleItems = useMemo(() => filtered.slice(0, MAX_VISIBLE_RESULTS), [filtered]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (focusedIdx >= 0 && listRef.current) {
      const el = listRef.current.children[focusedIdx] as HTMLElement | undefined;
      el?.scrollIntoView({ block: 'nearest' });
    }
  }, [focusedIdx]);

  const selectStation = (station: string) => {
    onChange(station);
    setIsOpen(false);
    setFocusedIdx(-1);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isOpen) setIsOpen(true);
      setFocusedIdx((prev) => (visibleItems.length ? (prev + 1) % visibleItems.length : -1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen) setIsOpen(true);
      setFocusedIdx((prev) =>
        visibleItems.length ? (prev <= 0 ? visibleItems.length - 1 : prev - 1) : -1
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (isOpen && focusedIdx >= 0 && visibleItems[focusedIdx]) {
        selectStation(visibleItems[focusedIdx]);
      } else if (value.trim()) {
        onSubmit();
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  const isExactMatch = useMemo(() => {
    const q = value.trim().toLowerCase();
    return Boolean(q) && availableStations.some((s) => s.trim().toLowerCase() === q);
  }, [availableStations, value]);

  return (
    <div className="mt-5 border-t border-[#DDE4EE] pt-5 dark:border-[#243247]">
      <div className="mb-3">
        <h3 className="font-display text-base font-bold text-[#003082] dark:text-[#93C5FD]">
          {lang === 'nl' ? 'Overstap-bonus (+250 punten)' : 'Overstap Bonus (+250 pts)'}
        </h3>
        <p className="mt-0.5 text-sm text-[#4B5D7A] dark:text-[#CBD5E1]">
          {transferCount > 1
            ? lang === 'nl'
              ? 'Deze rit heeft meerdere overstappen. Raad één van de overstapstations:'
              : 'This route has multiple transfers. Name any one of the transfer stations:'
            : lang === 'nl'
              ? 'Op welk station stap je tijdens deze reis over?'
              : 'At which station do you transfer during this journey?'}
        </p>
      </div>

      <div ref={wrapperRef} className="relative">
        <div className="relative flex items-center">
          <Search
            className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#64748B] dark:text-[#94A3B8]"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="text"
            value={value}
            onChange={(e) => {
              onChange(e.target.value);
              setIsOpen(true);
              setFocusedIdx(0);
            }}
            onFocus={() => setIsOpen(true)}
            onKeyDown={handleKeyDown}
            placeholder={
              lang === 'nl'
                ? 'Zoek station (bijv. Utrecht Centraal, Den Bosch)...'
                : 'Search NS station (e.g. Utrecht Centraal, Den Bosch)...'
            }
            autoComplete="off"
            aria-label={lang === 'nl' ? 'Overstapstation invoeren' : 'Enter transfer station'}
            className="w-full rounded-xl border border-[#CBD5E1] bg-white py-3 pr-16 pl-10 text-sm font-medium text-[#0F1B33] placeholder:text-[#94A3B8] focus:border-[#003082] focus:outline-none dark:border-[#334155] dark:bg-[#0B1220] dark:text-[#F1F5F9] dark:placeholder:text-[#64748B] dark:focus:border-[#60A5FA]"
          />
          <div className="absolute right-2 flex items-center gap-0.5">
            {value && (
              <button
                type="button"
                onClick={() => {
                  onChange('');
                  setFocusedIdx(-1);
                  inputRef.current?.focus();
                }}
                aria-label={lang === 'nl' ? 'Wis invoer' : 'Clear input'}
                className="flex h-8 w-8 items-center justify-center rounded-md text-[#64748B] hover:bg-[#F1F5F9] dark:text-[#94A3B8] dark:hover:bg-[#1E293B]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsOpen((prev) => !prev)}
              aria-label={lang === 'nl' ? 'Toon stationslijst' : 'Show station list'}
              className="flex h-8 w-8 items-center justify-center rounded-md text-[#003082] hover:bg-[#F1F5F9] dark:text-[#93C5FD] dark:hover:bg-[#1E293B]"
            >
              <ChevronDown
                className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
              />
            </button>
          </div>
        </div>

        {isOpen && visibleItems.length > 0 && !isExactMatch && (
          <ul
            ref={listRef}
            role="listbox"
            className="absolute right-0 left-0 z-30 mt-1.5 max-h-52 overflow-y-auto rounded-xl border border-[#CBD5E1] bg-white py-1 shadow-lg dark:border-[#334155] dark:bg-[#111B2E]"
          >
            {visibleItems.map((station, idx) => {
              const isFocused = idx === focusedIdx;
              return (
                <li key={station} role="option" aria-selected={isFocused}>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      selectStation(station);
                    }}
                    className={`w-full px-4 py-2.5 text-left text-sm transition-colors ${
                      isFocused
                        ? 'bg-[#EEF3FA] font-semibold text-[#003082] dark:bg-[#1E3A5F] dark:text-[#93C5FD]'
                        : 'text-[#1E293B] hover:bg-[#F8FAFC] dark:text-[#E2E8F0] dark:hover:bg-[#151F32]'
                    }`}
                  >
                    {station}
                  </button>
                </li>
              );
            })}
            {filtered.length > MAX_VISIBLE_RESULTS && (
              <li className="border-t border-[#EFF3F8] px-4 py-2 text-xs text-[#64748B] dark:border-[#1E293B] dark:text-[#94A3B8]">
                {lang === 'nl'
                  ? `Typ om verder te filteren (${filtered.length} stations gevonden)`
                  : `Type to filter further (${filtered.length} stations matched)`}
              </li>
            )}
          </ul>
        )}
      </div>

      <div className="mt-3 flex gap-2.5">
        <button
          type="button"
          onClick={onSubmit}
          disabled={!value.trim()}
          className="flex-1 rounded-xl bg-[#FFC917] px-4 py-3 text-sm font-bold text-[#003082] transition-colors hover:bg-[#eab60e] disabled:cursor-not-allowed disabled:opacity-45"
        >
          {lang === 'nl' ? 'Controleer overstap' : 'Check transfer'}
        </button>
        <button
          type="button"
          onClick={onSkip}
          className="rounded-xl border border-[#CBD5E1] bg-white px-4 py-3 text-sm font-semibold text-[#4B5D7A] transition-colors hover:bg-[#F8FAFC] dark:border-[#334155] dark:bg-[#151F32] dark:text-[#CBD5E1] dark:hover:bg-[#1E293B]"
        >
          {lang === 'nl' ? 'Overslaan' : 'Skip'}
        </button>
      </div>
    </div>
  );
};
