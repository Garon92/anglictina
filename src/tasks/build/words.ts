import { VOCABULARY } from '../../data/vocabulary';
import type { VocabWord } from '../../types';
import { shuffleArray } from '../../utils';
import { askedMeaning, norm, shareSense } from '../text';
import type { Task } from '../types';
import { distract } from './options';

/** Wrong options look plausible: the same part of speech and a similar frequency, but never a synonym. */
function neighbours(word: VocabWord, field: 'en' | 'cs'): string[] {
  const other = field === 'en' ? 'cs' : 'en';
  const fits = (w: VocabWord) => norm(w[field]) !== norm(word[field]) && norm(w[other]) !== norm(word[other]) && !shareSense(w.cs, word.cs);
  const near = VOCABULARY.filter((w) => w.band === word.band && w.partOfSpeech === word.partOfSpeech && fits(w));
  const pool = near.length >= 12 ? near : VOCABULARY.filter((w) => w.partOfSpeech === word.partOfSpeech && fits(w));
  return shuffleArray(pool).slice(0, 12).map((w) => w[field]);
}

/** A word from the main deck as a multiple-choice question. */
export function wordTask(word: VocabWord, dir: 'en' | 'cs', module = 'vocab'): Task {
  const toCzech = dir === 'en';
  const meaning = askedMeaning(word.cs, word.en);
  return {
    kind: 'choice',
    id: `${word.id}:${dir}`,
    module,
    category: word.partOfSpeech,
    ask: toCzech ? 'Co znamená' : 'Jak se anglicky řekne',
    prompt: toCzech ? word.en : meaning,
    lang: toCzech ? 'en' : 'cs',
    headword: true,
    ...distract(toCzech ? word.cs : word.en, neighbours(word, toCzech ? 'cs' : 'en')),
    optionsLang: toCzech ? 'cs' : 'en',
    explanation: toCzech ? undefined : `${word.en} = ${word.cs}`,
    model: word.example,
    modelCs: word.exampleCs,
    saved: { prompt: toCzech ? `Co znamená „${word.en}“?` : `Jak se anglicky řekne „${meaning}“?` },
  };
}

const BY_ID = new Map(VOCABULARY.map((w) => [w.id, w]));

export function wordTaskById(id: string): Task | undefined {
  const [wordId, dir] = id.split(':');
  const word = BY_ID.get(wordId);
  return word && (dir === 'en' || dir === 'cs') ? wordTask(word, dir) : undefined;
}
