/** How a word is asked: which side of the card comes first, or typing. */
import { askedMeaning, norm } from '../tasks/text';
import type { TextTask } from '../tasks/types';
import type { VocabWord } from '../types';
import type { Card } from './deck';
import { findWord } from './form';

export type Side = 'en-cs' | 'cs-en' | 'write' | 'listen';
export type VocabMode = Side | 'mix';

export const MODES: { value: VocabMode; label: string }[] = [
  { value: 'en-cs', label: 'Anglicky → česky' },
  { value: 'cs-en', label: 'Česky → anglicky' },
  { value: 'write', label: 'Psaní do věty' },
  { value: 'listen', label: 'Podle sluchu' },
  { value: 'mix', label: 'Střídat' },
];

/** From easier to harder as the word becomes familiar, then round and round. */
const LADDER: Side[] = ['en-cs', 'cs-en', 'write', 'listen'];

/** New words are always introduced in English; without an English voice nothing is asked by ear. */
export function sideOf(mode: VocabMode, card: Pick<Card, 'isNew' | 'srs'>, voice: boolean): Side {
  if (card.isNew) return 'en-cs';
  const side = mode === 'mix' ? LADDER[Math.max(0, card.srs.totalReviews - 1) % LADDER.length] : mode;
  return side === 'listen' && !voice ? 'en-cs' : side;
}

export const POS_CS: Record<VocabWord['partOfSpeech'], string> = {
  noun: 'podstatné jméno',
  verb: 'sloveso',
  adjective: 'přídavné jméno',
  adverb: 'příslovce',
  preposition: 'předložka',
  conjunction: 'spojka',
  pronoun: 'zájmeno',
  determiner: 'člen nebo určovatel',
  interjection: 'citoslovce',
  phrase: 'fráze',
};

/** "b _ _ _ _ (5 písmen)" */
function firstLetter(word: string): string {
  const letters = [...word];
  return letters.map((c, i) => (i === 0 || !/[a-z]/i.test(c) ? c : '_')).join(' ');
}

/** The word typed into its example sentence. */
export function writeTask(word: VocabWord): TextTask {
  const found = findWord(word);
  const right = found?.form ?? word.en;
  const heads = word.en.split(/\s*[/,]\s*/);
  const meaning = askedMeaning(word.cs, word.en);
  return {
    kind: 'text',
    form: found ? 'gap' : 'word',
    id: `${word.id}:write`,
    module: 'vocab',
    category: word.partOfSpeech,
    ask: 'Doplň anglicky',
    source: meaning,
    sourceLang: 'cs',
    prompt: found ? `${found.before}___${found.after}` : meaning,
    lang: found ? 'en' : 'cs',
    answer: right,
    accept: heads,
    hint: firstLetter(right),
    model: word.example,
    modelCs: word.exampleCs,
    remark: (user) => (norm(user) !== norm(right) && heads.some((h) => norm(h) === norm(user)) ? `Slovo je správně. V téhle větě má tvar „${right}“.` : undefined),
  };
}
