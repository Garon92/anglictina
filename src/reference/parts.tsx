import { useMemo, useState, type ReactNode } from 'react';
import type { FavoriteItem } from '../favorites';
import { useSpeaker } from '../hooks/useSpeaker';
import { cz } from '../lib/cz';
import { fold } from '../lib/fold';
import { Speak } from '../ui/ui';
import { Star } from '../ui/Star';

/* ─── Rules ───────────────────────────────────────────────────────── */

interface ExamplePair {
  en: string;
  cs?: string;
  /** Short Czech name in front of the sentence ("trpný rod"). */
  label?: string;
}

/** Example sentences that can be played. */
export function Examples({ items }: { items: ExamplePair[] }) {
  const { say } = useSpeaker();
  return (
    <ul className="pairs">
      {items.map((e) => (
        <li key={e.en}>
          <Speak onClick={() => say(e.en)} label={`Přehrát: ${e.en}`} />
          <span>
            {e.label && <span className="note">{e.label}: </span>}
            <span lang="en">{e.en}</span>
            {e.cs && <span className="note block">{cz(e.cs)}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function Points({ items }: { items: string[] }) {
  return (
    <ul className="points">
      {items.map((t) => (
        <li key={t}>{cz(t)}</li>
      ))}
    </ul>
  );
}

/** One rule that opens on click: Czech name, English name, body. */
export function Rule({ title, en, open = false, children }: { title: string; en?: string; open?: boolean; children: ReactNode }) {
  return (
    <details className="fold rule" open={open}>
      <summary>
        {title}
        {en && <span className="note" lang="en">{en}</span>}
      </summary>
      <div className="fold__body prose">{children}</div>
    </details>
  );
}

/* ─── Word lists ──────────────────────────────────────────────────── */

interface DictEntry {
  id: string;
  en: string;
  cs: string;
  example?: string;
  exampleCs?: string;
  /** What to read aloud (default: `en`). */
  say?: string;
  fav?: FavoriteItem['type'];
}

const STEP = 40;

/** A searchable list of words with pronunciation; long lists are shown in parts. */
export function DictList({ entries, placeholder = 'Hledat česky nebo anglicky', empty = 'Nic takového v seznamu není.' }: {
  entries: DictEntry[];
  placeholder?: string;
  /** Text when nothing is found (or the list is empty). */
  empty?: string;
}) {
  const { say } = useSpeaker();
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(STEP);
  const q = fold(query);
  const found = useMemo(() => (q ? entries.filter((e) => fold(`${e.en} ${e.cs}`).includes(q)) : entries), [entries, q]);
  return (
    <div className="sheet">
      <div className="border-b border-border p-2">
        <input
          type="search"
          className="field"
          placeholder={placeholder}
          aria-label={placeholder}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setLimit(STEP);
          }}
        />
      </div>
      {found.length === 0 && <p className="note p-4">{empty}</p>}
      <ul className="dict">
        {found.slice(0, limit).map((e) => (
          <li key={e.id}>
            <div className="dict__text">
              <span className="dict__head" lang="en">{e.en}</span> <span>{e.cs}</span>
              {e.example && <span className="dict__ex" lang="en">{e.example}</span>}
              {e.exampleCs && <span className="dict__ex">{cz(e.exampleCs)}</span>}
            </div>
            <Speak onClick={() => say(e.say ?? e.en)} label={`Přehrát: ${e.en}`} />
            {e.fav && <Star item={{ id: e.id, type: e.fav, text: e.en, translation: e.cs }} />}
          </li>
        ))}
      </ul>
      {found.length > limit && (
        <div className="border-t border-border p-2 text-center">
          <button type="button" className="btn btn--plain" onClick={() => setLimit((n) => n + STEP * 2)}>Ukázat další ({found.length - limit})</button>
        </div>
      )}
    </div>
  );
}
