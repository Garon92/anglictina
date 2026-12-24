import { CATEGORY_NAMES, GRAMMAR_EXERCISES } from '../../data/grammar';
import type { GrammarExercise } from '../../types';
import { countGaps, gapAnswers, mergeGaps, modelOf } from '../text';
import type { Source, Task } from '../types';
import { given, levelFilter, promptFor, topicOptions } from './options';

function make(ex: GrammarExercise): Task {
  const base = {
    id: ex.id,
    module: 'grammar',
    category: ex.category,
    level: ex.level,
    explanation: ex.explanationCs,
    lang: 'en' as const,
    model: modelOf(ex.prompt, ex.answer),
  };
  if (ex.type === 'mcq' && ex.options) {
    const prompt = promptFor(ex.prompt, ex.options);
    return { ...base, kind: 'choice', ask: 'Co patří do mezery?', prompt, ...given(ex.options, ex.answer), optionsLang: 'en', model: modelOf(prompt, ex.answer) };
  }
  if (ex.type === 'translate') {
    return { ...base, kind: 'text', form: 'sentence', ask: 'Přelož do angličtiny.', prompt: ex.prompt, lang: 'cs', answer: ex.answer, claim: true, model: undefined };
  }
  // A Latin word in brackets after the gap is the word to be put in the right form.
  const inBrackets = /_{3,}\s*\([a-z]/i.test(ex.prompt);
  const adjective = ex.category === 'comparatives';
  const merged = mergeGaps(ex.prompt);
  // "___ ___" is one verb form when the answer has one part for it, otherwise two separate words.
  const prompt = gapAnswers(merged, ex.answer).length > 0 && (countGaps(merged) > 1 || !/\.\.\.|…/.test(ex.answer)) ? merged : ex.prompt;
  const gaps = countGaps(prompt);
  const words = countGaps(ex.prompt) - gaps + 1;
  if (gaps > 1) {
    return {
      ...base,
      kind: 'gaps',
      ask: inBrackets ? `Doplň ${adjective ? 'přídavná jména' : 'slovesa'} ve správném tvaru.` : 'Doplň slova do mezer.',
      prompt,
      variants: gapAnswers(prompt, ex.answer),
      saved: { prompt: ex.prompt, answer: ex.answer },
    };
  }
  return {
    ...base,
    kind: 'text',
    form: 'gap',
    ask: inBrackets ? `Doplň ${adjective ? 'přídavné jméno' : 'sloveso'} ve správném tvaru.` : words > 1 ? `Doplň ${words} slova.` : 'Doplň chybějící slovo.',
    prompt,
    answer: ex.answer,
    saved: { prompt: ex.prompt },
  };
}

export const source: Source = {
  module: 'grammar',
  entries: GRAMMAR_EXERCISES.map((ex) => ({ id: ex.id, level: ex.level, topic: ex.category, make: () => make(ex) })),
  filters: [
    { id: 'topic', label: 'Téma', all: 'Všechna témata', options: topicOptions(CATEGORY_NAMES, GRAMMAR_EXERCISES.map((e) => e.category)) },
    levelFilter(GRAMMAR_EXERCISES.map((e) => e.level)),
  ],
};
