import { describe, expect, it } from 'vitest';
import { isDrillModule, loadSource } from '../tasks/registry';
import type { DrillSession } from '../types';
import { CHAPTERS } from './chapters';
import { pickRound } from '../tasks/round';
import { ramp } from './round';
import { belongs, chapterEntries, chapterStates, learnerLevel, nextChapter } from './state';

const chapter = (id: string) => CHAPTERS.find((c) => c.id === id)!;
let at = 1;
const session = (date: string, correct: number, total: number, tags: string[], module = 'grammar'): DrillSession => ({
  date, type: module, module, startedAt: at++, endedAt: at, totalItems: total, correctItems: correct, tags,
});

describe('chapters of the course', () => {
  it('there are twelve for each level, with different ids and names', () => {
    for (const level of ['A1', 'A2', 'B1']) expect(CHAPTERS.filter((c) => c.level === level)).toHaveLength(12);
    expect(new Set(CHAPTERS.map((c) => c.id)).size).toBe(36);
    expect(new Set(CHAPTERS.map((c) => c.name)).size).toBe(36);
  });

  it('have paired highlight marks and a wrong sentence that differs from the right one', () => {
    for (const c of CHAPTERS) {
      for (const en of [...(c.forms ?? []).map((f) => f[1]), ...c.examples.map((e) => e[0])]) expect((en.match(/\*/g) ?? []).length % 2, en).toBe(0);
      if (c.watch) expect(c.watch.wrong).not.toBe(c.watch.right);
    }
  });

  it('each finds enough exercises, and every topic it names exists', async () => {
    for (const c of CHAPTERS) {
      expect(isDrillModule(c.module), c.id).toBe(true);
      const { entries } = await loadSource(c.module);
      expect(chapterEntries(c, entries, 12).length, c.id).toBeGreaterThanOrEqual(12);
      for (const t of c.topics ?? []) expect(entries.some((e) => e.topic === t), `${c.id}: ${t}`).toBe(true);
      if (c.mode) expect(entries.some((e) => e.mode === c.mode), c.id).toBe(true);
    }
  });

  it('never jump from the basics to the hardest exercises', async () => {
    for (const c of CHAPTERS.filter((c) => c.level === 'A1')) {
      const { entries } = await loadSource(c.module);
      expect(chapterEntries(c, entries, 12).filter((e) => e.level === 'B1'), c.id).toHaveLength(0);
    }
  });

  it('go from tapping to typing within one level', async () => {
    const { entries } = await loadSource('grammar');
    const round = ramp(pickRound(chapterEntries(chapter('present-simple'), entries, 12), 12));
    const typed = round.map((e) => e.make().kind !== 'choice');
    expect(typed.indexOf(true) === -1 || !typed.slice(typed.indexOf(true)).includes(false)).toBe(true);
    expect(round).toHaveLength(12);
  });

  it('start with exercises of their own level', async () => {
    const { entries } = await loadSource('grammar');
    const a1 = chapterEntries(chapter('present-simple'), entries, 12);
    expect(a1.every((e) => e.level === 'A1')).toBe(true);
    const a2 = chapterEntries(chapter('comparatives'), entries, 10);
    expect(a2.some((e) => e.level === 'B1')).toBe(false);
  });
});

describe('progress in the course', () => {
  it('counts the lesson and free practice of the same topic, not other topics', () => {
    const c = chapter('past-simple');
    expect(belongs(session('2026-01-01', 1, 1, ['lesson', 'chapter:past-simple']), c)).toBe(true);
    expect(belongs(session('2026-01-01', 1, 1, ['past_simple', 'A1']), c)).toBe(true);
    expect(belongs(session('2026-01-01', 1, 1, ['present_simple']), c)).toBe(false);
    expect(belongs(session('2026-01-01', 1, 1, ['chapter:future', 'past_simple']), c)).toBe(false);
    expect(belongs(session('2026-01-01', 1, 1, ['past_simple'], 'articles'), c)).toBe(false);
  });

  it('a chapter is mastered at 8 of 10 and stays mastered', () => {
    const of = (list: DrillSession[]) => chapterStates(list)[0];
    const day = (d: string, right: number, total = 10) => session(d, right, total, ['chapter:present-simple']);
    expect(of([])).toMatchObject({ done: false, total: 0, lastDay: '' });
    expect(of([day('2026-01-01', 7)]).done).toBe(false);
    expect(of([day('2026-01-01', 5, 5)]).done).toBe(false); // too few answers
    expect(of([day('2026-01-01', 5, 5), day('2026-01-02', 4, 5)])).toMatchObject({ done: true, right: 9, total: 10, lastDay: '2026-01-02' });
    expect(of([day('2026-01-01', 9), day('2026-02-01', 3)])).toMatchObject({ done: true, right: 3, total: 10 });
  });

  it('offers new chapters in order and repeats a weak one after a day off', () => {
    const day = (d: string, id: string, right: number) => session(d, right, 10, [`chapter:${id}`]);
    const next = (list: DrillSession[], today: string, level: 'A1' | 'A2' | 'B1' = 'A1') => nextChapter(chapterStates(list), level, today).state.chapter.id;
    expect(next([], '2026-01-01')).toBe('present-simple');
    expect(next([], '2026-01-01', 'A2')).toBe('comparatives');
    const weak = [day('2026-01-01', 'present-simple', 5)];
    expect(next(weak, '2026-01-01')).toBe('word-order');
    expect(next(weak, '2026-01-02')).toBe('word-order');
    const two = [...weak, day('2026-01-02', 'word-order', 9)];
    expect(next(two, '2026-01-03')).toBe('present-simple');
    expect(next([...two, day('2026-01-03', 'present-simple', 9)], '2026-01-04')).toBe('questions');
  });

  it('refreshes the weakest or oldest one when everything is mastered', () => {
    const all = CHAPTERS.map((c, i) => session(`2026-01-${String((i % 28) + 1).padStart(2, '0')}`, 9, 10, [`chapter:${c.id}`]));
    expect(nextChapter(chapterStates(all), 'B1', '2026-03-01')).toMatchObject({ why: 'připomenutí' });
    const weak = [...all, session('2026-02-20', 2, 10, ['chapter:passive'])];
    expect(nextChapter(chapterStates(weak), 'B1', '2026-03-01').state.chapter.id).toBe('passive');
  });

  it('level comes from the test or from mastered chapters', () => {
    expect(learnerLevel(chapterStates([]))).toBe('A1');
    expect(learnerLevel(chapterStates([]), { diagnosticScores: [{ date: '2026-01-01', score: 30, maxScore: 60 }] })).toBe('A2');
    const basics = CHAPTERS.slice(0, 9).map((c) => session('2026-01-01', 10, 10, [`chapter:${c.id}`]));
    expect(learnerLevel(chapterStates(basics))).toBe('A2');
  });
});
