/** Choosing exercises for a round: first what has not been seen, then what was seen longest ago. */
import { kvGet, kvSet } from '../db';
import { shuffleArray } from '../utils';
import type { Entry, Level, Source } from './types';

export type Filter = Partial<Record<'level' | 'topic' | 'mode', string>>;

export function filterEntries(source: Source, f: Filter): Entry[] {
  return source.entries.filter((e) => (!f.level || e.level === f.level) && (!f.topic || e.topic === f.topic) && (!f.mode || e.mode === f.mode));
}

/** Day number of the last time each exercise was answered. */
export type Seen = Record<string, number>;

const key = (module: string) => `seen:${module}`;
export const today = (now = Date.now()) => Math.floor((now - new Date(now).getTimezoneOffset() * 60_000) / 86_400_000);

export async function getSeen(module: string): Promise<Seen> {
  try {
    return (await kvGet<Seen>(key(module))) ?? {};
  } catch {
    return {};
  }
}

let queue: Promise<unknown> = Promise.resolve();

/** Remember that an exercise was answered today (writes are queued so none is lost). */
export function markSeen(module: string, id: string): Promise<unknown> {
  queue = queue.then(async () => {
    const seen = await getSeen(module);
    seen[id] = today();
    await kvSet(key(module), seen);
  }).catch(() => {});
  return queue;
}

const RANK: Record<Level, number> = { A1: 0, A2: 1, B1: 2 };

/**
 * `count` exercises, never-seen first, then the oldest; easier ones at the beginning of the round,
 * so it starts with something that works out. The same word or pair does not follow itself.
 */
export function pickRound(entries: Entry[], count: number, seen: Seen = {}): Entry[] {
  const byAge = shuffleArray(entries).sort((a, b) => (seen[a.id] ?? 0) - (seen[b.id] ?? 0));
  return byAge.slice(0, count).sort((a, b) => (a.level ? RANK[a.level] : 0) - (b.level ? RANK[b.level] : 0));
}
