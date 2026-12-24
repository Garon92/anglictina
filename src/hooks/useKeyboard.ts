import { useEffect, useRef } from 'react';

type KeyMap = Record<string, () => void>;

/**
 * Global keyboard shortcuts. The latest `keyMap` is always used (no stale closures),
 * auto-repeat and modifier combinations are ignored, and typing in form fields is left alone
 * (except for keys listed in `allowInInputs`, e.g. Enter).
 */
export function useKeyboard(keyMap: KeyMap, enabled = true, allowInInputs: string[] = []) {
  const latest = useRef({ keyMap, allowInInputs });
  useEffect(() => {
    latest.current = { keyMap, allowInInputs };
  });

  useEffect(() => {
    if (!enabled) return;
    function handler(e: KeyboardEvent) {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      // Shortcuts are inert while a modal dialog is open (it owns the keyboard).
      if (document.querySelector('dialog[open]')) return;
      const t = e.target as HTMLElement | null;
      const inField = !!t && (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement || t.isContentEditable);
      if (inField && !latest.current.allowInInputs.includes(e.key)) return;
      // Let buttons/links handle their own Enter/Space activation.
      if (!inField && (e.key === 'Enter' || e.key === ' ') && t && (t.tagName === 'BUTTON' || t.tagName === 'A')) return;
      const action = latest.current.keyMap[e.key] ?? latest.current.keyMap[e.code];
      if (action) {
        e.preventDefault();
        action();
      }
    }
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [enabled]);
}
