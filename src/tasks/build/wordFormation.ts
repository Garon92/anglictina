import { WF_CATEGORIES, WORD_FORMATION_EXERCISES, type WordFormationExercise } from '../../data/wordFormation';
import { modelOf, trailingBracket } from '../text';
import type { Source, Task } from '../types';
import { levelFilter, topicOptions } from './options';

function make(ex: WordFormationExercise): Task {
  const { text, bracket } = trailingBracket(ex.sentence);
  return {
    kind: 'text',
    form: 'gap',
    id: ex.id,
    module: 'word_formation',
    category: ex.category,
    level: ex.level,
    ask: 'Doplň slovo odvozené z',
    given: (bracket ?? ex.baseWord).toUpperCase(),
    prompt: text,
    lang: 'en',
    answer: ex.answer,
    hint: ex.hintCs,
    explanation: ex.wordFamily.length > 1 ? `Slova stejné rodiny: ${ex.wordFamily.join(', ')}.` : ex.hintCs,
    model: modelOf(text, ex.answer),
    saved: { prompt: ex.sentence },
  };
}

export const source: Source = {
  module: 'word_formation',
  entries: WORD_FORMATION_EXERCISES.map((ex) => ({ id: ex.id, level: ex.level, topic: ex.category, make: () => make(ex) })),
  filters: [
    { id: 'topic', label: 'Co tvořit', all: 'Všechno', options: topicOptions(WF_CATEGORIES, WORD_FORMATION_EXERCISES.map((e) => e.category)) },
    levelFilter(WORD_FORMATION_EXERCISES.map((e) => e.level)),
  ],
};
