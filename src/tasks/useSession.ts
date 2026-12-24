/**
 * One round of practice: counts answers, plays sounds, remembers mistakes and saves the session
 * exactly once — also when the learner leaves in the middle or closes the tab.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { setActiveSession } from '../lib/activeSession';
import { clearPendingSession, forgiveMistake, recordAnswer, recordMistakeReview, recordSession, savePendingSession } from '../progress';
import { playComplete, playCorrect, playIncorrect } from '../sounds';
import { toAnswer } from './check';
import { markSeen } from './round';
import type { Outcome, Task } from './types';

export interface Answered {
  task: Task;
  outcome: Outcome;
}

export interface Session {
  answers: Answered[];
  correct: number;
  start: () => void;
  answer: (task: Task, outcome: Outcome) => void;
  /** Free translation: the learner says the last answer was right as well. */
  claim: () => void;
  /** Save the session (once); returns the share of right answers. */
  finish: () => Promise<number>;
}

export interface SessionOptions {
  type?: string;
  tags?: string[];
  /** Answers are reviews of remembered mistakes: `key` of the mistake for a task. */
  mistakeKey?: (task: Task) => string | undefined;
  /** Leave without asking (the work is saved anyway). */
  silent?: boolean;
  /** No fanfare at the end (parts of the daily lesson). */
  quiet?: boolean;
  /** Games play their own sounds after each answer. */
  mute?: boolean;
  /** Do not keep the mistakes (test of the level). */
  forget?: boolean;
  onSaved?: () => void;
}

const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

export function useSession(module: string, options: SessionOptions = {}): Session {
  const [answers, setAnswers] = useState<Answered[]>([]);
  const [saved, setSaved] = useState(false);
  const list = useRef<Answered[]>([]);
  const [first] = useState(() => ({ id: newId(), startedAt: Date.now() }));
  const id = useRef(first.id);
  const startedAt = useRef(first.startedAt);
  const closed = useRef(false);
  const opts = useRef(options);
  useEffect(() => {
    opts.current = options;
  });

  const set = (next: Answered[]) => {
    list.current = next;
    setAnswers(next);
  };

  const start = useCallback(() => {
    id.current = newId();
    startedAt.current = Date.now();
    closed.current = false;
    set([]);
    setSaved(false);
  }, []);

  const save = useCallback(
    async (silent: boolean) => {
      const total = list.current.length;
      const correct = list.current.filter((a) => a.outcome.correct).length;
      const ratio = total ? correct / total : 0;
      if (closed.current) return ratio;
      closed.current = true;
      setSaved(true);
      if (total > 0) {
        if (!silent && !opts.current.quiet) playComplete(ratio);
        try {
          await recordSession({ module, type: opts.current.type, tags: opts.current.tags, startedAt: startedAt.current, total, correct, sid: id.current });
        } catch (e) {
          console.warn('recordSession failed', e);
        }
        opts.current.onSaved?.();
      }
      void clearPendingSession(id.current);
      return ratio;
    },
    [module],
  );

  const answer = useCallback(
    (task: Task, outcome: Outcome) => {
      set([...list.current, { task, outcome }]);
      if (!opts.current.mute) (outcome.correct ? playCorrect : playIncorrect)();
      const key = opts.current.mistakeKey?.(task);
      if (key) void recordMistakeReview(key, outcome.correct, outcome.user);
      else if (!opts.current.forget) void recordAnswer(toAnswer(task, outcome));
      void markSeen(task.module, task.id);
      void savePendingSession({
        id: id.current,
        module,
        type: opts.current.type,
        tags: opts.current.tags,
        startedAt: startedAt.current,
        updatedAt: Date.now(),
        total: list.current.length,
        correct: list.current.filter((a) => a.outcome.correct).length,
      });
    },
    [module],
  );

  const claim = useCallback(() => {
    const last = list.current[list.current.length - 1];
    if (!last || last.outcome.correct) return;
    set([...list.current.slice(0, -1), { ...last, outcome: { ...last.outcome, correct: true } }]);
    void forgiveMistake(last.task.module, last.task.id);
  }, []);

  // Unsaved answers: leaving asks first, then saves what has been done.
  const running = answers.length > 0 && !saved;
  useEffect(() => {
    if (!running) return;
    return setActiveSession({ id: id.current, confirm: !opts.current.silent, finalize: () => save(true).then(() => undefined) });
  }, [running, save]);

  useEffect(() => {
    const leave = () => {
      if (list.current.length > 0 && !closed.current) void save(true);
    };
    window.addEventListener('pagehide', leave);
    return () => {
      window.removeEventListener('pagehide', leave);
      leave();
    };
  }, [save]);

  const finish = useCallback(() => save(false), [save]);
  return { answers, correct: answers.filter((a) => a.outcome.correct).length, start, answer, claim, finish };
}
