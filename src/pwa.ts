import { toast } from './kit';
import { getActiveSession, isFocusMode } from './lib/activeSession';

/** Remove caches created by the hand-written service worker used before v2. */
async function cleanupLegacyCaches() {
  if (!('caches' in window)) return;
  try {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => /^anglictina-v\d+$/.test(k)).map((k) => caches.delete(k)));
  } catch {
    /* ignore */
  }
}

/** A message about the app itself never comes in the middle of an exercise, a lesson or a test. */
function whenFree(tell: () => void) {
  const busy = () => isFocusMode() || !!getActiveSession() || /\/(exam\/run|lekce)(\/|$)/.test(location.pathname);
  if (!busy()) return tell();
  const wait = window.setInterval(() => {
    if (busy()) return;
    window.clearInterval(wait);
    tell();
  }, 3000);
}

export function setupPwa() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  void cleanupLegacyCaches();
  void import('virtual:pwa-register').then(({ registerSW }) => {
    const updateSW = registerSW({
      immediate: true,
      onNeedRefresh: () =>
        whenFree(() =>
          toast('Je tu nová verze appky.', {
            variant: 'accent',
            duration: 0,
            action: { label: 'Načíst', onClick: () => void updateSW(true) },
          }),
        ),
      onOfflineReady: () => whenFree(() => toast('Hotovo. Appka teď funguje i bez internetu.', { variant: 'success', duration: 4000 })),
    });
  });
}
