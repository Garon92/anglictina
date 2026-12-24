import type { VocabWord } from '../types';
import type { WordRow } from './words/row';
import { W1 } from './words/words1';
import { W2 } from './words/words2';
import { W3 } from './words/words3a';
import { W4 } from './words/words3b';

function deck(rows: WordRow[], band: VocabWord['band']): VocabWord[] {
  return rows.map(([id, en, cs, partOfSpeech, example, exampleCs]) => ({ id, en, cs, example, exampleCs, band, partOfSpeech }));
}

/** All words (NGSL and hand-picked ones), roughly from the most frequent. */
export const VOCABULARY: VocabWord[] = [...deck(W1, 1), ...deck(W2, 2), ...deck(W3, 3), ...deck(W4, 3)];

/** A different word every day, the same for everybody, from the band that can be used right away. */
export function wordOfTheDay(date = new Date()): VocabWord {
  const pool = VOCABULARY.filter((w) => w.band === 2 && w.example);
  const day = Math.floor((date.getTime() - date.getTimezoneOffset() * 60_000) / 86_400_000);
  return pool[(day * 367) % pool.length];
}
