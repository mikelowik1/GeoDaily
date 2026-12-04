import React, { useState, useRef, useEffect, useMemo } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';

interface TransferAutocompleteProps {
  stations: string[];
  excludeStations?: string[];
  value: string;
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
    for (const s of availableStations) {
      const lower = s.toLowerCase();
      if (lower.startsWith(query)) {
        startsWith.push(s);
      } else if (lower.includes(query)) {
        contains.push(s);
      }
    }
    return [...startsWith, ...contains];
  }, [availableStations, value]);

  const visibleItems = useMemo(
    () => filtered.slice(0, MAX_VISIBLE_RESULTS),
    [filtered]
  );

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

  return (
    <div className="mt-5 border-t border-[#DDE4EE] pt-5 dark:border-[#243454]">
      <div className="mb-3">
        <h3 className="font-display text-base font-bold text-[#003082] dark:text-[#FFC917]">
          Overstap-bonus (+250 punten)
        </h3>
        <p className="mt-0.5 text-sm text-[#4B5D7A] dark:text-[#A5B8D8]">
          {transferCount > 1
            ? 'Deze rit heeft meerdere overstappen. Raad één van de overstapstations:'
            : 'Op welk station stap je tijdens deze reis over?'}
        </p>
      </div>

      <div ref={wrapperRef} className="relative">
        <div className="relative flex items-center">
          <Search
            className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#64748B] dark:text-[#8CA1C4]"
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
            placeholder="Zoek station (bijv. Utrecht Centraal)..."
            autoComplete="off"
            aria-label="Overstapstation invoeren"
            className="w-full rounded-xl border border-[#CBD5E1] bg-white py-3 pr-16 pl-10 text-sm font-medium text-[#0F1B33] placeholder:text-[#94A3B8] focus:border-[#003082] focus:outline-none dark:border-[#2E4268] dark:bg-[#0D1526] dark:text-white dark:placeholder:text-[#6B80A6] dark:focus:border-[#FFC917]"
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
                aria-label="Wis invoer"
                className="flex h-8 w-8 items-center justify-center rounded-md text-[#64748B] hover:bg-[#F1F5F9] dark:text-[#8CA1C4] dark:hover:bg-[#1C2A48]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsOpen((prev) => !prev)}
              aria-label="Toon stationslijst"
              className="flex h-8 w-8 items-center justify-center rounded-md text-[#003082] hover:bg-[#F1F5F9] dark:text-[#FFC917] dark:hover:bg-[#1C2A48]"
            >
              <ChevronDown
                className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
              />
            </button>
          </div>
        </div>

        {isOpen && visibleItems.length > 0 && (
          <ul
            ref={listRef}
            role="listbox"
            className="absolute right-0 left-0 z-30 mt-1.5 max-h-52 overflow-y-auto rounded-xl border border-[#CBD5E1] bg-white py-1 shadow-lg dark:border-[#2E4268] dark:bg-[#152038]"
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
                        ? 'bg-[#EEF3FA] font-semibold text-[#003082] dark:bg-[#233457] dark:text-[#FFC917]'
                        : 'text-[#1E293B] hover:bg-[#F8FAFC] dark:text-[#E2E8F0] dark:hover:bg-[#1D2C4D]'
                    }`}
                  >
                    {station}
                  </button>
                </li>
              );
            })}
            {filtered.length > MAX_VISIBLE_RESULTS && (
              <li className="border-t border-[#EFF3F8] px-4 py-2 text-xs text-[#64748B] dark:border-[#243454] dark:text-[#8CA1C4]">
                Typ om verder te filteren ({filtered.length} stations gevonden)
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
          Controleer overstap
        </button>
        <button
          type="button"
          onClick={onSkip}
          className="rounded-xl border border-[#CBD5E1] bg-white px-4 py-3 text-sm font-semibold text-[#4B5D7A] transition-colors hover:bg-[#F8FAFC] dark:border-[#2E4268] dark:bg-transparent dark:text-[#9BB0D1] dark:hover:bg-[#1A2847]"
        >
          Overslaan
        </button>
      </div>
    </div>
  );
};
