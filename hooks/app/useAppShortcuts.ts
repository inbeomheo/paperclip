import { useCallback, useEffect, type RefObject } from 'react';

import { AppTab } from '../../types/app';

interface UseAppShortcutsOptions {
  onNavigate: (tab: AppTab) => void;
  onOpenNewTransaction: () => void;
  onOpenCommandPalette: () => void;
  onOpenKeyboardShortcuts: () => void;
  onFocusSearch: () => void;
  anyModalOpenRef: RefObject<boolean>;
  tabMap: Record<string, AppTab>;
}

export const useAppShortcuts = ({
  onNavigate,
  onOpenNewTransaction,
  onOpenCommandPalette,
  onOpenKeyboardShortcuts,
  onFocusSearch,
  anyModalOpenRef,
  tabMap
}: UseAppShortcutsOptions): void => {
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    const target = e.target as HTMLElement;
    const isInputFocused = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable;

    if ((e.altKey && e.key === 'k') || (e.ctrlKey && e.key === 'k')) {
      e.preventDefault();
      if (e.altKey) {
        onOpenCommandPalette();
      } else {
        onOpenNewTransaction();
      }
      return;
    }

    if (isInputFocused || anyModalOpenRef.current) return;

    if (tabMap[e.key]) {
      onNavigate(tabMap[e.key]);
      e.preventDefault();
      return;
    }

    if (e.key === 'n' || e.key === 'N') {
      onOpenNewTransaction();
      e.preventDefault();
      return;
    }

    if (e.key === '/') {
      onFocusSearch();
      e.preventDefault();
      return;
    }

    if (e.key === '?') {
      onOpenKeyboardShortcuts();
      e.preventDefault();
      return;
    }
  }, [anyModalOpenRef, onNavigate, onOpenNewTransaction, onOpenCommandPalette, onFocusSearch, onOpenKeyboardShortcuts, tabMap]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);
};
