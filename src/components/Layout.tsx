import { useEffect, useRef, useSyncExternalStore, type ReactNode } from 'react';
import { Link, ScrollRestoration, useBlocker, useLocation, useNavigate } from 'react-router';
import { useSettings } from '../App';
import { useKeyboard } from '../hooks/useKeyboard';
import { countLabel, setLeaveGuard, toast, UI_ICONS } from '../kit';
import { confirmLeave, getActiveSession, isFocusMode, subscribeActiveSession } from '../lib/activeSession';
import { reportActivity } from '../lib/activity';
import { registerHelp } from '../lib/help';
import { registerSettingsSection } from '../lib/settingsSection';
import { routeTitle } from '../lib/titles';
import { useThemeColor } from '../lib/useThemeColor';
import { onMilestone, onSessionRecorded, recoverPendingSessions } from '../progress';
import { celebrate } from '../sounds';
import { stopSpeaking } from '../tts';
import { Icon } from '../ui/icons';
import { BarTabs, TabBar } from './Nav';

function subscribeOnline(cb: () => void) {
  window.addEventListener('online', cb);
  window.addEventListener('offline', cb);
  return () => {
    window.removeEventListener('online', cb);
    window.removeEventListener('offline', cb);
  };
}

export default function Layout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const focus = useSyncExternalStore(subscribeActiveSession, isFocusMode, () => false);
  const online = useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true);

  useThemeColor();
  useEffect(() => registerHelp(), []);
  useLeaving();
  useAppSettings(navigate);
  useKeyboard(
    {
      '/': () => {
        const field = document.querySelector<HTMLInputElement>('input[type="search"]');
        if (field) field.focus();
        else void navigate('/search');
      },
    },
    !focus,
  );

  // Work left behind by a closed tab becomes a normal session.
  useEffect(() => {
    void recoverPendingSessions();
  }, [pathname]);

  useEffect(() => {
    document.title = routeTitle(pathname);
    stopSpeaking();
  }, [pathname]);

  useEffect(() => onSessionRecorded(() => void reportActivity()), []);

  // Two things worth a small celebration: the daily goal and a round number of days in a row.
  useEffect(
    () =>
      onMilestone((m) => {
        window.setTimeout(() => {
          if (m.kind === 'daily-goal') {
            // The daily lesson has an end of its own.
            if (location.pathname.endsWith('/lekce')) return;
            celebrate();
            toast(`Dnešní cíl je splněný: ${countLabel(m.value, 'minuta', 'minuty', 'minut')}.`, { variant: 'success', icon: UI_ICONS.trophy, duration: 4000 });
          } else {
            toast(`${m.value} dní v řadě. Tak vzniká zvyk.`, { variant: 'accent', icon: UI_ICONS.flame, duration: 4500 });
          }
        }, 900);
      }),
    [],
  );

  return (
    <div className={`g92-app shell${focus ? ' shell--focus' : ''}`}>
      <g92-appbar app="anglictina" keys no-accent no-theme-color>
        <div slot="title" className="appbar">
          <Link to="/" className="appbar__name">Angličtina</Link>
          <BarTabs pathname={pathname} />
        </div>
        <button slot="actions" type="button" className="appbar__action" aria-label="Hledat" title="Hledat ve slovníku a pravidlech" onClick={() => navigate('/search')}>
          <Icon name="search" size={22} />
        </button>
      </g92-appbar>
      {!online && (
        <p className="offline" role="status">Jsi bez internetu. Všechno funguje dál, jen některé hlasy pro poslech můžou chybět.</p>
      )}
      <main className="main" id="main">{children}</main>
      {!focus && <TabBar pathname={pathname} />}
      <ScrollRestoration />
    </div>
  );
}

/** Ask before leaving a running exercise: links inside the app, browser Back, and "Menu" in the app bar. */
function useLeaving() {
  const blocker = useBlocker(({ currentLocation, nextLocation }) => !!getActiveSession() && currentLocation.pathname !== nextLocation.pathname);
  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    let alive = true;
    void confirmLeave().then((ok) => {
      if (!alive) return;
      if (ok) blocker.proceed();
      else blocker.reset();
    });
    return () => {
      alive = false;
    };
  }, [blocker]);
  useEffect(() => setLeaveGuard(() => confirmLeave('menu')), []);
}

/** The gear in the app bar opens the shared settings dialog with a part of this app's own. */
function useAppSettings(navigate: ReturnType<typeof useNavigate>) {
  const { settings, updateSettings } = useSettings();
  const latest = useRef({ settings, updateSettings });
  useEffect(() => {
    latest.current = { settings, updateSettings };
  }, [settings, updateSettings]);
  useEffect(
    () =>
      registerSettingsSection({
        getFontSize: () => latest.current.settings.fontSize,
        setFontSize: (fontSize) => latest.current.updateSettings({ ...latest.current.settings, fontSize }),
        openMore: () => navigate('/settings'),
      }),
    [navigate],
  );
}
