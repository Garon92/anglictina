/** What belongs to a lesson of a given length. No database here, everything comes in as facts. */
import type { BestMap } from '../tasks/best';
import type { Level } from '../tasks/types';

export const SIZES = [10, 15, 25, 40] as const;
export type Size = (typeof SIZES)[number];

export type StepKind = 'sort' | 'words' | 'mistakes' | 'chapter' | 'reading' | 'listening' | 'second' | 'mix';
export const STEP_ORDER: readonly StepKind[] = ['sort', 'words', 'mistakes', 'chapter', 'reading', 'listening', 'second', 'mix'];

export interface Result {
  right: number;
  total: number;
}

export interface Step {
  kind: StepKind;
  name: string;
  note: string;
  /** The name is English (title of a text). */
  en?: string;
  /** Chapter, text or recording. */
  ref?: string;
  /** Exercises, or old words with cards. */
  count: number;
  /** New words with cards. */
  fresh?: number;
  minutes: number;
  done?: Result;
}

interface TextFacts {
  id: string;
  title: string;
  words: number;
  questions: number;
}

interface ChapterFacts {
  id: string;
  name: string;
  no: number;
  why: string;
  isNew: boolean;
}

export interface Facts {
  day: string;
  level: Level;
  /** Knows (almost) no words yet and has not sorted any. */
  newcomer: boolean;
  due: number;
  fresh: number;
  mistakes: number;
  chapter: ChapterFacts;
  /** One more chapter for the longest lesson. */
  second?: ChapterFacts;
  reading?: TextFacts;
  listening?: TextFacts;
  /** Listening was practised longer ago than reading. */
  listenFirst: boolean;
  /** Practised today outside the lesson. */
  done: Partial<Record<Exclude<StepKind, 'sort'>, Result>>;
}

const AMOUNTS: Record<Size, { due: number; fresh: number; mistakes: number; tasks: number; mix: number }> = {
  10: { due: 20, fresh: 5, mistakes: 6, tasks: 8, mix: 0 },
  15: { due: 30, fresh: 6, mistakes: 8, tasks: 10, mix: 0 },
  25: { due: 45, fresh: 10, mistakes: 10, tasks: 12, mix: 10 },
  40: { due: 60, fresh: 15, mistakes: 15, tasks: 15, mix: 20 },
};

export const SORT_PAGES = 3;

export const sizeFor = (minutes: number): Size => (minutes <= 12 ? 10 : minutes <= 20 ? 15 : minutes <= 32 ? 25 : 40);

const minutes = (seconds: number) => Math.max(1, Math.round(seconds / 60));
const form = (n: number, one: string, few: string, many: string) => (n === 1 ? one : n >= 2 && n <= 4 ? few : many);

/** Even days for the chapter, odd ones for a text (the shortest lesson has room for one of them). */
const isOdd = (day: string) => Math.floor(Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10)) / 86_400_000) % 2 === 1;

export function planLesson(size: Size, f: Facts): Step[] {
  const n = AMOUNTS[size];
  const steps: Step[] = [];

  if (f.newcomer) {
    steps.push({ kind: 'sort', name: 'Která slova už umíš', note: 'ať se neučíš, co dávno znáš', count: SORT_PAGES * 20, minutes: 2 });
  }

  const due = Math.min(n.due, f.due);
  const fresh = Math.min(n.fresh, f.fresh);
  if (due + fresh > 0 || f.done.words) {
    steps.push({
      kind: 'words',
      name: 'Slovíčka',
      note: [due > 0 && `${due} k opakování`, fresh > 0 && `${fresh} ${form(fresh, 'nové', 'nová', 'nových')}`].filter(Boolean).join(', '),
      count: due,
      fresh,
      minutes: minutes(due * 9 + fresh * 25),
      done: due + fresh === 0 ? f.done.words : undefined,
    });
  }

  const mistakes = Math.min(n.mistakes, f.mistakes);
  if (mistakes > 0 || f.done.mistakes) {
    steps.push({
      kind: 'mistakes',
      name: 'Opakování chyb',
      note: `${mistakes} ${form(mistakes, 'úloha, která nevyšla', 'úlohy, které nevyšly', 'úloh, které nevyšly')}`,
      count: mistakes,
      minutes: minutes(mistakes * 20),
      done: mistakes === 0 ? f.done.mistakes : undefined,
    });
  }

  const texts = [f.listenFirst ? 'listening' : 'reading', f.listenFirst ? 'reading' : 'listening'] as const;
  const chosen = texts.filter((k) => f[k]);
  const textDone = chosen.find((k) => f.done[k]);
  const onlyText = size === 10 && !f.newcomer && !f.done.chapter && isOdd(f.day) && chosen.length > 0;

  const chapter = (kind: 'chapter' | 'second', c: ChapterFacts) =>
    steps.push({
      kind,
      name: c.name,
      note: c.why ? `Gramatika, ${c.why}` : 'Gramatika',
      ref: c.id,
      count: n.tasks,
      minutes: minutes(n.tasks * 25 + (c.isNew ? 60 : 0)),
      done: f.done[kind],
    });
  if (!onlyText) chapter('chapter', f.chapter);

  const wanted = size === 40 ? chosen : size === 10 && !onlyText ? [] : [textDone ?? chosen[0]].filter((k) => !!k);
  for (const kind of wanted) {
    const t = f[kind]!;
    steps.push({
      kind,
      name: kind === 'reading' ? 'Čtení' : 'Poslech',
      en: t.title,
      note: `${kind === 'reading' ? 'krátký text' : 'nahrávka'} a ${t.questions} ${form(t.questions, 'otázka', 'otázky', 'otázek')}`,
      ref: t.id,
      count: t.questions,
      minutes: minutes((t.words / (kind === 'reading' ? 70 : 65)) * 60 + t.questions * 25),
      done: f.done[kind],
    });
  }

  if (size === 40 && f.second && !f.newcomer) chapter('second', f.second);
  if (n.mix > 0 && !f.newcomer) {
    steps.push({ kind: 'mix', name: 'Mix na závěr', note: `${n.mix} rychlých otázek ze všeho`, count: n.mix, minutes: minutes(n.mix * 14), done: f.done.mix });
  }
  return steps;
}

/**
 * Once a step is finished, the list stays as it was for the rest of the day; steps practised
 * elsewhere in the meantime are only ticked off.
 */
export function keepPlan(kept: readonly Step[], now: readonly Step[]): Step[] {
  return kept.map((s) => now.find((n) => n.kind === s.kind && n.done) ?? s);
}

const RANK: Record<Level, number> = { A1: 0, A2: 1, B1: 2 };

/**
 * A text for today: not tried yet and on the learner's level, then easier, then harder ones; when
 * all have been read, the one with the weakest result.
 */
export function pickText<T extends { id: string; level: Level }>(items: readonly T[], best: BestMap, level: Level, recent: ReadonlySet<string> = new Set()): T | undefined {
  const share = (x: T) => (best[x.id] ? best[x.id].correct / best[x.id].total : -1);
  const away = (x: T) => {
    const d = RANK[x.level] - RANK[level];
    return d > 0 ? d * 2 : -d;
  };
  const rank = (x: T) => (recent.has(x.id) ? 1000 : 0) + (share(x) >= 0 ? 100 + share(x) * 10 : 0) + away(x);
  return [...items].sort((a, b) => rank(a) - rank(b))[0];
}
