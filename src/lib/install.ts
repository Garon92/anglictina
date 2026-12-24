import { useSyncExternalStore } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/** The browser offers the installation once, soon after the start; the button that uses it is in the settings. */
let offer: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

function set(next: BeforeInstallPromptEvent | null) {
  offer = next;
  listeners.forEach((fn) => fn());
}

/** Called once at the start (main.tsx). */
export function watchInstall() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    set(e as BeforeInstallPromptEvent);
  });
  window.addEventListener('appinstalled', () => set(null));
}

export function useInstall(): { canInstall: boolean; install: () => Promise<void> } {
  const canInstall = useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => !!offer,
  );
  async function install() {
    const now = offer;
    if (!now) return;
    await now.prompt();
    await now.userChoice;
    // One offer = one question; the browser sends another one when it wants to.
    set(null);
  }
  return { canInstall, install };
}
