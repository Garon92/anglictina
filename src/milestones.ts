/** Long-term goals: one row each, with a box for every step reached. */
export interface MilestoneFacts {
  /** Finished daily lessons. */
  lessons: number;
  bestStreak: number;
  /** Words that have held for a while already. */
  words: number;
  /** Mastered chapters of the course. */
  chapters: number;
  texts: number;
  recordings: number;
  /** Mistakes repeated until they stuck. */
  fixed: number;
  /** Whole mock exams, and the best of them in points. */
  tests: number;
  points: number;
  /** Points the learner aims at. */
  goal: number;
}

export interface Milestone {
  id: string;
  name: string;
  value: number;
  steps: number[];
  /** Next step, or the last one when everything has been reached. */
  next: number;
  done: boolean;
}

export function milestones(f: MilestoneFacts): Milestone[] {
  const row = (id: string, name: string, value: number, steps: number[]): Milestone => {
    const next = steps.find((s) => value < s);
    return { id, name, value: Math.round(value), steps, next: next ?? steps[steps.length - 1], done: next === undefined };
  };
  return [
    row('words', 'Slova v paměti', f.words, [50, 100, 250, 500, 1000, 1500, 2000, 2800]),
    row('chapters', 'Zvládnuté kapitoly', f.chapters, [3, 6, 12, 18, 24, 30, 36]),
    row('lessons', 'Celé denní lekce', f.lessons, [1, 5, 15, 30, 60, 100, 200]),
    row('streak', 'Dní v řadě', f.bestStreak, [3, 7, 14, 30, 60, 100]),
    row('texts', 'Přečtené texty', f.texts, [3, 10, 20, 35, 50]),
    row('recordings', 'Nahrávky z poslechu', f.recordings, [5, 15, 30, 50]),
    row('fixed', 'Opravené chyby', f.fixed, [10, 50, 100, 250, 500]),
    row('tests', 'Celé testy nanečisto', f.tests, [1, 3, 5, 10]),
    row('points', 'Nejvíc bodů v testu', f.points, [...new Set([44, f.goal, 80, 90])].filter((n) => n >= 44).sort((a, b) => a - b)),
  ];
}
