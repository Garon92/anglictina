import { CONDITIONAL_EXERCISES, type ConditionalExercise } from '../../data/conditionals';
import { countGaps, gapAnswers, modelOf } from '../text';
import type { Source, Task } from '../types';
import { given, levelFilter } from './options';

const TYPES: Record<ConditionalExercise['conditionalType'], string> = { '0': 'Typ 0', '1': 'Typ 1', '2': 'Typ 2', '3': 'Typ 3', mixed: 'Smíšený' };
/** "Which type is it?" always offers the types in the same order. */
const TYPE_OPTIONS = Object.values(TYPES);

function make(ex: ConditionalExercise): Task {
  const prompt = ex.prompt.replace(/\s*\(Odpovědi odděl čárkou\.?\)/i, '').trim();
  const base = {
    id: ex.id,
    module: 'conditionals',
    category: `type_${ex.conditionalType}`,
    level: ex.level,
    prompt,
    lang: 'en' as const,
    explanation: ex.explanationCs,
  };
  if (ex.type === 'match_type') {
    const answer = TYPES[ex.answer as keyof typeof TYPES] ?? ex.answer;
    return {
      ...base,
      kind: 'choice',
      ask: 'O který typ podmínkové věty jde?',
      options: TYPE_OPTIONS,
      right: TYPE_OPTIONS.indexOf(answer),
      optionsLang: 'cs',
      saved: { context: 'Urči typ podmínkové věty.' },
    };
  }
  const model = modelOf(prompt, ex.answer);
  if (ex.type === 'mcq' && ex.options) {
    return { ...base, kind: 'choice', ask: 'Co patří do mezery?', ...given(ex.options, ex.answer), optionsLang: 'en', model };
  }
  if (countGaps(prompt) > 1) {
    return { ...base, kind: 'gaps', ask: 'Doplň slovesa ve správném tvaru.', variants: gapAnswers(prompt, ex.answer), model };
  }
  return { ...base, kind: 'text', form: 'gap', ask: 'Doplň sloveso ve správném tvaru.', answer: ex.answer, model };
}

export const source: Source = {
  module: 'conditionals',
  entries: CONDITIONAL_EXERCISES.map((ex) => ({ id: ex.id, level: ex.level, topic: ex.conditionalType, make: () => make(ex) })),
  filters: [
    { id: 'topic', label: 'Typ věty', all: 'Všechny typy', options: Object.entries(TYPES).map(([value, label]) => ({ value, label })) },
    levelFilter(CONDITIONAL_EXERCISES.map((e) => e.level)),
  ],
};
