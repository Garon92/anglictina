import type { SRSState } from './types';
import { countLabel } from './kit/cz';
import { startOfDay } from './lib/dates';

/**
 * Spaced-repetition scheduler (SM-2 family) tuned for A1–B1 vocabulary.
 *
 * Grades:
 *   0 = Nevím            1 = legacy "wrong" (treated as 0)
 *   2 = S námahou        3 = Vím              4 = legacy "easy"
 * Grades ≥ 2 count as a successful recall.
 *
 * A word is learned in the session first: it stays there until it is known without effort, then
 * comes back tomorrow, in about three days, a week, three weeks… Day intervals are anchored to the
 * start of the local day, so "tomorrow" means from midnight, not exactly 24 hours later.
 */

type Grade = 0 | 1 | 2 | 3 | 4;

export const GRADE_AGAIN: Grade = 0;
export const GRADE_HARD: Grade = 2;
export const GRADE_GOOD: Grade = 3;
const GRADE_EASY: Grade = 4;

export const MIN_EASE = 1.3;
const MAX_EASE = 3.2;
const INITIAL_EASE = 2.5;
const MAX_INTERVAL_DAYS = 365;
/** A failed card comes back after this many ms (it is also re-queued within the session). */
export const RELEARN_DELAY_MS = 10 * 60_000;
/** Interval (days) from which a card counts as "mature" (well learned). */
export const MATURE_DAYS = 21;
/** Words the learner knew before are checked once after roughly this many days. */
const KNOWN_DAYS = 45;
/** Every effortless answer lets the ease of a once difficult word recover a little. */
const EASE_RECOVERY = 0.04;

const DAY_MS = 86_400_000;

function isPass(grade: number): boolean {
  return grade >= 2;
}

function dayDue(now: number, days: number): number {
  return startOfDay(now) + days * DAY_MS;
}

/** Number between −0.5 and 0.5 that is always the same for the same text. */
function spread(seed: string): number {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
  return (Math.abs(h) % 1000) / 1000 - 0.5;
}

/** ±5 % so cards learned together don't all come due on the same day. */
function fuzz(days: number, seed: string): number {
  return days < 3 ? days : Math.max(1, Math.round(days * (1 + spread(seed) * 0.1)));
}

/** The interval (days) a grade would produce; 0 = the word stays in today's session. */
export function nextIntervalDays(state: SRSState, grade: number): number {
  if (!isPass(grade)) return 0;
  const prev = state.intervalDays;
  const ease = state.ease || INITIAL_EASE;
  let days: number;
  if (prev < 1) {
    days = grade >= 4 ? 4 : grade === 3 ? 1 : 0;
  } else if (grade === 2) {
    days = Math.max(prev + 1, Math.round(prev * 1.2));
  } else if (grade >= 4) {
    days = Math.max(prev + 2, Math.round(prev * ease * 1.3));
  } else {
    days = Math.max(prev + 1, Math.round(prev * ease));
  }
  return Math.min(MAX_INTERVAL_DAYS, days);
}

export function processReview(state: SRSState, grade: number, now = Date.now()): SRSState {
  const totalReviews = state.totalReviews + 1;
  let { ease, lapses } = state;
  ease = ease || INITIAL_EASE;

  if (!isPass(grade)) {
    const wasGraduated = state.intervalDays >= 1;
    return {
      ...state,
      intervalDays: 0,
      ease: Math.max(MIN_EASE, ease - (wasGraduated ? 0.2 : 0)),
      lapses: lapses + (wasGraduated ? 1 : 0),
      lastGrade: grade,
      lastReviewAt: now,
      totalReviews,
      firstReviewAt: state.firstReviewAt ?? now,
      dueAt: now + RELEARN_DELAY_MS,
    };
  }

  const baseDays = nextIntervalDays(state, grade);
  const days = Math.min(MAX_INTERVAL_DAYS, fuzz(baseDays, `${state.cardId}:${totalReviews}`));
  if (grade === 2 && days > 0) ease = Math.max(MIN_EASE, ease - 0.15);
  else if (grade === 3 && ease < INITIAL_EASE) ease = Math.min(INITIAL_EASE, ease + EASE_RECOVERY);
  else if (grade >= 4) ease = Math.min(MAX_EASE, ease + 0.15);

  return {
    ...state,
    intervalDays: days,
    ease,
    lapses,
    lastGrade: grade,
    lastReviewAt: now,
    totalReviews,
    firstReviewAt: state.firstReviewAt ?? now,
    dueAt: days > 0 ? dayDue(now, days) : now + RELEARN_DELAY_MS,
  };
}

/**
 * "Už znám": the word is not taught, only checked once much later. `firstReviewAt: 0` marks it as
 * known from before, so it does not use up the daily number of new words. A page of words marked
 * together comes back spread over a month.
 */
export function markKnown(state: SRSState, now = Date.now()): SRSState {
  const days = Math.round(KNOWN_DAYS * (1 + spread(`${state.cardId}:known`) * 0.8));
  return {
    ...state,
    intervalDays: days,
    lastGrade: GRADE_EASY,
    lastReviewAt: now,
    totalReviews: Math.max(1, state.totalReviews),
    firstReviewAt: 0,
    dueAt: dayDue(now, days),
  };
}

export function createInitialSRSState(cardId: string, deckId: string): SRSState {
  return {
    cardId,
    deckId,
    dueAt: 0,
    intervalDays: 0,
    ease: INITIAL_EASE,
    lapses: 0,
    lastGrade: -1,
    lastReviewAt: 0,
    totalReviews: 0,
  };
}

type CardStage = 'new' | 'learning' | 'young' | 'mature';

export function cardStage(state: SRSState | undefined): CardStage {
  if (!state || state.totalReviews === 0) return 'new';
  if (state.intervalDays < 1) return 'learning';
  if (state.intervalDays < MATURE_DAYS) return 'young';
  return 'mature';
}

/** When a word comes back after a grade: "ještě dnes", "zítra", "za 5 dní", "za 3 týdny". */
export function intervalLabel(days: number): string {
  if (days <= 0) return 'ještě dnes';
  if (days === 1) return 'zítra';
  if (days < 14) return `za ${countLabel(days, 'den', 'dny', 'dní')}`;
  if (days < 45) return `za ${countLabel(Math.round(days / 7), 'týden', 'týdny', 'týdnů')}`;
  if (days < 330) return `za ${countLabel(Math.round(days / 30), 'měsíc', 'měsíce', 'měsíců')}`;
  return 'za rok';
}

/**
 * Re-insert a failed card later in the current session queue (learning step).
 * Returns a new array; the card is placed `gap` positions after the current one
 * (or at the end when the queue is short).
 */
export function requeue<T>(queue: T[], currentIndex: number, item: T, gap = 4): T[] {
  const pos = Math.min(queue.length, currentIndex + 1 + gap);
  const next = queue.slice();
  next.splice(pos, 0, item);
  return next;
}
