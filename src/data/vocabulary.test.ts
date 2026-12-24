import { describe, expect, it } from 'vitest';
import { VOCABULARY, wordOfTheDay } from './vocabulary';

const POS = new Set(['noun', 'verb', 'adjective', 'adverb', 'preposition', 'conjunction', 'pronoun', 'determiner', 'interjection', 'phrase']);

describe('vocabulary deck', () => {
  it('has unique ids', () => {
    const ids = VOCABULARY.map((w) => w.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('keeps the ids stored in users’ progress', () => {
    // Ids are keys of the spaced-repetition records — a word may be corrected, never renumbered.
    const byId = new Map(VOCABULARY.map((w) => [w.id, w.en]));
    const anchors: Record<string, string> = {
      'v-be': 'be', 'v-may': 'May', 'ngsl-1': 'Monday', 'ngsl-974': 'identify', 'ngsl-2589': 'mutual', 'ngsl-279': 'love',
    };
    for (const [id, en] of Object.entries(anchors)) expect(byId.get(id), id).toBe(en);
    expect(VOCABULARY.filter((w) => w.id.startsWith('ngsl-')).length).toBeGreaterThan(2500);
  });

  it('has no empty fields and valid parts of speech', () => {
    for (const w of VOCABULARY) {
      for (const f of ['en', 'cs', 'example', 'exampleCs'] as const) {
        expect(w[f].trim(), `${w.id}.${f}`).not.toBe('');
        expect(w[f], `${w.id}.${f}`).not.toMatch(/\s{2,}|^\s|\s$/);
      }
      expect(POS.has(w.partOfSpeech), `${w.id} ${w.partOfSpeech}`).toBe(true);
    }
  });

  it('has no duplicate headword + part of speech', () => {
    const seen = new Map<string, string>();
    const dups: string[] = [];
    for (const w of VOCABULARY) {
      const k = `${w.en.toLowerCase()}|${w.partOfSpeech}`;
      if (seen.has(k)) dups.push(`${k} (${seen.get(k)} / ${w.id})`);
      seen.set(k, w.id);
    }
    expect(dups).toEqual([]);
  });

  it('word of the day changes daily and is stable within a day', () => {
    const a = wordOfTheDay(new Date(2026, 11, 24, 8));
    expect(wordOfTheDay(new Date(2026, 11, 24, 21)).id).toBe(a.id);
    expect(wordOfTheDay(new Date(2026, 11, 25, 8)).id).not.toBe(a.id);
  });
});
