/** How far the learner is in the course: worked out from the saved sessions, nothing is stored twice. */
import { DIAGNOSTIC_SCORING } from '../data/diagnostic';
import { dayKey, daysBetween } from '../lib/dates';
import { sessionModule } from '../modules';
import type { Entry, Level } from '../tasks/types';
import type { DrillSession, UserStats } from '../types';
import { CHAPTERS, type Chapter } from './chapters';

/** The last answers that decide whether a chapter is mastered. */
const WINDOW = 10;
const ENOUGH = 8;
const GOOD = 0.8;
const RANK: Record<Level, number> = { A1: 0, A2: 1, B1: 2 };
const LEVELS: readonly Level[] = ['A1', 'A2', 'B1'];

export interface ChapterState {
  chapter: Chapter;
  no: number;
  /** Result of the last round or rounds (about ten answers). */
  right: number;
  total: number;
  /** '' = never tried. */
  lastDay: string;
  /** Mastered at least once; a worse day later does not take it back. */
  done: boolean;
}

export const chapterTag = (id: string) => `chapter:${id}`;

/** Does a saved session belong to the chapter? Free practice of the same topic counts as well. */
export function belongs(s: DrillSession, c: Chapter): boolean {
  const tags = s.tags ?? [];
  const tagged = tags.find((t) => t.startsWith('chapter:'));
  if (tagged) return tagged === chapterTag(c.id);
  if (sessionModule(s) !== c.module) return false;
  return (
    (!c.topics || c.topics.some((t) => tags.includes(t))) &&
    (!c.mode || tags.includes(c.mode)) &&
    (!c.levels || c.levels.some((l) => tags.includes(l)))
  );
}

export function chapterStates(sessions: readonly DrillSession[]): ChapterState[] {
  const ordered = [...sessions].sort((a, b) => a.startedAt - b.startedAt);
  return CHAPTERS.map((chapter, i) => {
    const own = ordered.filter((s) => s.totalItems > 0 && belongs(s, chapter));
    let done = false;
    let right = 0;
    let total = 0;
    for (let end = 0; end < own.length; end++) {
      right = 0;
      total = 0;
      for (let k = end; k >= 0 && total < WINDOW; k--) {
        right += own[k].correctItems;
        total += own[k].totalItems;
      }
      if (total >= ENOUGH && right / total >= GOOD) done = true;
    }
    return { chapter, no: i + 1, right, total, lastDay: own[own.length - 1]?.date ?? '', done };
  });
}

const START: Record<Level, number> = { A1: 0, A2: 12, B1: 24 };

/** Level for the choice of texts and exercises: the last test, or what has been mastered since. */
export function learnerLevel(states: readonly ChapterState[], stats?: Pick<UserStats, 'diagnosticScores'>): Level {
  const last = stats?.diagnosticScores?.slice(-1)[0];
  let rank = last ? RANK[DIAGNOSTIC_SCORING.getLevel(last.score)] : 0;
  for (const level of ['A1', 'A2'] as const) {
    if (states.filter((s) => s.chapter.level === level && s.done).length >= 9) rank = Math.max(rank, RANK[level] + 1);
  }
  return LEVELS[rank];
}

interface NextChapter {
  state: ChapterState;
  why: string;
}

/**
 * What to do today: a chapter that did not go well comes back after a day off, otherwise the first
 * new one. When everything is mastered, the oldest and weakest are refreshed.
 */
export function nextChapter(states: readonly ChapterState[], level: Level, today = dayKey()): NextChapter {
  const free = states.filter((s) => s.lastDay !== today);
  const pool = free.length ? free : states;
  const ahead = pool.filter((s) => !s.done && s.no > START[level]);
  const again = (s: ChapterState): NextChapter => ({ state: s, why: `minule ${s.right} z ${s.total}, zkus to znovu` });

  const tried = ahead.filter((s) => s.lastDay).sort((a, b) => a.lastDay.localeCompare(b.lastDay));
  if (tried[0] && daysBetween(tried[0].lastDay, today) >= 2) return again(tried[0]);
  const fresh = ahead.find((s) => !s.lastDay);
  if (fresh) return { state: fresh, why: 'nová kapitola' };
  if (tried[0]) return again(tried[0]);

  const skipped = pool.find((s) => !s.done);
  if (skipped) return skipped.lastDay ? again(skipped) : { state: skipped, why: 'doplnění základů' };

  const share = (s: ChapterState) => s.right / Math.max(1, s.total);
  const oldest = [...pool].sort((a, b) => a.lastDay.localeCompare(b.lastDay));
  const weak = oldest.find((s) => share(s) < GOOD);
  return { state: weak ?? oldest[0], why: 'připomenutí' };
}

/** Exercises of a chapter: its own level, one level up when there are few, everything only when it cannot be helped. */
export function chapterEntries(c: Chapter, entries: readonly Entry[], count: number): Entry[] {
  const own = entries.filter(
    (e) => (!c.topics || c.topics.includes(e.topic ?? '')) && (!c.mode || e.mode === c.mode) && (!c.levels || (!!e.level && c.levels.includes(e.level))),
  );
  const upTo = (rank: number) => own.filter((e) => !e.level || RANK[e.level] <= rank);
  const easy = upTo(RANK[c.level]);
  if (easy.length >= count * 2) return easy;
  const wider = upTo(RANK[c.level] + 1);
  return wider.length >= count ? wider : own;
}
