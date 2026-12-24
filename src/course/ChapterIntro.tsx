import type { ReactNode } from 'react';
import { useSpeaker } from '../hooks/useSpeaker';
import { cz } from '../lib/cz';
import { Marked, unmarked } from '../reference/Marked';
import { Speak } from '../ui/ui';
import type { Chapter } from './chapters';

/** What the chapter is about on one screen: when, how, three sentences and the usual mistake. */
export function ChapterIntro({ chapter: c, no, children }: { chapter: Chapter; no: number; children?: ReactNode }) {
  const { say } = useSpeaker();
  return (
    <article className="chapter sheet sheet--bleed">
      <p className="note">Kapitola {no}</p>
      <h1 className="page__title">{c.name}</h1>
      <p className="mt-1.5">{cz(c.lead)}</p>
      {c.forms && (
        <dl className="chapter__forms">
          {c.forms.map(([label, en]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd><Marked text={en} /></dd>
            </div>
          ))}
        </dl>
      )}
      {c.examples.length > 0 && (
        <ul className="pairs">
          {c.examples.map(([en, cs]) => (
            <li key={en}>
              <Speak onClick={() => say(unmarked(en).replace(' → ', '. '))} label={`Přehrát: ${unmarked(en)}`} />
              <span>
                <Marked text={en} />
                <span className="note block">{cz(cs)}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
      {c.watch && (
        <p className="chapter__watch">
          <s lang="en">{c.watch.wrong}</s> <ins lang="en">{c.watch.right}</ins>
          <span className="note block">{cz(c.watch.why)}</span>
        </p>
      )}
      {children}
    </article>
  );
}
