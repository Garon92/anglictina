/** From a word as it stands in a text ("wanted", "children's") to its dictionary entry. */
import { GLOSSARY } from '../data/glossary';
import { VOCABULARY } from '../data/vocabulary';
import type { VocabWord } from '../types';
import { headForms, inflected } from './form';

export interface Entry {
  en: string;
  cs: string;
  /** Word of the main deck (missing for the small glossary). */
  word?: VocabWord;
}

let index: Map<string, Entry> | null = null;

function build(): Map<string, Entry> {
  const map = new Map<string, Entry>();
  const add = (form: string, e: Entry) => {
    const key = form.toLowerCase();
    if (!map.has(key)) map.set(key, e);
  };
  const deck = VOCABULARY.map((word) => ({ heads: headForms(word.en), entry: { en: word.en, cs: word.cs, word } }));
  const extra = [...GLOSSARY].map(([en, cs]) => ({ heads: [en], entry: { en, cs } }));
  const all = [...deck, ...extra];
  // Headwords first: "left" is an entry of its own, not only a form of "leave".
  for (const { heads, entry } of all) for (const h of heads) add(h, entry);
  for (const { heads, entry } of all) for (const h of heads) if (!h.includes(' ')) for (const f of inflected(h)) add(f, entry);
  return map;
}

const CONTRACTED = /(?:n't|'(?:s|m|re|ll|ve|d))$/;

export function lookup(token: string): Entry | null {
  index ??= build();
  const t = token.toLowerCase().replace(/’/g, "'").replace(/^[^\p{L}]+|[^\p{L}.]+$/gu, '').replace(/\.$/, '');
  const tries = [t, t.replace(CONTRACTED, ''), t.replace(/ly$/, ''), t.replace(/ily$/, 'y'), t.replace(/bly$/, 'ble'), t.replace(/-.*$/, '')];
  for (const form of tries) {
    const hit = form && index.get(form);
    if (hit) return hit;
  }
  return null;
}
