import { COLLOCATIONS, IDIOMS, IDIOM_CATEGORIES, type Collocation, type Idiom } from '../../data/idioms';
import { shuffleArray, uniqueBy } from '../../utils';
import type { Entry, Source, Task } from '../types';
import { distract, levelFilter, topicOptions } from './options';

const VERBS = uniqueBy(COLLOCATIONS.flatMap((c) => [c.verb, c.wrongVerb]), (v) => v);

/** Verbs that also make a good English phrase with the noun, often with another meaning: never offered as wrong. */
const ALSO_RIGHT: Record<string, string[]> = {
  'make a decision': ['take'],
  'make money': ['have', 'get'],
  'make friends': ['have'],
  'make a complaint': ['have'],
  'make arrangements': ['have'],
  'do homework': ['have', 'get'],
  'do damage': ['take'],
  'take a risk': ['run'],
  'take responsibility': ['have'],
  'take a deep breath': ['have', 'catch'],
  'pay a visit': ['make'],
  'pay a compliment': ['make'],
  'have a party': ['throw', 'hold'],
  'catch a cold': ['have', 'get'],
  'keep a promise': ['make'],
  'come to a conclusion': ['get'],
  'run a business': ['have'],
};

/** Idioms with a similar meaning are never wrong options for each other. */
const SIMILAR: string[][] = [
  ['a piece of cake', "it's not rocket science"],
  ['see eye to eye', 'be on the same page'],
  ['hit the books', 'burn the midnight oil', 'work your fingers to the bone'],
  ['get along with', 'hit it off', 'have a lot in common'],
  ['cost an arm and a leg', 'a rip-off'],
  ['give it your best shot', 'go the extra mile'],
  ['keep a stiff upper lip', 'pull yourself together', 'keep your chin up'],
  ['save for a rainy day', 'tighten your belt', "money doesn't grow on trees"],
  ['make ends meet', 'live from hand to mouth'],
  ['butterflies in your stomach', 'get cold feet', 'be scared stiff'],
  ['speak your mind', 'get something off your chest'],
];

function idiomTask(idiom: Idiom): Task {
  const similar = SIMILAR.find((g) => g.includes(idiom.idiom)) ?? [];
  const pool = IDIOMS.filter((i) => i.id !== idiom.id && !similar.includes(i.idiom)).map((i) => i.meaningCs);
  return {
    kind: 'choice',
    id: idiom.id,
    module: 'idioms',
    category: idiom.category,
    level: idiom.level,
    ask: 'Co znamená',
    prompt: idiom.idiom,
    lang: 'en',
    headword: true,
    ...distract(idiom.meaningCs, pool),
    optionsLang: 'cs',
    explanation: idiom.czechEquivalent ? `Česky: ${idiom.czechEquivalent}.` : undefined,
    model: idiom.example,
    modelCs: idiom.exampleCs,
    saved: { prompt: `Co znamená „${idiom.idiom}“?` },
  };
}

function collocationTask(col: Collocation): Task {
  const right = new Set([col.verb, ...(ALSO_RIGHT[col.full] ?? [])]);
  const others = shuffleArray(VERBS.filter((v) => !right.has(v) && v !== col.wrongVerb));
  // The verb Czech speakers reach for is always among the options.
  const wrong = [...(right.has(col.wrongVerb) ? [] : [col.wrongVerb]), ...others].slice(0, 3);
  const options = shuffleArray([col.verb, ...wrong]);
  return {
    kind: 'choice',
    id: col.id,
    module: 'idioms',
    category: 'collocation',
    level: col.level,
    ask: 'Které sloveso se s tím pojí?',
    source: col.meaningCs,
    prompt: `___ ${col.collocate}`,
    lang: 'en',
    options,
    right: options.indexOf(col.verb),
    optionsLang: 'en',
    explanation: `${col.full} = ${col.meaningCs}. Ne „${col.wrongVerb} ${col.collocate}“.`,
    model: col.example,
    saved: { prompt: `___ ${col.collocate} (${col.meaningCs})` },
  };
}

const entries: Entry[] = [
  ...IDIOMS.map((i) => ({ id: i.id, level: i.level, topic: i.category, mode: 'idioms', make: () => idiomTask(i) })),
  ...COLLOCATIONS.map((c) => ({ id: c.id, level: c.level, topic: 'collocation', mode: 'collocations', make: () => collocationTask(c) })),
];

export const source: Source = {
  module: 'idioms',
  entries,
  filters: [
    {
      id: 'topic',
      label: 'Co',
      all: 'Idiomy i kolokace',
      options: [
        { value: 'collocation', label: 'Kolokace' },
        ...topicOptions(IDIOM_CATEGORIES, IDIOMS.map((i) => i.category)).map((o) => ({ ...o, label: `Idiomy: ${o.label.toLowerCase()}` })),
      ],
    },
    levelFilter([...IDIOMS, ...COLLOCATIONS].map((e) => e.level)),
  ],
};
