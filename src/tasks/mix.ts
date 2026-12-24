/** A round mixed from all kinds of practice, answered only by tapping. */
import { getAllSRSStates } from '../db';
import { shuffleArray } from '../utils';
import { LEARNING_ORDER, VOCAB_DECK, wordById } from '../vocab/deck';
import { wordTask } from './build/words';
import { loadSource, type DrillModule } from './registry';
import { getSeen } from './round';
import type { Entry, Level } from './types';

/** How many questions out of 24 come from where. */
const SHARES: [DrillModule | 'vocab', number][] = [
  ['vocab', 6],
  ['grammar', 5],
  ['prepositions', 3],
  ['phrasal_verbs', 2],
  ['articles', 2],
  ['idioms', 1],
  ['confusables', 2],
  ['czech_errors', 1],
  ['conditionals', 1],
  ['passive_voice', 1],
];

const WHOLE = SHARES.reduce((n, [, s]) => n + s, 0);

/** How many of `count` questions belong to each module (every part first gets its whole share). */
export function shares(count: number): Map<DrillModule | 'vocab', number> {
  const exact = SHARES.map(([m, s]) => ({ m, want: (s / WHOLE) * count }));
  const out = new Map(exact.map(({ m, want }) => [m, Math.floor(want)]));
  let left = count - [...out.values()].reduce((a, b) => a + b, 0);
  for (const { m } of [...exact].sort((a, b) => (b.want % 1) - (a.want % 1))) if (left-- > 0) out.set(m, out.get(m)! + 1);
  return out;
}

/** Answered by tapping, no keyboard needed. */
export const tapped = (e: Entry) => {
  const t = e.make();
  return t.kind === 'choice' || (t.kind === 'gaps' && !!t.bank);
};

interface MixOptions {
  count: number;
  /** Easier exercises only. */
  levels?: readonly Level[];
}

export async function mixRound({ count, levels }: MixOptions): Promise<Entry[]> {
  const picked = await Promise.all(
    [...shares(count)].map(async ([module, n]) => (n === 0 ? [] : module === 'vocab' ? vocabEntries(n) : drillEntries(module, n, levels))),
  );
  const out = picked.flat();
  // A module may run short (few exercises on the chosen level): words fill the rest.
  if (out.length < count) {
    const have = new Set(out.map((e) => e.id));
    out.push(...(await vocabEntries(count)).filter((e) => !have.has(e.id)).slice(0, count - out.length));
  }
  return shuffleArray(out);
}

async function drillEntries(module: DrillModule, n: number, levels?: readonly Level[]): Promise<Entry[]> {
  const [source, seen] = await Promise.all([loadSource(module), getSeen(module)]);
  const fits = source.entries.filter((e) => !levels || !e.level || levels.includes(e.level));
  const byAge = shuffleArray(fits).sort((a, b) => (seen[a.id] ?? 0) - (seen[b.id] ?? 0));
  const out: Entry[] = [];
  for (const e of byAge) {
    if (out.length === n) break;
    if (tapped(e)) out.push(e);
  }
  return out;
}

/** Words the learner has already met; at the very beginning the first ones of the deck. */
async function vocabEntries(n: number): Promise<Entry[]> {
  const states = await getAllSRSStates(VOCAB_DECK).catch(() => []);
  const met = states.filter((s) => s.totalReviews > 0).map((s) => wordById(s.cardId)).filter((w) => !!w);
  const pool = met.length >= n * 3 ? met : [...met, ...LEARNING_ORDER.slice(0, 120)];
  return shuffleArray([...new Set(pool)])
    .slice(0, n)
    .map((word, i) => ({ id: `${word.id}:${i % 3 === 2 ? 'cs' : 'en'}`, make: () => wordTask(word, i % 3 === 2 ? 'cs' : 'en') }));
}
