/** Words from any list (cards, favourites, own words) as questions. */
import { VOCABULARY } from '../../data/vocabulary';
import type { VocabWord } from '../../types';
import { shuffleArray } from '../../utils';
import { norm, shareSense } from '../text';
import type { ChoiceTask, Task } from '../types';
import { distract } from './options';
import { wordTask } from './words';

export interface Pair {
  id: string;
  en: string;
  cs: string;
  /** The word is one of the main deck. */
  word?: VocabWord;
  /** Module under which a mistake is remembered (words of the deck always under the cards). */
  module: string;
}

export const deckPair = (word: VocabWord): Pair => ({ id: word.id, en: word.en, cs: word.cs, word, module: 'vocab' });

export function pairTask(p: Pair, dir: 'en' | 'cs', list: readonly Pair[]): Task {
  if (p.word) return wordTask(p.word, dir);
  const toCzech = dir === 'en';
  const text = (x: { en: string; cs: string }) => (toCzech ? x.cs : x.en);
  const fits = (x: { en: string; cs: string }) => norm(x.en) !== norm(p.en) && !shareSense(x.cs, p.cs);
  // Wrong options from the same list first; a short list is topped up from the dictionary.
  const own = shuffleArray(list.filter(fits)).slice(0, 8).map(text);
  const pool = own.length >= 3 ? own : [...own, ...shuffleArray(VOCABULARY.filter((w) => fits(w) && w.band === 1)).slice(0, 8).map(text)];
  return {
    kind: 'choice',
    id: `${p.id}:${dir}`,
    module: p.module,
    category: 'pair',
    ask: toCzech ? 'Co znamená' : 'Jak se anglicky řekne',
    prompt: toCzech ? p.en : p.cs,
    lang: toCzech ? 'en' : 'cs',
    headword: true,
    ...distract(text(p), pool),
    optionsLang: toCzech ? 'cs' : 'en',
    explanation: `${p.en} = ${p.cs}`,
    saved: { prompt: toCzech ? `Co znamená „${p.en}“?` : `Jak se anglicky řekne „${p.cs}“?` },
  };
}

/** The same word to be written down. */
export function writeTask(p: Pair): Task {
  return {
    kind: 'text',
    form: 'word',
    id: `${p.id}:write`,
    module: p.word ? 'vocab' : p.module,
    category: 'pair',
    ask: 'Napiš anglicky',
    prompt: p.cs,
    lang: 'cs',
    headword: true,
    // "a dog / a hound" and "colour, color": any of them will do.
    answer: p.en.split(/\s*[/;,]\s*/).filter(Boolean).join('|') || p.en,
    explanation: p.word?.example,
  };
}

/** The same question with fewer options. */
export function withOptions(task: ChoiceTask, count: number): ChoiceTask {
  const answer = task.options[task.right];
  const options = shuffleArray([answer, ...task.options.filter((o) => o !== answer).slice(0, count - 1)]);
  return { ...task, options, right: options.indexOf(answer) };
}
