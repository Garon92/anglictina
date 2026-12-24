import { describe, expect, it } from 'vitest';
import { milestones, type MilestoneFacts } from './milestones';

const none: MilestoneFacts = { lessons: 0, bestStreak: 0, words: 0, chapters: 0, texts: 0, recordings: 0, fixed: 0, tests: 0, points: 0, goal: 60 };
const of = (f: Partial<MilestoneFacts>, id: string) => milestones({ ...none, ...f }).find((m) => m.id === id)!;

describe('milestones', () => {
  it('point to the next step', () => {
    expect(of({}, 'words')).toMatchObject({ value: 0, next: 50, done: false });
    expect(of({ words: 50 }, 'words').next).toBe(100);
    expect(of({ words: 99 }, 'words').next).toBe(100);
    expect(of({ chapters: 36 }, 'chapters')).toMatchObject({ next: 36, done: true });
  });

  it('include the pass mark and the goal of the learner, each once and in order', () => {
    expect(of({}, 'points').steps).toEqual([44, 60, 80, 90]);
    expect(of({ goal: 80 }, 'points').steps).toEqual([44, 80, 90]);
    expect(of({ goal: 44 }, 'points').steps).toEqual([44, 80, 90]);
    expect(of({ goal: 85, points: 50.6 }, 'points')).toMatchObject({ value: 51, next: 80 });
  });
});
