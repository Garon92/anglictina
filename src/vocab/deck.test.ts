import { describe, expect, it } from 'vitest';
import { VOCABULARY } from '../data/vocabulary';
import { EARLY, LATE } from '../data/wordPriority';
import { createInitialSRSState, processReview } from '../srs';
import type { SRSState } from '../types';
import { LEARNING_ORDER, VOCAB_DECK, countNewToday, interleave, planDeck } from './deck';

const LIMITS = { newCardsPerDay: 8, maxReviewsPerDay: 20 };
const NOW = new Date(2026, 11, 24, 12).getTime();
const DAY = 86_400_000;

describe('order of new words', () => {
  it('contains every word exactly once', () => {
    expect(LEARNING_ORDER.length).toBe(VOCABULARY.length);
    expect(new Set(LEARNING_ORDER.map((w) => w.id)).size).toBe(VOCABULARY.length);
  });

  it('knows all the words it moves, and none both ways', () => {
    const all = new Set(VOCABULARY.map((w) => w.en));
    for (const w of [...EARLY, ...LATE]) expect(all.has(w), w).toBe(true);
    for (const w of EARLY) expect(LATE.has(w), w).toBe(false);
  });

  it('brings everyday words soon and specialist ones last', () => {
    const at = (en: string) => LEARNING_ORDER.findIndex((w) => w.en === en);
    expect(at('breakfast')).toBeLessThan(1300);
    expect(at('milk')).toBeLessThan(1300);
    expect(at('quadrillion')).toBeGreaterThan(2600);
  });
});

describe('today', () => {
  const known = (i: number, dueIn: number, interval: number): SRSState => ({
    ...createInitialSRSState(VOCABULARY[i].id, VOCAB_DECK),
    totalReviews: 3,
    intervalDays: interval,
    dueAt: NOW + dueIn * DAY,
    firstReviewAt: NOW - 30 * DAY,
  });

  it('offers what is due and the rest of the daily portion of new words', () => {
    const plan = planDeck([known(0, -1, 3), known(1, 2, 3)], [], LIMITS, NOW);
    expect(plan.due.map((s) => s.cardId)).toEqual([VOCABULARY[0].id]);
    expect(plan.fresh).toBe(8);
  });

  it('keeps to the limit of repetitions, but words being learned always come back', () => {
    const states = Array.from({ length: 30 }, (_, i) => known(i, -1, i < 5 ? 0 : 4));
    expect(planDeck(states, [], LIMITS, NOW).due.length).toBe(25);
  });

  it('counts words first met today as new, not as repeated', () => {
    const fresh = { ...processReview(createInitialSRSState(VOCABULARY[9].id, VOCAB_DECK), 3, NOW), firstReviewAt: NOW };
    const plan = planDeck([fresh], [{ cardId: VOCABULARY[9].id }], LIMITS, NOW);
    expect(plan.newToday).toBe(1);
    expect(plan.fresh).toBe(7);
    expect(plan.repeatedToday).toBe(0);
  });

  it('recognises first meetings also in records of the first version', () => {
    const met = { ...createInitialSRSState('a', VOCAB_DECK), totalReviews: 1, firstReviewAt: NOW - 3_600_000 };
    const known = { ...createInitialSRSState('b', VOCAB_DECK), totalReviews: 3, firstReviewAt: NOW - 5 * DAY };
    const old = { ...createInitialSRSState('c', VOCAB_DECK), totalReviews: 1 };
    expect(countNewToday([met, known, old], [{ cardId: 'c' }, { cardId: 'b' }], NOW)).toBe(2);
  });

  it('puts a new word after every two known ones', () => {
    expect(interleave([1, 2, 3, 4], ['a', 'b'] as never[])).toEqual([1, 2, 'a', 3, 4, 'b']);
    expect(interleave([], ['a', 'b'])).toEqual(['a', 'b']);
  });
});
