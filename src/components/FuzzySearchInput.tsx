import React, { useMemo, useState, useRef, useEffect } from 'react';
import { Search } from 'lucide-react';
import { fuzzySearch } from '../engine/geoMath';

export interface FuzzyOption<T> {
  id: string;
  label: string;
  secondary?: string;
  searchTerms: string[];
  value: T;
}

interface FuzzySearchInputProps<T> {
  options: readonly FuzzyOption<T>[];
  onSelect: (option: FuzzyOption<T>) => void;
  placeholder: string;
  submitLabel: string;
  disabled?: boolean;
  excludeIds?: ReadonlySet<string>;
  ariaLabel: string;
  autoFocus?: boolean;
}

export function FuzzySearchInput<T>({
  options,
  onSelect,
  placeholder,
  submitLabel,
  disabled = false,
  excludeIds,
  ariaLabel,
  autoFocus = false,
}: FuzzySearchInputProps<T>) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const filteredOptions = useMemo(() => {
    const base = excludeIds ? options.filter((o) => !excludeIds.has(o.id)) : options;
    if (!query.trim()) return [];
    return fuzzySearch(query, base, (o) => o.searchTerms, 7).map((m) => m.item);
  }, [options, excludeIds, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const commitSelection = (opt: FuzzyOption<T>) => {
    onSelect(opt);
    setQuery('');
    setOpen(false);
    setActiveIndex(0);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (filteredOptions.length > 0) {
        setOpen(true);
        setActiveIndex((prev) => (prev + 1) % filteredOptions.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (filteredOptions.length > 0) {
        setOpen(true);
        setActiveIndex((prev) => (prev - 1 + filteredOptions.length) % filteredOptions.length);
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredOptions.length > 0) {
        commitSelection(filteredOptions[activeIndex] ?? filteredOptions[0]);
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (filteredOptions.length > 0) {
      commitSelection(filteredOptions[activeIndex] ?? filteredOptions[0]);
    }
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <form onSubmit={handleSubmit} className="flex items-stretch gap-2">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B] dark:text-[#94A3B8]"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="text"
            value={query}
            autoFocus={autoFocus}
            disabled={disabled}
            aria-label={ariaLabel}
            aria-autocomplete="list"
            aria-expanded={open && filteredOptions.length > 0}
            placeholder={placeholder}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onKeyDown={handleKeyDown}
            className="h-12 w-full rounded-lg border border-[#D4DCE6] bg-white pl-10 pr-4 text-base text-[#0F1B2D] placeholder:text-[#7C8BA1] focus:border-[#003082] focus:outline-none focus:ring-2 focus:ring-[#003082]/15 disabled:cursor-not-allowed disabled:bg-[#F1F4F8] sm:h-11 sm:text-sm dark:border-[#334155] dark:bg-[#0B1220] dark:text-[#F1F5F9] dark:placeholder:text-[#64748B] dark:focus:border-[#60A5FA] dark:focus:ring-[#60A5FA]/20 dark:disabled:bg-[#151F32]"
          />
        </div>
        <button
          type="submit"
          disabled={disabled || filteredOptions.length === 0}
          className="h-12 shrink-0 whitespace-nowrap rounded-lg bg-[#003082] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#002366] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003082] disabled:cursor-not-allowed disabled:opacity-45 sm:h-11 sm:px-5 dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
        >
          {submitLabel}
        </button>
      </form>

      {open && filteredOptions.length > 0 && (
        <ul
          role="listbox"
          className="absolute left-0 right-0 z-30 mt-1.5 max-h-64 overflow-y-auto rounded-lg border border-[#D4DCE6] bg-white py-1 shadow-lg dark:border-[#334155] dark:bg-[#111B2E]"
        >
          {filteredOptions.map((opt, idx) => {
            const isActive = idx === activeIndex;
            return (
              <li key={opt.id} role="option" aria-selected={isActive}>
                <button
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => commitSelection(opt)}
                  className={`flex min-h-[44px] w-full items-center justify-between px-3.5 py-2.5 text-left text-sm transition-colors ${
                    isActive
                      ? 'bg-[#EEF3FA] text-[#003082] dark:bg-[#1E3A5F] dark:text-[#93C5FD]'
                      : 'text-[#0F1B2D] hover:bg-[#F7F8FA] dark:text-[#E2E8F0] dark:hover:bg-[#151F32]'
                  }`}
                >
                  <span className="font-medium">{opt.label}</span>
                  {opt.secondary && (
                    <span className="ml-3 shrink-0 text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {opt.secondary}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
