/** Exercises of each module, loaded only when they are needed. */
import type { MistakeItem } from '../types';
import { countGaps, gapAnswers, mergeGaps } from './text';
import type { Source, Task } from './types';
import { guessLang } from '../utils';

const LOADERS = {
  grammar: () => import('./build/grammar'),
  articles: () => import('./build/articles'),
  prepositions: () => import('./build/prepositions'),
  conditionals: () => import('./build/conditionals'),
  passive_voice: () => import('./build/passive'),
  reported_speech: () => import('./build/reported'),
  word_order: () => import('./build/wordOrder'),
  error_correction: () => import('./build/errorCorrection'),
  sentence_transform: () => import('./build/sentenceTransform'),
  czech_errors: () => import('./build/czechErrors'),
  translation: () => import('./build/translation'),
  word_formation: () => import('./build/wordFormation'),
  confusables: () => import('./build/confusables'),
  irregular_verbs: () => import('./build/irregular'),
  phrasal_verbs: () => import('./build/phrasal'),
  idioms: () => import('./build/idioms'),
  vocab_topics: () => import('./build/topics'),
} satisfies Record<string, () => Promise<{ source: Source }>>;

export type DrillModule = keyof typeof LOADERS;

export const DRILL_MODULES = Object.keys(LOADERS) as DrillModule[];

export function isDrillModule(id: string): id is DrillModule {
  return id in LOADERS;
}

export async function loadSource(module: DrillModule): Promise<Source> {
  return (await LOADERS[module]()).source;
}

/** A remembered mistake as a task built only from what was stored with it. */
export function storedTask(m: MistakeItem): Task {
  const base = {
    id: m.key.slice(m.module.length + 1),
    module: m.module,
    category: m.category,
    prompt: m.prompt,
    lang: guessLang(m.prompt),
    explanation: m.explanation,
    saved: { prompt: m.prompt, context: m.context, answer: m.answer, accept: m.accept },
  };
  const options = m.options ?? [];
  if (m.kind === 'mcq' && options.includes(m.answer)) {
    return { ...base, kind: 'choice', ask: m.context ?? 'Vyber správnou odpověď.', options, right: options.indexOf(m.answer), optionsLang: guessLang(options.join(' ')) };
  }
  if (m.kind === 'reveal') {
    return { ...base, kind: 'card', ask: m.context ?? 'Vzpomeneš si?', back: m.answer.split('|').join(' / '), backLang: guessLang(m.answer) };
  }
  const prompt = mergeGaps(m.prompt);
  const gaps = countGaps(prompt);
  const variants = gaps > 1 ? gapAnswers(prompt, m.answer) : [];
  if (variants.length) return { ...base, prompt, kind: 'gaps', ask: m.context ?? 'Doplň slova do mezer.', variants };
  return {
    ...base,
    prompt: gaps === 1 ? prompt : m.prompt,
    kind: 'text',
    form: gaps === 1 ? 'gap' : 'sentence',
    ask: m.context ?? (gaps ? 'Doplň chybějící slovo.' : 'Napiš anglicky.'),
    answer: m.answer,
    accept: m.accept,
  };
}

/**
 * Bring a remembered mistake back in its original form (with the data as they are today); when the
 * exercise no longer exists, use the stored copy.
 */
export async function restoreTask(m: MistakeItem): Promise<Task> {
  const id = m.key.slice(m.module.length + 1);
  try {
    if (isDrillModule(m.module)) {
      const entry = (await loadSource(m.module)).entries.find((e) => e.id === id);
      if (entry) return entry.make();
    }
    if (m.module === 'vocab') {
      const task = (await import('./build/words')).wordTaskById(id);
      if (task) return task;
    }
    if (m.module === 'reading') {
      const task = (await import('./build/reading')).readingTaskById(id);
      if (task) return task;
    }
    if (m.module === 'listening') {
      const task = (await import('./build/listening')).listeningTaskById(id);
      if (task) return task;
    }
  } catch (e) {
    console.warn('restoreTask failed', e);
  }
  return storedTask(m);
}
