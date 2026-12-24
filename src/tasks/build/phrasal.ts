import { PHRASAL_VERBS, PHRASE_CATEGORIES } from '../../data/phrases';
import type { PhrasalVerbEntry } from '../../types';
import { uniqueBy } from '../../utils';
import { norm, shareSense } from '../text';
import type { Entry, Source, Task } from '../types';
import { distract, levelFilter, topicOptions } from './options';

/** Wrong options come from the same topic; never the same verb ("pick up" has two meanings) or a synonym. */
function make(entry: PhrasalVerbEntry, toCzech: boolean): Task {
  const others = PHRASAL_VERBS.filter((p) => norm(p.verb) !== norm(entry.verb) && !shareSense(p.meaningCs, entry.meaningCs));
  const field = (p: PhrasalVerbEntry) => (toCzech ? p.meaningCs : p.verb);
  const near = others.filter((p) => p.category === entry.category);
  const pool = uniqueBy(near.map(field), norm).length >= 3 ? near : others;
  return {
    kind: 'choice',
    id: `${entry.id}:${toCzech ? 'en' : 'cs'}`,
    module: 'phrasal_verbs',
    category: entry.category,
    level: entry.level,
    ask: toCzech ? 'Co znamená' : 'Jak se anglicky řekne',
    prompt: toCzech ? entry.verb : entry.meaningCs,
    lang: toCzech ? 'en' : 'cs',
    headword: true,
    ...distract(field(entry), pool.map(field)),
    optionsLang: toCzech ? 'cs' : 'en',
    explanation: `${entry.verb} = ${entry.meaningCs}`,
    model: entry.example,
    modelCs: entry.exampleCs,
    saved: { prompt: toCzech ? `Co znamená „${entry.verb}“?` : `Které frázové sloveso znamená „${entry.meaningCs}“?` },
  };
}

function card(entry: PhrasalVerbEntry): Task {
  return {
    kind: 'card',
    id: entry.id,
    module: 'phrasal_verbs',
    category: entry.category,
    level: entry.level,
    ask: 'Co to znamená?',
    prompt: entry.verb,
    lang: 'en',
    headword: true,
    back: entry.meaningCs,
    backLang: 'cs',
    backNote: entry.example,
    modelCs: entry.exampleCs,
    say: entry.verb,
    explanation: `${entry.example} – ${entry.exampleCs}`,
    saved: { prompt: `Co znamená „${entry.verb}“?` },
  };
}

const entries: Entry[] = PHRASAL_VERBS.flatMap((e) => [
  { id: `${e.id}:en`, level: e.level, topic: e.category, mode: 'en', make: () => make(e, true) },
  { id: `${e.id}:cs`, level: e.level, topic: e.category, mode: 'cs', make: () => make(e, false) },
  { id: e.id, level: e.level, topic: e.category, mode: 'cards', make: () => card(e) },
]);

export const source: Source = {
  module: 'phrasal_verbs',
  entries,
  filters: [
    {
      id: 'mode',
      label: 'Jak',
      options: [
        { value: 'en', label: 'Co to znamená' },
        { value: 'cs', label: 'Jak se to řekne' },
        { value: 'cards', label: 'Kartičky' },
      ],
    },
    { id: 'topic', label: 'Téma', all: 'Všechna témata', options: topicOptions(PHRASE_CATEGORIES, PHRASAL_VERBS.map((e) => e.category)) },
    levelFilter(PHRASAL_VERBS.map((e) => e.level)),
  ],
};
