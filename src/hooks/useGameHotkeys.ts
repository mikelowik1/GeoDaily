import { useEffect, useRef } from 'react';

export interface GameHotkeysOptions {
  enabled?: boolean;
  onEnter?: () => void;
  onEscape?: () => void;
  onHint?: () => void;
  onOption?: (index: number) => void;
  onAB?: (side: 'A' | 'B') => void;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  return false;
}

export function useGameHotkeys(options: GameHotkeysOptions): void {
  const latestRef = useRef(options);
  latestRef.current = options;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const opts = latestRef.current;
      if (opts.enabled === false) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'Escape' && opts.onEscape) {
        e.preventDefault();
        opts.onEscape();
        return;
      }

      if (isEditableElement(e.target)) return;

      if (e.key === 'Enter' && opts.onEnter) {
        // Avoid double-triggering if focus is already on a button
        if (document.activeElement instanceof HTMLButtonElement) return;
        e.preventDefault();
        opts.onEnter();
        return;
      }

      const lower = e.key.toLowerCase();

      if (lower === 'h' && opts.onHint) {
        e.preventDefault();
        opts.onHint();
        return;
      }

      if (opts.onAB) {
        if (lower === 'a' || e.key === '1' || e.key === 'ArrowLeft') {
          e.preventDefault();
          opts.onAB('A');
          return;
        }
        if (lower === 'b' || e.key === '2' || e.key === 'ArrowRight') {
          e.preventDefault();
          opts.onAB('B');
          return;
        }
      }

      if (opts.onOption) {
        const idx = ['1', '2', '3', '4'].indexOf(e.key);
        if (idx >= 0) {
          e.preventDefault();
          opts.onOption(idx);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);
}
