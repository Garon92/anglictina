import type { ReactNode } from 'react';

/** Line icons, 24×24, one stroke weight. Decorative: the text next to them carries the meaning. */
const PATHS = {
  // sections
  today: <><path d="M5 5.5h14v14H5zM5 9.5h14M9 3.5v3.5M15 3.5v3.5" /><path d="m9 14 2.2 2.2L15.2 12" /></>,
  practice: <><path d="M4 20l1-4.2L16.2 4.6a1.7 1.7 0 0 1 2.4 0l.8.8a1.7 1.7 0 0 1 0 2.4L8.2 19z" /><path d="m14.4 6.4 3.2 3.2" /></>,
  exam: <><path d="M6 3.5h12v17H6z" /><path d="M9 7.5h2v2H9zM9 12h2v2H9zM13.5 8.5H16M13.5 13H16M9 17.2h7" /></>,
  progress: <path d="M4 20h16M6.5 16.5v-4M11 16.5V6M15.5 16.5v-7.5M20 16.5V4" />,
  // actions
  search: <><circle cx="10.8" cy="10.8" r="6.3" /><path d="m20 20-4.6-4.6" /></>,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  back: <path d="m14.5 6-6 6 6 6" />,
  next: <path d="m9.5 6 6 6-6 6" />,
  speak: <><path d="M4 9.5h3l4.5-4v13l-4.5-4H4z" /><path d="M15 9.2a4 4 0 0 1 0 5.6M17.6 6.8a7.4 7.4 0 0 1 0 10.4" /></>,
  slow: <><path d="M4 9.5h3l4.5-4v13l-4.5-4H4z" /><path d="M15.5 9v6l4-3z" /></>,
  play: <path d="M8 5.5v13l10.5-6.5z" />,
  pause: <path d="M8.5 6v12M15.5 6v12" />,
  stop: <path d="M7 7h10v10H7z" />,
  repeat: <path d="M5 11a7 7 0 0 1 12.2-4.2L19.5 9M19.5 4.5V9H15M19 13a7 7 0 0 1-12.2 4.2L4.5 15M4.5 19.5V15H9" />,
  star: <path d="m12 4.2 2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.6-4.8 2.6.9-5.4L4.2 9.9l5.4-.8z" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  plus: <path d="M12 5v14M5 12h14" />,
  trash: <path d="M5 7h14M10 7V4.5h4V7M7 7l.8 12.5h8.4L17 7M10.3 10.5v5.5M13.7 10.5v5.5" />,
  edit: <><path d="M5 19l.8-3.4L15.6 5.8a1.5 1.5 0 0 1 2.1 0l.5.5a1.5 1.5 0 0 1 0 2.1L8.4 18.2z" /></>,
  undo: <path d="M8.5 5 4.5 9l4 4M4.5 9h9a5.5 5.5 0 0 1 0 11H9" />,
  print: <><path d="M7 9V4h10v5M7 17H4.5V9h15v8H17" /><path d="M7 14h10v6H7z" /></>,
  keyboard: <><path d="M3.5 7h17v10.5h-17z" /><path d="M7 10.5h.01M10.3 10.5h.01M13.7 10.5h.01M17 10.5h.01M8 14h8" /></>,
  settings: <><circle cx="12" cy="12" r="2.8" /><path d="M12 3.8v2.4M12 17.8v2.4M3.8 12h2.4M17.8 12h2.4M6.2 6.2l1.7 1.7M16.1 16.1l1.7 1.7M17.8 6.2l-1.7 1.7M7.9 16.1l-1.7 1.7" /></>,
  // modules
  cards: <><path d="M8.5 7.5h11v12h-11z" /><path d="M5.5 16.5h-1v-12h11v1" /></>,
  topics: <path d="M4.5 5.5h6v5.5h-6zM13.5 5.5h6v5.5h-6zM4.5 13.5h6V19h-6zM13.5 13.5h6V19h-6z" />,
  own: <><path d="M5 6h9M5 10.5h9M5 15h5" /><path d="M17 12.5v7M13.5 16h7" /></>,
  pairs: <><path d="M4.5 5h6.5v7H4.5zM13 12h6.5v7H13z" /><path d="M13.5 6.5h3a1.5 1.5 0 0 1 1.5 1.5v1.5M10.5 17.5h-3A1.5 1.5 0 0 1 6 16v-1.5" /></>,
  clock: <><circle cx="12" cy="12" r="7.8" /><path d="M12 7.5V12l3.2 2" /></>,
  book: <path d="M12 6.5C10.3 5.3 7.8 5 4.5 5v13c3.3 0 5.8.3 7.5 1.5 1.7-1.2 4.2-1.5 7.5-1.5V5c-3.3 0-5.8.3-7.5 1.5zM12 6.5v13" />,
  ears: <><path d="M4.5 14.5V12a7.5 7.5 0 0 1 15 0v2.5" /><path d="M4.5 13.5H8v6H6a1.5 1.5 0 0 1-1.5-1.5zM19.5 13.5H16v6h2a1.5 1.5 0 0 0 1.5-1.5z" /></>,
  letter: <path d="M4 6.5h16v11.5H4zM4.5 7l7.5 6 7.5-6" />,
  talk: <><path d="M4 5h12v8.5H9.5L6 16.5v-3H4z" /><path d="M18.5 9.5H20v8h-1.8v2.7L15 17.5h-4" /></>,
  mix: <path d="M4 7.5h3.2c4 0 5.6 9 9.6 9H20M4 16.5h3.2c1.5 0 2.7-1.3 3.7-2.9M13 10.3c1.1-1.6 2.2-2.8 3.8-2.8H20M17.5 5 20 7.5 17.5 10M17.5 14l2.5 2.5-2.5 2.5" />,
  order: <path d="M4 6.5h6v5H4zM14 6.5h6v5h-6zM7 17.5h10M14.5 15l2.8 2.5-2.8 2.5" />,
  swap: <path d="M4.5 9h13M14.5 5.5 18 9l-3.5 3.5M19.5 15.5h-13M9.5 12l-3.5 3.5L9.5 19" />,
  timer: <><circle cx="12" cy="13.2" r="6.8" /><path d="M12 9.5v3.7M10 3.5h4M17.5 6.5l1.4 1.4" /></>,
  rules: <><path d="M6 4h12v16H6z" /><path d="M9 8h6M9 11.5h6M9 15h3.5" /></>,
  sheet: <><path d="M5 4h14v16H5z" /><path d="M5 9h14M5 14.5h14M12 9v11" /></>,
  wrong: <><path d="M5 5h14v14H5z" /><path d="m9 9 6 6M15 9l-6 6" /></>,
  gauge: <><path d="M4.5 16.5a7.5 7.5 0 1 1 15 0" /><path d="m12 16.5 3.4-4.4M8 19.5h8" /></>,
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size, fill = false, className }: { name: IconName; size?: number; fill?: boolean; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size ?? 24}
      height={size ?? 24}
      fill={fill ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {PATHS[name]}
    </svg>
  );
}
