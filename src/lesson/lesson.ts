/**
 * Today's lesson: a few short steps chosen for the learner. The plan is worked out from what is
 * saved anyway (words, mistakes, sessions) and written down with the first finished step.
 */
import { belongs, chapterStates, learnerLevel, nextChapter, type ChapterState } from '../course/state';
import { READING_TEXTS } from '../data/reading';
import { LISTENING_EXERCISES } from '../data/listening';
import { getDrillSessions, getStats, kvEntries, kvGet, kvSet } from '../db';
import { countLabel } from '../kit';
import { dayKey, daysBetween } from '../lib/dates';
import { sessionModule } from '../modules';
import { getDueMistakes } from '../progress';
import { getBest, type BestMap } from '../tasks/best';
import { LISTENING_BEST } from '../tasks/RecordingRun';
import { READING_BEST } from '../tasks/ReadingRun';
import type { Level } from '../tasks/types';
import type { DrillSession, MistakeItem, UserSettings } from '../types';
import { getDeckOverview } from '../vocab/deck';
import { sortedUpTo } from '../vocab/Sorter';
import { keepPlan, planLesson, pickText, sizeFor, STEP_ORDER, type Facts, type Result, type Size, type Step } from './plan';

export interface Lesson {
  day: string;
  size: Size;
  level: Level;
  steps: Step[];
  /** Something has been done in it already. */
  started: boolean;
  finished: boolean;
}

interface Stored {
  size: Size;
  done: Step[];
  /** The whole list, once something in it is finished. */
  plan?: Step[];
}

const key = (day: string) => `lesson:${day}`;
const read = (day: string) => kvGet<Stored>(key(day)).catch(() => undefined);

/** Below this many known words it pays to sort them first. */
const NEWCOMER = 40;

/** Mistakes to go over today; those made today come back tomorrow at the earliest. */
export async function waitingMistakes(today = dayKey()): Promise<MistakeItem[]> {
  return (await getDueMistakes()).filter((m) => dayKey(new Date(m.updatedAt)) < today);
}

function sum(own: DrillSession[]): Result | undefined {
  const total = own.reduce((n, s) => n + s.totalItems, 0);
  return total ? { right: own.reduce((n, s) => n + s.correctItems, 0), total } : undefined;
}

/** Texts and recordings practised in the last few days do not come again. */
function recent(sessions: DrillSession[], module: string, today: string): Set<string> {
  return new Set(sessions.filter((s) => sessionModule(s) === module && daysBetween(s.date, today) <= 5).flatMap((s) => s.tags ?? []));
}

