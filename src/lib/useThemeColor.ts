import { useEffect } from 'react';
import { useSettings } from './useKitSettings';

/** Colour of the browser's own bar = the app bar, also after switching between light and dark. */
export function useThemeColor() {
  const { theme } = useSettings();
  useEffect(() => {
    const set = () => {
      const color = getComputedStyle(document.documentElement).getPropertyValue('--g92-bg-elevated').trim();
      const metas = document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]');
      metas.forEach((m) => {
        m.removeAttribute('media');
        if (color) m.content = color;
      });
    };
    set();
    const dark = window.matchMedia('(prefers-color-scheme: dark)');
    dark.addEventListener('change', set);
    return () => dark.removeEventListener('change', set);
  }, [theme]);
}
