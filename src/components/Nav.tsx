import { Link } from 'react-router';
import { getModuleByPath } from '../modules';
import { Icon, type IconName } from '../ui/icons';

type Section = '/' | '/practice' | '/exam' | '/review';

const TABS: { to: Section; label: string; icon: IconName }[] = [
  { to: '/', label: 'Dnes', icon: 'today' },
  { to: '/practice', label: 'Procvičování', icon: 'practice' },
  { to: '/exam', label: 'Maturita', icon: 'exam' },
  { to: '/review', label: 'Pokrok', icon: 'progress' },
];

/** Section of the app a page belongs to (null = none, e.g. settings). */
function sectionOf(pathname: string): Section | null {
  if (pathname === '/' || pathname === '/lekce') return '/';
  if (pathname.startsWith('/exam') || pathname === '/diagnostic') return '/exam';
  if (pathname.startsWith('/review')) return '/review';
  if (pathname === '/practice' || pathname === '/mistakes' || getModuleByPath(pathname)) return '/practice';
  return null;
}

/** Sections inside the app bar (wide screens). */
export function BarTabs({ pathname }: { pathname: string }) {
  const section = sectionOf(pathname);
  return (
    <nav className="appbar__tabs" aria-label="Hlavní části">
      {TABS.map((t) => (
        <Link key={t.to} to={t.to} className="appbar__tab" aria-current={section === t.to ? 'page' : undefined}>{t.label}</Link>
      ))}
    </nav>
  );
}

/** Sections at the bottom (phones and tablets). */
export function TabBar({ pathname }: { pathname: string }) {
  const section = sectionOf(pathname);
  return (
    <nav className="tabbar" aria-label="Hlavní části">
      {TABS.map((t) => (
        <Link key={t.to} to={t.to} className="tabbar__item" aria-current={section === t.to ? 'page' : undefined}>
          <Icon name={t.icon} />
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
