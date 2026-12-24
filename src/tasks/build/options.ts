import { shuffleArray, uniqueBy } from '../../utils';
import { countGaps, mergeGaps, norm, partsFor } from '../text';

/** Options given in the data: unique, containing the answer, shuffled. */
export function given(options: readonly string[], answer: string, keepOrder = false): { options: string[]; right: number } {
  const same = options.find((o) => norm(o) === norm(answer)) ?? answer;
  const unique = uniqueBy([...options, answer], norm);
  const list = keepOrder ? unique : shuffleArray(unique);
  return { options: list, right: list.indexOf(same) };
}

/** Two gaps next to each other become one when the options are written as one piece ("lived there"). */
export function promptFor(prompt: string, options: readonly string[]): string {
  const merged = mergeGaps(prompt);
  return options.every((o) => partsFor(o, countGaps(merged))) ? merged : prompt;
}

/** The answer and up to `n` wrong options from a pool, shuffled. */
export function distract(answer: string, pool: readonly string[], n = 3): { options: string[]; right: number } {
  const wrong = uniqueBy(shuffleArray(pool.filter((p) => p && norm(p) !== norm(answer))), norm).slice(0, n);
  const options = shuffleArray([answer, ...wrong]);
  return { options, right: options.indexOf(answer) };
}

/** Filter options from a dictionary of labels, only those that occur in the data. */
export function topicOptions(labels: Record<string, string>, used: Iterable<string>): { value: string; label: string }[] {
  const present = new Set(used);
  const known = Object.keys(labels).filter((k) => present.has(k));
  const rest = [...present].filter((k) => !(k in labels));
  return [...known, ...rest].map((value) => ({ value, label: labels[value] ?? value }));
}

const LEVELS = ['A1', 'A2', 'B1'] as const;

export function levelFilter(used: Iterable<string | undefined>) {
  const present = new Set(used);
  return {
    id: 'level' as const,
    label: 'Úroveň',
    all: 'Všechny',
    options: LEVELS.filter((l) => present.has(l)).map((l) => ({ value: l as string, label: l as string })),
  };
}
