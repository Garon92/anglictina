import { CONFUSABLE_CATEGORIES, CONFUSABLE_PAIRS, type ConfusablePair } from '../../data/confusables';
import { modelOf } from '../text';
import type { Source, Task } from '../types';
import { given, levelFilter, topicOptions } from './options';

function make(pair: ConfusablePair, i: number): Task {
  const ex = pair.exercises[i];
  return {
    kind: 'choice',
    id: `${pair.id}-${i}`,
    module: 'confusables',
    category: pair.category,
    level: pair.level,
    ask: 'Které z těch dvou slov sem patří?',
    prompt: ex.sentence,
    lang: 'en',
    ...given([ex.answer, ex.wrongOption], ex.answer),
    optionsLang: 'en',
    explanation: `${pair.wordA} = ${pair.meaningA_cs}; ${pair.wordB} = ${pair.meaningB_cs}. ${pair.explanationCs}`,
    model: modelOf(ex.sentence, ex.answer),
  };
}

export const source: Source = {
  module: 'confusables',
  entries: CONFUSABLE_PAIRS.flatMap((pair) =>
    pair.exercises.map((_, i) => ({ id: `${pair.id}-${i}`, level: pair.level, topic: pair.category, make: () => make(pair, i) })),
  ),
  filters: [
    { id: 'topic', label: 'Druh záměny', all: 'Všechny', options: topicOptions(CONFUSABLE_CATEGORIES, CONFUSABLE_PAIRS.map((p) => p.category)) },
    levelFilter(CONFUSABLE_PAIRS.map((p) => p.level)),
  ],
};
