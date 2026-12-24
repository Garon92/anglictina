import { describe, expect, it } from 'vitest';
import { CONVERSATION_TOPICS } from '../data/conversation';
import { LISTENING_EXERCISES } from '../data/listening';
import { READING_TEXTS } from '../data/reading';
import { VOCABULARY } from '../data/vocabulary';
import { WRITING_TEMPLATES } from '../data/writing';
import { EXAM_SETS } from '../exam/sets';
import { lookup } from './lookup';
import { words, wordSpan } from './tokens';

/** All English texts of an object (names of the Czech ones end in "Cs"). */
function texts(v: unknown, key = ''): string[] {
  if (typeof v === 'string') return /Cs$|^id$/.test(key) ? [] : [v];
  if (Array.isArray(v)) return v.flatMap((x) => texts(x, key));
  return v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => texts(x, k)) : [];
}

describe('looking up a word from a text', () => {
  it('finds headwords, inflected forms and contractions', () => {
    expect(lookup('went')?.en).toBe('go');
    expect(lookup('children')?.en).toBe('child');
    expect(lookup('Left')?.en).toBe('left');
    expect(lookup('stopped')?.en).toBe('stop');
    expect(lookup("don't")?.en).toBe('do');
    expect(lookup('“them,”')?.cs).toContain('jim');
    expect(lookup('strawberries')?.cs).toBe('jahoda');
    expect(lookup('xyzzy')).toBeNull();
    expect(lookup('…')).toBeNull();
  });

  it('finds the word under the finger', () => {
    const text = "It's the 19th, isn’t it? A well-known café.";
    const at = (part: string, shift = 1) => {
      const span = wordSpan(text, text.indexOf(part) + shift);
      return span && text.slice(...span);
    };
    expect(at('It')).toBe("It's");
    expect(at('isn')).toBe('isn’t');
    expect(at('known')).toBe('well-known');
    expect(at('café')).toBe('café');
    expect(at('19th', 3)).toBeNull();
    expect(at('? A', 1)).toBeNull();
    expect(words(text)).toEqual(["It's", 'the', 'isn’t', 'it', 'A', 'well-known', 'café']);
  });

  it.each([
    ['reading texts', READING_TEXTS.map((t) => t.text)],
    ['recordings', LISTENING_EXERCISES.map((e) => e.script)],
    ['tests', texts(EXAM_SETS)],
    ['model texts and answers', [...WRITING_TEMPLATES.map((t) => t.example), ...CONVERSATION_TOPICS.map((t) => t.sampleAnswer)]],
    ['questions of the oral part', CONVERSATION_TOPICS.flatMap((t) => t.sampleQuestions)],
    ['examples in the dictionary', VOCABULARY.map((w) => w.example)],
  ])('knows every word of the %s', (_, all) => {
    // Names begin with a capital letter; "de" is a part of them.
    const missing = new Set(all.flatMap(words).filter((w) => /^\p{Ll}{2}/u.test(w) && w !== 'de' && !lookup(w)));
    expect([...missing]).toEqual([]);
  });
});
