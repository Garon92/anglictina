import { EC_CATEGORIES, ERROR_CORRECTIONS, type ErrorCorrectionExercise } from '../../data/errorCorrection';
import type { FixToken, Source, Task } from '../types';
import { levelFilter, topicOptions } from './options';

const TOKEN = /[\p{L}\p{N}_'’]+(?:-[\p{L}\p{N}_'’]+)*|[^\s\p{L}\p{N}_]/gu;

interface Token extends FixToken {
  start: number;
  end: number;
}

function tokenize(s: string): Token[] {
  return [...s.matchAll(TOKEN)].map((m) => {
    const start = m.index ?? 0;
    return {
      text: m[0],
      start,
      end: start + m[0].length,
      word: /[\p{L}\p{N}]/u.test(m[0]),
      spaceBefore: start > 0 && /\s/.test(s[start - 1]),
    };
  });
}

const same = (a: string, b: string) => a.toLowerCase().replace(/’/g, "'") === b.toLowerCase().replace(/’/g, "'");
const equal = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => same(x, b[i]));
const words = (s: string) => tokenize(s).map((t) => t.text);

/**
 * Where the mistake is: the occurrence of `errorWord` whose replacement gives `correctedSentence`
 * (an earlier "a" or "in" with the same spelling is not the mistake); failing that, the words in
 * which the two sentences differ; failing that, the first occurrence.
 */
export function locate(ex: ErrorCorrectionExercise): { tokens: Token[]; span: number[]; wrong: string } {
  const tokens = tokenize(ex.sentence);
  const s = tokens.map((t) => t.text);
  const c = words(ex.correctedSentence);
  const e = words(ex.errorWord);
  const fixes = ex.correctedWord.split('|').map((a) => words(a.trim()));
  let from = -1;
  let to = -1;
  let first = -1;
  for (let i = 0; e.length && i + e.length <= s.length; i++) {
    if (!e.every((t, j) => same(t, s[i + j]))) continue;
    if (first < 0) first = i;
    if (fixes.some((f) => equal([...s.slice(0, i), ...f, ...s.slice(i + e.length)], c))) {
      from = i;
      to = i + e.length;
      break;
    }
  }
  if (from < 0) {
    let p = 0;
    while (p < s.length && p < c.length && same(s[p], c[p])) p++;
    let q = 0;
    while (q < s.length - p && q < c.length - p && same(s[s.length - 1 - q], c[c.length - 1 - q])) q++;
    if (p < s.length - q) {
      from = p;
      to = s.length - q;
    } else if (first >= 0) {
      from = first;
      to = first + e.length;
    }
  }
  const span = from < 0 ? [] : Array.from({ length: to - from }, (_, i) => from + i);
  return { tokens, span, wrong: span.length ? ex.sentence.slice(tokens[from].start, tokens[to - 1].end) : ex.errorWord };
}

function make(ex: ErrorCorrectionExercise): Task {
  const { tokens, span, wrong } = locate(ex);
  // The whole corrected sentence is fine too, with any of the accepted corrections.
  const whole = span.length
    ? ex.correctedWord.split('|').map((fix) => ex.sentence.slice(0, tokens[span[0]].start) + fix.trim() + ex.sentence.slice(tokens[span[span.length - 1]].end))
    : [];
  return {
    kind: 'fix',
    id: ex.id,
    module: 'error_correction',
    category: ex.category,
    level: ex.level,
    ask: 'Ve větě je jedna chyba. Klepni na ni.',
    prompt: ex.sentence,
    lang: 'en',
    tokens: tokens.map(({ text, word, spaceBefore }) => ({ text, word, spaceBefore })),
    span,
    wrong,
    answer: ex.correctedWord,
    accept: [...new Set([ex.correctedSentence, ...whole])],
    explanation: ex.explanationCs,
    model: ex.correctedSentence,
    saved: { prompt: `${ex.sentence} (${wrong} → ?)`, context: `Čím nahradit „${wrong}“?` },
  };
}

export const source: Source = {
  module: 'error_correction',
  entries: ERROR_CORRECTIONS.map((ex) => ({ id: ex.id, level: ex.level, topic: ex.category, make: () => make(ex) })),
  filters: [
    { id: 'topic', label: 'Druh chyby', all: 'Všechny', options: topicOptions(EC_CATEGORIES, ERROR_CORRECTIONS.map((e) => e.category)) },
    levelFilter(ERROR_CORRECTIONS.map((e) => e.level)),
  ],
};
