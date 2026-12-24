import { describe, expect, it } from 'vitest';
import { VOCABULARY } from '../data/vocabulary';
import { findWord } from './form';

const form = (en: string, example: string) => findWord({ en, example })?.form;

describe('findWord', () => {
  it('finds the word itself and its inflected forms', () => {
    expect(form('city', 'We visited two cities.')).toBe('cities');
    expect(form('make', 'She makes breakfast every morning.')).toBe('makes');
    expect(form('stop', 'The bus stopped here.')).toBe('stopped');
    expect(form('go', 'He went home.')).toBe('went');
    expect(form('child', 'They have three children.')).toBe('children');
    expect(form('look after', 'She looked after the baby.')).toBe('looked after');
    expect(form('big', 'This is the biggest one.')).toBe('biggest');
    expect(form('Monday', 'See you on Monday!')).toBe('Monday');
  });

  it('does not stop at a part of another word', () => {
    const f = findWord({ en: 'art', example: 'The article is about art.' });
    expect(f).toEqual({ before: 'The article is about ', form: 'art', after: '.' });
  });

  it('finds every word of the dictionary in its example', () => {
    const missing = VOCABULARY.filter((w) => !findWord(w)).map((w) => `${w.id} ${w.en}: ${w.example}`);
    expect(missing).toEqual([]);
  });
});
