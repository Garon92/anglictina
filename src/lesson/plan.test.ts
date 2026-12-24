import { describe, expect, it } from 'vitest';
import { SET_NAMES } from '../exam/names';
import { EXAM_SETS } from '../exam/sets';
import { keepPlan, pickText, planLesson, SIZES, sizeFor, STEP_ORDER, type Facts } from './plan';

const facts = (f: Partial<Facts> = {}): Facts => ({
  day: '2026-01-02',
  level: 'A1',
  newcomer: false,
  due: 25,
  fresh: 8,
  mistakes: 4,
  chapter: { id: 'articles', name: 'A, an, nebo the', no: 4, why: 'nová kapitola', isNew: true },
  second: { id: 'in-on-at', name: 'In, on, at', no: 5, why: 'nová kapitola', isNew: true },
  reading: { id: 'r1', title: 'My Family', words: 120, questions: 4 },
  listening: { id: 'l1', title: 'A Sunny Day', words: 60, questions: 3 },
  listenFirst: false,
  done: {},
  ...f,
});
const kinds = (size: 10 | 15 | 25 | 40, f?: Partial<Facts>) => planLesson(size, facts(f)).map((s) => s.kind);

describe('plan of the lesson', () => {
  it('has three to seven steps in a fixed order and roughly fits the chosen time', () => {
    for (const size of SIZES) {
      const steps = planLesson(size, facts());
      expect(steps.length).toBeGreaterThanOrEqual(3);
      expect(steps.length).toBeLessThanOrEqual(7);
      expect(steps.map((s) => STEP_ORDER.indexOf(s.kind))).toEqual(steps.map((s) => STEP_ORDER.indexOf(s.kind)).sort((a, b) => a - b));
      const minutes = steps.reduce((n, s) => n + s.minutes, 0);
      expect(minutes, `${size} min`).toBeGreaterThan(size * 0.65);
      expect(minutes, `${size} min`).toBeLessThan(size * 1.35);
    }
  });

  it('changes chapter and text in the shortest lesson', () => {
    expect(kinds(10, { day: '2026-01-02' })).not.toEqual(kinds(10, { day: '2026-01-03' }));
    for (const day of ['2026-01-02', '2026-01-03']) expect(kinds(10, { day }).filter((k) => k !== 'words' && k !== 'mistakes')).toHaveLength(1);
  });

  it('leaves out what does not wait', () => {
    expect(kinds(15, { due: 0, fresh: 0, mistakes: 0 })).toEqual(['chapter', 'reading']);
    expect(kinds(15, { listening: undefined, reading: undefined })).toEqual(['words', 'mistakes', 'chapter']);
  });

  it('the first one starts with sorting words and has no mix', () => {
    expect(kinds(25, { newcomer: true, due: 0, mistakes: 0 })).toEqual(['sort', 'words', 'chapter', 'reading']);
  });

  it('alternates reading and listening', () => {
    expect(kinds(15, { listenFirst: true })).toContain('listening');
    expect(kinds(15, { listenFirst: true })).not.toContain('reading');
    expect(kinds(40)).toEqual(expect.arrayContaining(['reading', 'listening']));
  });

  it('counts practice done elsewhere today', () => {
    const steps = planLesson(15, facts({ due: 0, fresh: 0, done: { words: { right: 9, total: 10 }, reading: { right: 3, total: 4 } } }));
    expect(steps.find((s) => s.kind === 'words')?.done).toEqual({ right: 9, total: 10 });
    expect(steps.find((s) => s.kind === 'reading')?.done).toEqual({ right: 3, total: 4 });
    expect(steps.find((s) => s.kind === 'chapter')?.done).toBeUndefined();
  });

  it('does not grow once it has been started', () => {
    const plan = planLesson(25, facts({ newcomer: true, due: 0, mistakes: 0 }));
    const later = planLesson(25, facts({ mistakes: 9, done: { reading: { right: 3, total: 4 } } }));
    const kept = keepPlan(plan, later);
    expect(kept.map((s) => s.kind)).toEqual(['sort', 'words', 'chapter', 'reading']);
    expect(kept.map((s) => !!s.done)).toEqual([false, false, false, true]);
  });

  it('takes the nearest length to the daily goal', () => {
    expect([5, 10, 15, 20, 25, 30, 45].map(sizeFor)).toEqual([10, 10, 15, 15, 25, 25, 40]);
  });
});

describe('choice of a text', () => {
  const items = [
    { id: 'b', level: 'B1' as const },
    { id: 'a2', level: 'A2' as const },
    { id: 'a1', level: 'A1' as const },
    { id: 'a1x', level: 'A1' as const },
  ];
  it('own level first, then easier, then harder; tried ones only at the end', () => {
    expect(pickText(items, {}, 'A1')?.id).toBe('a1');
    expect(pickText(items, { a1: { correct: 1, total: 4 } }, 'A1')?.id).toBe('a1x');
    expect(pickText(items, { a1: { correct: 1, total: 4 }, a1x: { correct: 4, total: 4 } }, 'A1')?.id).toBe('a2');
    expect(pickText(items, {}, 'B1')?.id).toBe('b');
    expect(pickText(items, { b: { correct: 4, total: 4 } }, 'B1')?.id).toBe('a2');
    const all = Object.fromEntries(items.map((x, i) => [x.id, { correct: i + 1, total: 5 }]));
    expect(pickText(items, all, 'A1')?.id).toBe('b');
    expect(pickText(items, all, 'A1', new Set(['b']))?.id).toBe('a2');
  });
});

it('short names of the mock exams match the exams', () => {
  expect(SET_NAMES).toEqual(Object.fromEntries(EXAM_SETS.map((s) => [s.id, s.title])));
});
