/** A round made of remembered mistakes, each asked again in its original form. */
import { shuffleArray } from '../utils';
import type { MistakeItem } from '../types';
import { restoreTask } from './registry';
import type { Task } from './types';

export const MISTAKE_ROUND = 15;

export interface MistakeEntry {
  make: () => Task;
}

/** At most `count` of them, those waiting longest first, in random order. */
export async function mistakeRound(items: readonly MistakeItem[], count = MISTAKE_ROUND): Promise<MistakeEntry[]> {
  const picked = shuffleArray([...items].sort((a, b) => a.dueAt - b.dueAt).slice(0, count));
  const tasks = await Promise.all(picked.map(restoreTask));
  return tasks.map((task) => ({ make: () => task }));
}

export const mistakeKeyOf = (task: Task) => `${task.module}:${task.id}`;
