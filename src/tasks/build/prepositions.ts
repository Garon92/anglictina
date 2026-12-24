import { PREPOSITION_CATEGORIES, PREPOSITION_EXERCISES, type PrepositionExercise } from '../../data/prepositions';
import { modelOf } from '../text';
import type { Source, Task } from '../types';
import { given, levelFilter, topicOptions } from './options';

function make(ex: PrepositionExercise): Task {
  return {
    kind: 'choice',
    id: ex.id,
    module: 'prepositions',
    category: ex.category,
    level: ex.level,
    ask: 'Která předložka sem patří?',
    prompt: ex.sentence,
    lang: 'en',
    ...given(ex.options, ex.answer),
    optionsLang: 'en',
    explanation: ex.explanationCs,
    model: modelOf(ex.sentence, ex.answer),
  };
}

export const source: Source = {
  module: 'prepositions',
  entries: PREPOSITION_EXERCISES.map((ex) => ({ id: ex.id, level: ex.level, topic: ex.category, make: () => make(ex) })),
  filters: [
    { id: 'topic', label: 'Oblast', all: 'Všechny oblasti', options: topicOptions(PREPOSITION_CATEGORIES, PREPOSITION_EXERCISES.map((e) => e.category)) },
    levelFilter(PREPOSITION_EXERCISES.map((e) => e.level)),
  ],
};
