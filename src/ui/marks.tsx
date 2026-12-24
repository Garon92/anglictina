/**
 * Pen marks. Answers are crossed boxes, exactly as on the CERMAT answer sheet; the strokes are
 * slightly uneven and differ from box to box, so a page full of them looks written, not printed.
 */
const CROSSES: [string, string][] = [
  ['M4.2 3.6C8.6 8.4 13 13.4 19.8 20.2', 'M20.3 4.4C14.6 9.2 9.4 14 3.8 19.6'],
  ['M3.4 4.8C9.2 9.6 14.4 14.6 20.6 19.4', 'M19.2 3.4C14.8 8.8 9 15.2 4.8 20.6'],
  ['M4.8 3.2C9.8 9 14.2 13.6 19.4 20.8', 'M20.8 5.2C15.6 9 8.4 14.8 3.4 18.8'],
  ['M3.6 3.8C8 9.4 14.8 14 20.2 20.4', 'M19.8 3.8C15.2 9.8 8.8 13.8 4.2 20.2'],
];

type BoxState = 'empty' | 'ghost' | 'now' | 'crossed' | 'right' | 'wrong';

/** `right` = crossed and correct, `wrong` = crossed and incorrect; `missed` = should have been crossed. */
export function Box({ state = 'empty', missed = false, draw = false, small = false, seed = 0, label }: {
  state?: BoxState;
  missed?: boolean;
  /** Animate the pen strokes (only for the box that was just crossed). */
  draw?: boolean;
  small?: boolean;
  seed?: number;
  label?: string;
}) {
  const crossed = state === 'crossed' || state === 'right' || state === 'wrong';
  const [a, b] = CROSSES[Math.abs(seed) % CROSSES.length];
  const cls = [
    'box',
    small && 'box--small',
    draw && 'box--draw',
    state === 'ghost' && 'box--ghost',
    state === 'now' && 'box--now',
    (state === 'right' || missed) && 'box--right',
    state === 'wrong' && 'box--wrong',
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <span className={cls} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {crossed && (
        <svg viewBox="0 0 24 24">
          <path d={a} />
          <path d={b} />
        </svg>
      )}
    </span>
  );
}
