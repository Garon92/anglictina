/** Where a headword stands in its example sentence, also when it is inflected (make → makes). */
import { IRREGULAR_VERBS } from '../data/irregularVerbs';
import type { VocabWord } from '../types';

export interface Found {
  before: string;
  /** The word as written in the sentence. */
  form: string;
  after: string;
}

/** Irregular forms that no rule below produces. */
const IRREGULAR: Record<string, string[]> = {
  be: ['am', 'is', 'are', 'was', 'were', 'been', 'being', "'m", "'s", "'re"],
  have: ['has', 'had', 'having'],
  do: ['does', 'did', 'done'],
  go: ['goes', 'went', 'gone'],
  child: ['children'],
  man: ['men'],
  woman: ['women'],
  foot: ['feet'],
  tooth: ['teeth'],
  mouse: ['mice'],
  person: ['people'],
  good: ['better', 'best'],
  well: ['better', 'best'],
  bad: ['worse', 'worst'],
  far: ['farther', 'further'],
  little: ['less', 'least'],
  much: ['more', 'most'],
  many: ['more', 'most'],
  can: ['cannot', "can't"],
  will: ["'ll", "won't"],
  not: ["n't"],
  criterion: ['criteria'],
  analysis: ['analyses'],
  crisis: ['crises'],
  a: ['an'],
};
for (const v of IRREGULAR_VERBS) {
  const forms = [v.past, v.pastParticiple].flatMap((f) => f.split(/\s*[/,|]\s*/)).filter(Boolean);
  IRREGULAR[v.base] = [...(IRREGULAR[v.base] ?? []), ...forms];
}

const VOWEL = /[aeiou]/;

/** Regular endings: plural, third person, past, -ing, comparison. */
function endings(w: string): string[] {
  const out = [`${w}s`, `${w}es`, `${w}ed`, `${w}ing`, `${w}er`, `${w}est`];
  if (w.endsWith('e')) out.push(`${w}d`, `${w}r`, `${w}st`, `${w.slice(0, -1)}ing`);
  if (w.endsWith('ie')) out.push(`${w.slice(0, -2)}ying`);
  if (/[^aeiou]y$/.test(w)) out.push(...['ies', 'ied', 'ier', 'iest'].map((e) => w.slice(0, -1) + e));
  if (w.endsWith('f')) out.push(`${w.slice(0, -1)}ves`);
  if (w.endsWith('fe')) out.push(`${w.slice(0, -2)}ves`);
  const last = w[w.length - 1];
  if (/[bcdfgklmnprstvz]$/.test(w) && VOWEL.test(w[w.length - 2] ?? '')) {
    const dbl = last === 'c' ? `${w}k` : w + last;
    out.push(...['ed', 'ing', 'er', 'est'].map((e) => dbl + e));
  }
  return out;
}

/** All forms of a single word except the word itself. */
export function inflected(word: string): string[] {
  const lower = word.toLowerCase();
  return [...(IRREGULAR[lower] ?? []), ...endings(lower)];
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function search(sentence: string, forms: string[]): Found | null {
  // Longest first, so "makes" is not found as "make".
  const list = [...new Set(forms)].sort((a, b) => b.length - a.length).map(escape);
  const m = new RegExp(`(^|[^A-Za-z])(${list.join('|')})(?![A-Za-z])`, 'i').exec(sentence);
  if (!m) return null;
  const from = m.index + m[1].length;
  return { before: sentence.slice(0, from), form: m[2], after: sentence.slice(from + m[2].length) };
}

/** Headwords as in the dictionary: "a.m.", "programme / program", "look (at)". */
export function headForms(en: string): string[] {
  return en
    .split(/\s*[/,]\s*/)
    .flatMap((h) => [h, h.replace(/\s*\([^)]*\)/g, ''), h.replace(/[()]/g, '')])
    .map((h) => h.trim())
    .filter(Boolean);
}

export function findWord(word: Pick<VocabWord, 'en' | 'example'>): Found | null {
  const heads = headForms(word.en);
  const plain = search(word.example, heads);
  if (plain) return plain;
  const forms = heads.flatMap((h) => {
    const [first, ...rest] = h.split(' ');
    const tail = rest.length ? ` ${rest.join(' ')}` : '';
    return inflected(first).map((f) => f + tail);
  });
  return search(word.example, forms);
}
