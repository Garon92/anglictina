/** The main deck: what is waiting today and in which order words come. */
import { VOCABULARY } from '../data/vocabulary';
import { EARLY, LATE } from '../data/wordPriority';
import { getAllSRSStates, getReviewLogs } from '../db';
import { startOfDay } from '../lib/dates';
import { cardStage, createInitialSRSState } from '../srs';
import type { SRSState, UserSettings, VocabWord } from '../types';

export const VOCAB_DECK = 'vocab';

const BY_ID = new Map(VOCABULARY.map((w) => [w.id, w]));
export const wordById = (id: string) => BY_ID.get(id);

/**
 * Order in which new words are offered: by frequency, with everyday words mixed in from the start
 * (two after every three) and specialist ones at the very end.
 */
export const LEARNING_ORDER: VocabWord[] = (() => {
  const everyday = VOCABULARY.filter((w) => EARLY.has(w.en))
    // Shuffled the same way for everybody: colours or family one after another are harder to tell apart.
    .map((w, i) => ({ w, at: (i * 367) % 1009 }))
    .sort((a, b) => a.at - b.at)
    .map((x) => x.w);
  const frequent = VOCABULARY.filter((w) => !EARLY.has(w.en) && !LATE.has(w.en));
  const out: VocabWord[] = [];
  while (frequent.length || everyday.length) out.push(...frequent.splice(0, 3), ...everyday.splice(0, 2));
  return [...out, ...VOCABULARY.filter((w) => LATE.has(w.en))];
})();

export interface DeckOverview {
  /** Words that should be repeated now (within today's limit). */
  due: number;
  /** New words still planned for today. */
  fresh: number;
  /** Words introduced today. */
  newToday: number;
  /** Words repeated today that were learned earlier. */
  repeatedToday: number;
  learning: number;
  young: number;
  mature: number;
  /** All words met so far. */
  seen: number;
}

/** Cards first reviewed today (new words introduced today). */
export function countNewToday(states: SRSState[], logsToday: { cardId: string }[], now = Date.now()): number {
  const sod = startOfDay(now);
  // Older cards have no firstReviewAt: fall back to "only one review ever and it was today".
  const today = new Set(logsToday.map((l) => l.cardId));
  return states.filter((s) => (s.firstReviewAt !== undefined ? s.firstReviewAt >= sod : s.totalReviews <= 1 && today.has(s.cardId))).length;
}

type Limits = Pick<UserSettings, 'newCardsPerDay' | 'maxReviewsPerDay'>;

/** Pure part of the plan: which words are due and how many new ones are left for today. */
export function planDeck(states: SRSState[], logsToday: { cardId: string }[], limits: Limits, now = Date.now()) {
  const sod = startOfDay(now);
  const known = states.filter((s) => s.totalReviews > 0 && BY_ID.has(s.cardId));
  const byId = new Map(known.map((s) => [s.cardId, s]));
  const repeatedToday = new Set(
    logsToday.map((l) => l.cardId).filter((id) => {
      const s = byId.get(id);
      return !!s && (s.firstReviewAt !== undefined ? s.firstReviewAt < sod : s.totalReviews > 1);
    }),
  ).size;
  const waiting = known.filter((s) => s.dueAt <= now).sort((a, b) => a.dueAt - b.dueAt);
  // Words still being learned always come back, the daily limit applies to the rest.
  const relearn = waiting.filter((s) => s.intervalDays < 1);
  const repeat = waiting.filter((s) => s.intervalDays >= 1).slice(0, Math.max(0, limits.maxReviewsPerDay - repeatedToday));
  const newToday = countNewToday(known, logsToday, now);
  const fresh = Math.max(0, Math.min(limits.newCardsPerDay - newToday, VOCABULARY.length - known.length));
  return { due: [...relearn, ...repeat], fresh, newToday, repeatedToday, known };
}

async function loadPlan(limits: Limits, now = Date.now()) {
  const [states, logs] = await Promise.all([getAllSRSStates(VOCAB_DECK), getReviewLogs(startOfDay(now))]);
  return planDeck(states, logs.filter((l) => l.deckId === VOCAB_DECK), limits, now);
}

export async function getDeckOverview(limits: Limits): Promise<DeckOverview> {
  const plan = await loadPlan(limits);
  const stages = { new: 0, learning: 0, young: 0, mature: 0 };
  for (const s of plan.known) stages[cardStage(s)]++;
  return {
    due: plan.due.length,
    fresh: plan.fresh,
    newToday: plan.newToday,
    repeatedToday: plan.repeatedToday,
    learning: stages.learning,
    young: stages.young,
    mature: stages.mature,
    seen: plan.known.length,
  };
}

export interface Card {
  word: VocabWord;
  srs: SRSState;
  /** Shown for the first time ever. */
  isNew: boolean;
  /** How many times it was not known in this session. */
  fails: number;
}

export interface Deal {
  cards: Card[];
  /** Further new words, used when the learner already knows the offered ones. */
  reserve: VocabWord[];
}

interface DealOptions {
  /** New words on top of today's plan. */
  extra?: number;
  /** Upper limits for a short session (part of the daily lesson). */
  maxDue?: number;
  maxFresh?: number;
}

/** Cards for one session: what is due, with new words mixed in after every other card. */
export async function dealCards(limits: Limits, { extra = 0, maxDue = Infinity, maxFresh = Infinity }: DealOptions = {}): Promise<Deal> {
  const plan = await loadPlan(limits);
  const seen = new Set(plan.known.map((s) => s.cardId));
  const unseen = LEARNING_ORDER.filter((w) => !seen.has(w.id));
  const count = Math.min(plan.fresh, maxFresh) + extra;
  const due: Card[] = plan.due.slice(0, maxDue).map((srs) => ({ word: BY_ID.get(srs.cardId)!, srs, isNew: false, fails: 0 }));
  const fresh: Card[] = unseen.slice(0, count).map((word) => newCard(word));
  return { cards: interleave(due, fresh), reserve: unseen.slice(count) };
}

export const newCard = (word: VocabWord): Card => ({ word, srs: createInitialSRSState(word.id, VOCAB_DECK), isNew: true, fails: 0 });

/** Two known words, one new, so the start of the session is easy. */
export function interleave<T>(due: T[], fresh: T[]): T[] {
  const out: T[] = [];
  const news = [...fresh];
  for (const c of due) {
    out.push(c);
    if (out.length % 3 === 2 && news.length) out.push(news.shift()!);
  }
  return [...out, ...news];
}
