import { useEffect, useState, Suspense, createContext, useContext, lazy, useCallback, useMemo } from 'react';
import { Outlet } from 'react-router';
import Layout from './components/Layout';
import { getSettings, saveSettings } from './db';
import { initVoice } from './voice';
import type { UserSettings } from './types';
import { DEFAULT_SETTINGS } from './types';
import { getSettings as getKitSettings, setSettings as setKitSettings, SETTINGS_KEY } from './kit';
import { appStore } from './lib/appStore';
import { useSettings as useKitSettings } from './lib/useKitSettings';
import { reportActivity } from './lib/activity';
import { setDailyGoalMinutes } from './progress';

const Onboarding = lazy(() => import('./pages/Onboarding'));

interface SettingsContextType {
  settings: UserSettings;
  /** Update settings in memory and persist them. */
  updateSettings: (s: UserSettings) => void;
}

const SettingsContext = createContext<SettingsContextType>({
  settings: DEFAULT_SETTINGS,
  updateSettings: () => {},
});

export function useSettings() {
  return useContext(SettingsContext);
}

function applyFontSize(size: UserSettings['fontSize']) {
  const px = size === 'small' ? '15px' : size === 'large' ? '18px' : '16px';
  document.documentElement.style.fontSize = px;
}

/**
 * Before v2 the app kept its own theme + sound switches. They now live in the shared g92
 * settings; copy the old choice over once (only if the global settings were never touched).
 */
function migrateAppearance(s: UserSettings) {
  if (appStore.get('appearanceMigrated')) return;
  appStore.set('appearanceMigrated', true);
  let hasGlobal = false;
  try {
    hasGlobal = localStorage.getItem(SETTINGS_KEY) !== null;
  } catch { /* ignore */ }
  if (hasGlobal) return;
  const patch: Parameters<typeof setKitSettings>[0] = {};
  if (s.theme === 'light' || s.theme === 'dark') patch.theme = s.theme;
  if (s.soundEnabled === false && getKitSettings().sound) patch.sound = false;
  if (Object.keys(patch).length > 0) setKitSettings(patch);
}

/**
 * Automatic read-aloud now follows the family "Předčítání" (g92 `voice`, kit v0.7). Carry over an
 * explicit "off" from the old in-app switch once.
 */
function migrateVoice(s: UserSettings) {
  if (appStore.get('voiceMigrated')) return;
  appStore.set('voiceMigrated', true);
  if (s.ttsEnabled === false && getKitSettings().voice) setKitSettings({ voice: false });
}

/** Recordings are better than any voice of a browser; whoever chose one of those before can choose it again. */
function preferRecordings(s: UserSettings): UserSettings {
  if (appStore.get('recordingsPreferred')) return s;
  appStore.set('recordingsPreferred', true);
  if (!s.ttsVoice) return s;
  const now = { ...s, ttsVoice: '' };
  void saveSettings(now);
  return now;
}

export default function App() {
  const [settings, setSettings] = useState<UserSettings | null>(null);

  useEffect(() => {
    let alive = true;
    getSettings()
      .then((saved) => {
        if (!alive) return;
        const s = preferRecordings(saved);
        migrateAppearance(s);
        migrateVoice(s);
        applyFontSize(s.fontSize);
        setSettings(s);
        initVoice(s.ttsVoice);
      })
      .catch(() => {
        // IndexedDB unavailable (e.g. very old private mode) — run with defaults in memory.
        if (alive) setSettings({ ...DEFAULT_SETTINGS, onboardingDone: true });
      });
    void reportActivity();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (settings) applyFontSize(settings.fontSize);
  }, [settings?.fontSize]); // eslint-disable-line react-hooks/exhaustive-deps

  // One daily goal (minutes) everywhere: "Dnes", the celebration and the family menu.
  useEffect(() => {
    if (settings) setDailyGoalMinutes(settings.minutesPerDay);
  }, [settings?.minutesPerDay]); // eslint-disable-line react-hooks/exhaustive-deps

  const updateSettings = useCallback((s: UserSettings) => {
    setSettings(s);
    void saveSettings(s);
  }, []);

  // `ttsEnabled` (auto read-aloud) mirrors the shared g92 "Předčítání" switch.
  const voice = useKitSettings().voice;
  const ctx = useMemo(
    () => ({ settings: { ...(settings ?? DEFAULT_SETTINGS), ttsEnabled: voice }, updateSettings }),
    [settings, voice, updateSettings],
  );

  if (!settings) return <SplashScreen />;

  if (!settings.onboardingDone) {
    return (
      <Suspense fallback={<SplashScreen />}>
        <Onboarding onComplete={(s: UserSettings) => setSettings(s)} />
      </Suspense>
    );
  }

  return (
    <SettingsContext.Provider value={ctx}>
      <Layout>
        <Suspense fallback={null}>
          <Outlet />
        </Suspense>
      </Layout>
    </SettingsContext.Provider>
  );
}

/** Shown only when loading takes noticeably long (the text fades in after a moment). */
export function SplashScreen() {
  return (
    <div className="g92-app shell" role="status">
      <p className="splash">Načítám…</p>
    </div>
  );
}
