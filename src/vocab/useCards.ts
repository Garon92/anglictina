/** A session with word cards: grading, coming back within the session, undo, saving. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { addReviewLog, changeSRSStates, deleteReviewLog, getAllSRSStates, getStats, saveSRSState, saveStats } from '../db';
import { setActiveSession } from '../lib/activeSession';
import { clearPendingSession, recordSession, savePendingSession } from '../progress';
import { playCorrect, playIncorrect, playTap } from '../sounds';
import { GRADE_AGAIN, GRADE_GOOD, GRADE_HARD, markKnown, processReview, requeue } from '../srs';
import type { SRSState, VocabWord } from '../types';
import { VOCAB_DECK, newCard, type Card, type Deal } from './deck';

/** `learn` and `known` answer a new word, the other three a question. */
export type Reply = 'again' | 'hard' | 'good' | 'learn' | 'known';

const GRADES = { again: GRADE_AGAIN, hard: GRADE_HARD, good: GRADE_GOOD, learn: GRADE_AGAIN } as const;
/** After how many other cards a word comes back in the session. */
const BACK_IN = { again: 3, hard: 5, learn: 4 } as const;
/** A word that is not known this many times is left for next time. */
const MAX_FAILS = 3;
/** New words known already are replaced by others, but not endlessly. */
const MAX_SWAPS = 25;

export interface Tally {
  answered: number;
  right: number;
  /** Words introduced / not known at least once / marked as known, in order. */
  learned: VocabWord[];
  hard: VocabWord[];
  known: number;
}

const EMPTY: Tally = { answered: 0, right: 0, learned: [], hard: [], known: 0 };

interface State {
  queue: Card[];
  at: number;
  reserve: VocabWord[];
  tally: Tally;
}

interface Undo {
  state: State;
  prev: SRSState;
  logId?: number;
}

export function useCards(deal: Deal, { quiet = false }: { quiet?: boolean } = {}) {
  const [state, setState] = useState<State>(() => ({ queue: deal.cards, at: 0, reserve: deal.reserve, tally: EMPTY }));
  const [undo, setUndo] = useState<Undo[]>([]);
  const [done, setDone] = useState(false);
  const live = useRef(state);
  const busy = useRef(false);
  const saved = useRef(false);
  const [startedAt] = useState(Date.now);
  const id = `vocab-${startedAt.toString(36)}`;

  const put = (s: State) => {
    live.current = s;
    setState(s);
  };

  /** Save the session once: at the end, on leaving, or when the tab closes. */
  const save = useCallback(async () => {
    const { answered, right, learned, known } = live.current.tally;
    if (saved.current) return;
    saved.current = true;
    if (answered > 0) {
      await recordSession({ module: 'vocab', type: 'vocab', startedAt, total: answered, correct: right, tags: ['srs'], sid: id });
    }
    if (answered + learned.length + known > 0) {
      const states = await getAllSRSStates(VOCAB_DECK);
      const stats = await getStats();
      await saveStats({ ...stats, totalCardsLearned: states.filter((s) => s.totalReviews > 0).length });
    }
    void clearPendingSession(id);
  }, [id, startedAt]);

  /** Apply an answer to the current card and save it; the next card comes with `next()`. */
  const reply = useCallback(
    async (kind: Reply): Promise<void> => {
      const s = live.current;
      const card = s.queue[s.at];
      if (!card || busy.current) return;
      busy.current = true;
      try {
        const prev = card.srs;
        const srs = kind === 'known' ? markKnown(prev) : processReview(prev, GRADES[kind]);
        await saveSRSState(srs);
        const asked = kind === 'again' || kind === 'hard' || kind === 'good';
        const logId = asked ? await addReviewLog({ timestamp: Date.now(), cardId: card.word.id, deckId: VOCAB_DECK, grade: GRADES[kind], responseMs: 0 }) : undefined;
        if (!quiet) (kind === 'again' ? playIncorrect : kind === 'learn' || kind === 'known' ? playTap : playCorrect)();

        const after: Card = { ...card, srs, isNew: false, fails: card.fails + (kind === 'again' ? 1 : 0) };
        let queue = s.queue.map((c, i) => (i === s.at ? { ...after, isNew: card.isNew, fails: card.fails } : c));
        let reserve = s.reserve;
        if (kind !== 'known' && kind !== 'good' && srs.intervalDays < 1 && after.fails < MAX_FAILS) queue = requeue(queue, s.at, after, BACK_IN[kind]);
        if (kind === 'known' && reserve.length && s.tally.known < MAX_SWAPS) {
          queue = requeue(queue, s.at, newCard(reserve[0]), 1);
          reserve = reserve.slice(1);
        }
        const t = s.tally;
        const tally: Tally = {
          answered: t.answered + (asked ? 1 : 0),
          right: t.right + (asked && kind !== 'again' ? 1 : 0),
          learned: kind === 'learn' ? [...t.learned, card.word] : t.learned,
          hard: kind === 'again' && !t.hard.includes(card.word) ? [...t.hard, card.word] : t.hard,
          known: t.known + (kind === 'known' ? 1 : 0),
        };
        setUndo((u) => [...u.slice(-29), { state: s, prev, logId }]);
        put({ ...s, queue, reserve, tally });
        if (tally.answered > 0) {
          void savePendingSession({ id, module: 'vocab', type: 'vocab', tags: ['srs'], startedAt, updatedAt: Date.now(), total: tally.answered, correct: tally.right });
        }
      } finally {
        busy.current = false;
      }
    },
    [quiet, id, startedAt],
  );

  const next = useCallback(async () => {
    const s = live.current;
    if (s.at + 1 < s.queue.length) {
      put({ ...s, at: s.at + 1 });
      return;
    }
    await save();
    setDone(true);
  }, [save]);

  /** Take the last answer back. */
  const back = useCallback(async () => {
    const last = undo[undo.length - 1];
    if (!last || busy.current || saved.current) return;
    busy.current = true;
    try {
      if (last.prev.totalReviews === 0) await changeSRSStates([], [last.prev.cardId]);
      else await saveSRSState(last.prev);
      if (last.logId !== undefined) await deleteReviewLog(last.logId);
      setUndo((u) => u.slice(0, -1));
      put(last.state);
    } finally {
      busy.current = false;
    }
  }, [undo]);

  // Every answer is stored at once; leaving in the middle only closes the session.
  const running = !done && state.tally.answered + state.tally.learned.length + state.tally.known > 0;
  useEffect(() => {
    if (!running) return;
    return setActiveSession({
      id,
      confirm: true,
      title: 'Skončit teď?',
      message: 'Co je hotové, zůstane uložené. Zbylé kartičky počkají.',
      confirmLabel: 'Skončit',
      finalize: save,
    });
  }, [running, save, id]);
  useEffect(() => {
    const leave = () => {
      if (live.current.tally.answered > 0 && !saved.current) void save();
    };
    window.addEventListener('pagehide', leave);
    return () => {
      window.removeEventListener('pagehide', leave);
      leave();
    };
  }, [save]);

  const words = new Set(state.queue.map((c) => c.word.id));
  const waiting = new Set(state.queue.slice(state.at).map((c) => c.word.id));
  return {
    card: done ? undefined : state.queue[state.at],
    at: state.at,
    tally: state.tally,
    done,
    /** Words finished for today and all words of the session. */
    finished: words.size - waiting.size,
    total: words.size,
    canUndo: undo.length > 0,
    reply,
    next,
    back,
    save,
  };
}