async function gather(settings: UserSettings, sound: boolean, today: string): Promise<Facts> {
  const [deck, sorted, mistakes, sessions, stats, readingBest, listeningBest] = await Promise.all([
    getDeckOverview(settings),
    sortedUpTo(),
    waitingMistakes(today),
    getDrillSessions(),
    getStats(),
    getBest(READING_BEST),
    getBest(LISTENING_BEST),
  ]);
  const todays = sessions.filter((s) => s.date === today);
  const states = chapterStates(sessions);
  const level = learnerLevel(states, stats);
  const of = (module: string) => sum(todays.filter((s) => sessionModule(s) === module));
  const lastDay = (module: string) => sessions.reduce((day, s) => (sessionModule(s) === module && s.date > day ? s.date : day), '');
  const text = <T extends { id: string; level: 'A1' | 'A2' | 'B1' }>(items: readonly T[], best: BestMap, module: string) =>
    pickText(items, best, level, recent(sessions, module, today));

  // A chapter practised today on its own page counts as well (a few answers do not).
  const practised = states
    .filter((s) => s.lastDay === today)
    .map((state) => ({ state, why: '', result: sum(todays.filter((s) => belongs(s, state.chapter))) }))
    .filter((x) => (x.result?.total ?? 0) >= 6);
  const first = practised[0] ?? nextChapter(states, level, today);
  const second = practised[1] ?? nextChapter(states.filter((s) => s !== first.state), level, today);
  const chapter = ({ state, why }: { state: ChapterState; why: string }) => ({ id: state.chapter.id, name: state.chapter.name, no: state.no, why, isNew: !state.lastDay });
  const reading = text(READING_TEXTS, readingBest, 'reading');
  const listening = sound ? text(LISTENING_EXERCISES.filter((x) => x.type === 'comprehension'), listeningBest, 'listening') : undefined;
  return {
    day: today,
    level,
    newcomer: sorted === 0 && deck.seen < NEWCOMER,
    due: deck.due,
    fresh: deck.fresh,
    mistakes: mistakes.length,
    chapter: chapter(first),
    second: chapter(second),
    reading: reading && { id: reading.id, title: reading.title, words: reading.text.split(/\s+/).length, questions: reading.questions.length },
    listening: listening && { id: listening.id, title: listening.title ?? '', words: listening.script.split(/\s+/).length, questions: listening.questions.length },
    listenFirst: !!listening && lastDay('listening') < lastDay('reading'),
    done: {
      words: of('vocab'),
      mistakes: of('mistakes'),
      chapter: practised[0]?.result,
      second: practised[1]?.result,
      reading: of('reading'),
      listening: of('listening'),
      mix: of('mixed'),
    },
  };
}

function build(day: string, size: Size, level: Level, plan: Step[], done: Step[]): Lesson {
  const steps = [...done, ...plan.filter((s) => !done.some((d) => d.kind === s.kind))].sort((a, b) => STEP_ORDER.indexOf(a.kind) - STEP_ORDER.indexOf(b.kind));
  return { day, size, level, steps, started: steps.some((s) => s.done), finished: steps.length > 0 && steps.every((s) => s.done) };
}

/** The lesson as it stands now. `size` replaces the length chosen for today. */
export async function openLesson(settings: UserSettings, sound: boolean, size?: Size): Promise<Lesson> {
  const day = dayKey();
  const [stored, facts] = await Promise.all([read(day), gather(settings, sound, day)]);
  const want = size ?? stored?.size ?? sizeFor(settings.minutesPerDay);
  const resized = !!size && size !== stored?.size;
  if (resized) await kvSet(key(day), { size, done: stored?.done ?? [] } satisfies Stored).catch(() => {});
  const plan = planLesson(want, facts);
  return build(day, want, facts.level, stored?.plan && !resized ? keepPlan(stored.plan, plan) : plan, stored?.done ?? []);
}

/** Write down a finished step. */
export async function finishStep(lesson: Lesson, step: Step, result: Result): Promise<Lesson> {
  const stored = await read(lesson.day);
  const done = [...(stored?.done ?? []).filter((s) => s.kind !== step.kind), { ...step, done: result }];
  await kvSet(key(lesson.day), { size: lesson.size, done, plan: stored?.plan ?? lesson.steps } satisfies Stored).catch(() => {});
  return build(lesson.day, lesson.size, lesson.level, lesson.steps, done);
}

/** Lessons finished to the last step, on all days. */
export async function finishedLessons(): Promise<number> {
  const all = await kvEntries<Stored>(key('')).catch(() => []);
  return all.filter(({ value: l }) => !!l?.plan && l.plan.every((s) => l.done.some((d) => d.kind === s.kind))).length;
}

/** Estimate for what is left. */
export const minutesLeft = (steps: readonly Step[]) => steps.filter((s) => !s.done).reduce((n, s) => n + s.minutes, 0);

export function stepResult(step: Step): string | undefined {
  const r = step.done;
  if (!r) return undefined;
  if (step.kind === 'sort') return r.right ? `umíš ${countLabel(r.right, 'slovo', 'slova', 'slov')}` : 'hotovo';
  return r.total ? `${r.right} z ${r.total}` : 'hotovo';
}
