import { loadSource } from '../tasks/registry';
import { tapped } from '../tasks/mix';
import { getSeen, pickRound } from '../tasks/round';
import type { Entry } from '../tasks/types';
import type { Chapter } from './chapters';
import { chapterEntries } from './state';

/** Tapping before putting words in order, that before typing, whole sentences at the end. */
function effort(e: Entry): number {
  const t = e.make();
  if (t.kind === 'choice' || t.kind === 'card' || (t.kind === 'gaps' && t.bank)) return 0;
  if (t.kind === 'order') return 1;
  return t.kind === 'text' && t.form === 'sentence' ? 3 : 2;
}

/** From easy to hard: the round is already sorted by level, inside one level the effort decides. */
export function ramp(round: readonly Entry[]): Entry[] {
  const at = new Map(round.map((e, i) => [e, i]));
  const cost = new Map(round.map((e) => [e, effort(e)]));
  return [...round].sort((a, b) => (a.level === b.level ? cost.get(a)! - cost.get(b)! : 0) || at.get(a)! - at.get(b)!);
}

/** Exercises for one round of a chapter; `easy` = only those answered by tapping, if there are enough. */
export async function chapterRound(c: Chapter, count: number, easy = false): Promise<Entry[]> {
  const [source, seen] = await Promise.all([loadSource(c.module), getSeen(c.module)]);
  let pool = chapterEntries(c, source.entries, count);
  if (easy) {
    const light = pool.filter(tapped);
    if (light.length >= count) pool = light;
  }
  return ramp(pickRound(pool, count, seen));
}
