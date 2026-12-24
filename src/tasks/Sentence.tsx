import { Fragment, type ReactNode } from 'react';
import { splitGaps } from './text';

/** A sentence with something in place of each "___". */
export function Sentence({ text, gap }: { text: string; gap: (i: number) => ReactNode }) {
  const parts = splitGaps(text);
  return (
    <>
      {parts.map((part, i) => (
        <Fragment key={i}>
          {part}
          {i < parts.length - 1 && gap(i)}
        </Fragment>
      ))}
    </>
  );
}

/** An empty line to be filled. */
export function Blank({ now = false }: { now?: boolean }) {
  return (
    <span className={`gap${now ? ' gap--now' : ''}`}>
      <span className="sr-only">mezera</span>&nbsp;
    </span>
  );
}

/** What was written into the gap, corrected in red pen when needed. */
export function Filled({ user, right }: { user: string; right: string }) {
  const ok = user.trim().toLowerCase() === right.trim().toLowerCase();
  if (ok) return <span className="gap gap--done gap--right">{right}</span>;
  return (
    <span className="gap gap--done">
      {user.trim() && <s>{user}</s>} <ins>{right}</ins>
    </span>
  );
}
