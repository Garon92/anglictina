import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useSpeaker } from '../hooks/useSpeaker';
import { countLabel } from '../kit';
import { fold } from '../lib/fold';
import { find, type Hit, type Kind } from '../search/find';
import { Star } from '../ui/Star';
import { Label, PageHead, Row, Speak } from '../ui/ui';

const TRY = ['dům', 'went', 'give up', 'předložky', 'make', 'present perfect'];
const FEW = 6;
const MORE = 30;

export default function Search() {
  const [params, setParams] = useSearchParams();
  const asked = params.get('q') ?? '';
  const [query, setQuery] = useState(asked);
  const [more, setMore] = useState<Partial<Record<Kind, number>>>({});
  const input = useRef<HTMLInputElement>(null);
  const deferred = useDeferredValue(query);
  const found = useMemo(() => find(deferred), [deferred]);
  const q = fold(deferred);

  useEffect(() => input.current?.focus({ preventScroll: true }), []);
  // The query stays in the address, so Back from a rule returns to the results.
  useEffect(() => {
    const next = query.trim();
    if (next === asked) return;
    const t = window.setTimeout(() => setParams(next ? { q: next } : {}, { replace: true, preventScrollReset: true }), 300);
    return () => window.clearTimeout(t);
  }, [query, asked, setParams]);

  function change(v: string) {
    setQuery(v);
    setMore({});
  }

  return (
    <div className="page">
      <PageHead back="/practice" title="Slovník a hledání" />
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          input.current?.blur();
        }}
      >
        <input
          ref={input}
          type="search"
          className="field"
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          placeholder="Hledat česky nebo anglicky"
          aria-label="Hledat česky nebo anglicky"
          value={query}
          onChange={(e) => change(e.target.value)}
        />
      </form>
      <p className="sr-only" aria-live="polite">{q.length > 1 && countLabel(found.total, 'výsledek', 'výsledky', 'výsledků')}</p>
      {q.length < 2 && (
        <>
          <p className="note mt-3">Háčky a čárky psát nemusíš. Najdou se i tvary jako <span lang="en">went</span> nebo <span lang="en">children</span>, pravidla a cvičení.</p>
          <p className="mt-2 flex flex-wrap gap-1.5">
            {TRY.map((t) => (
              <button key={t} type="button" className="btn btn--small" onClick={() => change(t)}>{t}</button>
            ))}
          </p>
        </>
      )}
      {q.length > 1 && found.total === 0 && (
        <div className="sheet sheet--pad mt-3">
          <p>„{deferred.trim()}“ ve slovníku není.</p>
          <p className="note mt-1">Zkus kratší kus slova nebo ho napiš česky.</p>
          <Link to={`/custom-words?en=${encodeURIComponent(deferred.trim())}`} className="btn mt-3">Zapsat do vlastních slovíček</Link>
        </div>
      )}
      {found.formOf && (
        <p className="note mt-3">
          <span lang="en">{deferred.trim()}</span> je tvar slova <b lang="en">{found.formOf.en}</b>.
        </p>
      )}
      {found.groups.map(({ kind, title, hits }) => {
        const limit = more[kind] ?? FEW;
        return (
          <section key={kind} className="found">
            <Label side={hits.length > 1 ? <span className="note font-normal">{hits.length}</span> : undefined}>{title}</Label>
            <div className="sheet">
              <ul className={kind === 'rule' || kind === 'page' ? 'rows' : 'dict'}>
                {hits.slice(0, limit).map((h) => <Result key={h.id} hit={h} q={q} />)}
              </ul>
              {hits.length > limit && (
                <div className="border-t border-border p-1 text-center">
                  <button type="button" className="btn btn--plain btn--small" onClick={() => setMore({ ...more, [kind]: limit + MORE })}>Ukázat další ({hits.length - limit})</button>
                </div>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function Result({ hit, q }: { hit: Hit; q: string }) {
  const { say } = useSpeaker();
  if (hit.to) {
    return (
      <li>
        <Row to={hit.to} name={<Marked text={hit.cs} q={q} />} desc={hit.kind === 'rule' ? <span lang="en"><Marked text={hit.en} q={q} /></span> : hit.en} />
      </li>
    );
  }
  return (
    <li>
      <div className="dict__text">
        <span className="dict__head" lang="en"><Marked text={hit.en} q={q} /></span> <span><Marked text={hit.cs} q={q} /></span>
        {hit.example && <span className="dict__ex" lang="en">{hit.example}</span>}
        {hit.exampleCs && <span className="dict__ex">{hit.exampleCs}</span>}
      </div>
      <Speak onClick={() => say(hit.say ?? hit.en)} label={`Přehrát: ${hit.en}`} />
      {hit.fav && <Star item={{ ...hit.fav, text: hit.en, translation: hit.cs }} />}
    </li>
  );
}

/** Underline the part that matches, also when the query has no diacritics. */
function Marked({ text, q }: { text: string; q: string }) {
  const chars = [...text];
  const at: number[] = [];
  let plain = '';
  chars.forEach((c, i) => {
    for (const f of c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()) {
      plain += f;
      at.push(i);
    }
  });
  const from = plain.indexOf(q);
  if (from < 0 || !q) return text;
  const start = at[from];
  const end = at[from + q.length - 1] + 1;
  return (
    <>
      {chars.slice(0, start).join('')}
      <mark className="hit">{chars.slice(start, end).join('')}</mark>
      {chars.slice(end).join('')}
    </>
  );
}
