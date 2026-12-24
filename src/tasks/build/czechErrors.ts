import { CZECH_ERRORS, CZECH_ERROR_CATEGORIES, type CzechErrorEntry } from '../../data/czechErrors';
import { shuffleArray } from '../../utils';
import type { Source, Task } from '../types';

/** Two versions of a sentence, one of them shaped by Czech: which one is English? */
function make(ex: CzechErrorEntry): Task {
  const options = shuffleArray([ex.correctEn, ex.wrongEn]);
  return {
    kind: 'choice',
    id: ex.id,
    module: 'czech_errors',
    category: ex.category,
    ask: 'Která věta je správně?',
    prompt: `„${ex.czechSource}“`,
    lang: 'cs',
    options,
    right: options.indexOf(ex.correctEn),
    optionsLang: 'en',
    explanation: ex.explanationCs,
    model: ex.correctEn,
    saved: { context: 'Vyber správnou větu.' },
  };
}

export const source: Source = {
  module: 'czech_errors',
  entries: CZECH_ERRORS.map((ex) => ({ id: ex.id, topic: ex.category, make: () => make(ex) })),
  filters: [{ id: 'topic', label: 'Druh chyby', all: 'Všechny', options: CZECH_ERROR_CATEGORIES.map((c) => ({ value: c, label: c })) }],
};
