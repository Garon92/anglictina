import { useEffect, useMemo, useRef, useState } from 'react';
import { changeSRSStates, getAllSRSStates, kvGet, kvSet } from '../db';
import { useKeyboard } from '../hooks/useKeyboard';
import { countLabel } from '../kit';
import { enterFocusMode } from '../lib/activeSession';
import { playTap } from '../sounds';
import { createInitialSRSState, markKnown } from '../srs';
import type { VocabWord } from '../types';
import { Icon } from '../ui/icons';
import { Box } from '../ui/marks';
import { Meter } from '../ui/ui';
import { LEARNING_ORDER, VOCAB_DECK } from './deck';

const PAGE = 20;
const KEY = 'vocab:sorted';

/** How far in the list the learner has already sorted (0 = never). */
export const sortedUpTo = () => kvGet<number>(KEY).then((n) => n ?? 0).catch(() => 0);

/**
 * "Co už umíš": pages of words to tick off, so the cards teach only what is new. A tick shows the
 * translation, to check that it is really the meaning one had in mind.
 */
export function Sorter({ pages, onExit }: {
  /** Stop after this many pages (part of the first lesson). */
  pages?: number;
  onExit: (known: number) => void;
}) {
  const [list, setList] = useState<VocabWord[] | null>(null);
  const [page, setPage] = useState(0);
  const [known, setKnown] = useState<ReadonlySet<string>>(new Set());
  const stored = useRef(new Set<string>());
  const head = useRef<HTMLHeadingElement>(null);

  useEffect(() => enterFocusMode(), []);
  useEffect(() => {
    void Promise.all([getAllSRSStates(VOCAB_DECK), sortedUpTo()]).then(([states, from]) => {
      const seen = new Set(states.filter((s) => s.totalReviews > 0).map((s) => s.cardId));
      setList(LEARNING_ORDER.slice(from).filter((w) => !seen.has(w.id)));
    });
  }, []);

  const words = useMemo(() => list?.slice(page * PAGE, (page + 1) * PAGE) ?? [], [list, page]);

  if (!list) return null;

  const toggle = (id: string) => {
    const next = new Set(known);
    if (!next.delete(id)) next.add(id);
    setKnown(next);
    playTap();
  };

  /** Write down what changed on this page (one can come back and change one's mind). */
  async function store() {
    const add = words.filter((w) => known.has(w.id) && !stored.current.has(w.id));
    const drop = words.filter((w) => !known.has(w.id) && stored.current.has(w.id));
    await changeSRSStates(add.map((w) => markKnown(createInitialSRSState(w.id, VOCAB_DECK))), drop.map((w) => w.id));
    add.forEach((w) => stored.current.add(w.id));
    drop.forEach((w) => stored.current.delete(w.id));
  }

  async function next() {
    await store();
    const last = words[words.length - 1];
    if (last) await kvSet(KEY, LEARNING_ORDER.indexOf(last) + 1);
    if ((pages && page + 1 >= pages) || (page + 1) * PAGE >= list!.length) {
      onExit(stored.current.size);
      return;
    }
    setPage(page + 1);
    window.scrollTo({ top: 0 });
    head.current?.focus({ preventScroll: true });
  }

  async function exit() {
    await store();
    onExit(stored.current.size);
  }

  const here = words.filter((w) => known.has(w.id)).length;
  const all = words.length > 0 && here === words.length;
  const total = pages ? pages * PAGE : list.length;
  return (
    <div className="page page--mid cards">
      <SortKeys onNext={() => void next()} onExit={() => void exit()} />
      <div className="xbar">
        <button type="button" className="xbar__exit" onClick={() => void exit()} aria-label="Skončit" title="Skončit (Esc)">
          <Icon name="close" />
        </button>
        <span className="xbar__title">Třídění slov</span>
        <div className="xbar__track" aria-hidden="true">
          <div className="w-full"><Meter value={page * PAGE} max={total} /></div>
        </div>
        <span className="xbar__count">{pages ? `${page + 1} / ${pages}` : countLabel(known.size, 'slovo', 'slova', 'slov')}</span>
      </div>
      <h1 ref={head} tabIndex={-1} className="page__title outline-none">Která slova už umíš?</h1>
      <p className="page__sub mb-3">Klepni na každé, u kterého hned víš překlad. Ukáže se, ať si to ověříš. Ostatní se naučíš postupně.</p>
      <ul className="sorter sheet sheet--bleed">
        {words.map((w, i) => {
          const on = known.has(w.id);
          return (
            <li key={w.id}>
              <button type="button" className="sorter__one" aria-pressed={on} onClick={() => toggle(w.id)}>
                <Box state={on ? 'crossed' : 'empty'} draw={on} seed={i} />
                <span className="min-w-0">
                  <span className="sorter__en" lang="en">{w.en}</span>
                  <span className="sorter__cs">{on ? w.cs : '\u00a0'}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="wdo">
        {page > 0 && (
          <button type="button" className="btn btn--big btn--icon" onClick={() => setPage(page - 1)} aria-label="Předchozí slova" title="Předchozí slova"><Icon name="back" /></button>
        )}
        <button type="button" className="btn btn--big" onClick={() => setKnown(all ? new Set([...known].filter((id) => !words.some((w) => w.id === id))) : new Set([...known, ...words.map((w) => w.id)]))}>
          {all ? 'Žádné' : 'Všechna'}
        </button>
        <button type="button" className="btn btn--go btn--big flex-1" onClick={() => void next()}>
          {pages && page + 1 >= pages ? 'Hotovo' : 'Další slova'}
          <Icon name="next" />
        </button>
      </div>
    </div>
  );
}

function SortKeys({ onNext, onExit }: { onNext: () => void; onExit: () => void }) {
  useKeyboard({ Enter: onNext, Escape: onExit });
  return null;
}
