/** Work with gaps ("___") in sentences. */
import { primaryAnswer } from '../lib/answer';

const GAP = /_{3,}/g;

export function countGaps(s: string): number {
  return (s.match(GAP) ?? []).length;
}

export function splitGaps(s: string): string[] {
  return s.split(GAP);
}

/** "I ___ ___ this film" → "I ___ this film": gaps next to each other are one verb form. */
export function mergeGaps(s: string): string {
  return s.replace(/_{3,}(?:\s+_{3,})+/g, '___');
}

export function tidy(s: string): string {
  return s
    .replace(/\s+([.,!?;:])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * One variant of the answer split into one part per gap ("has ... gone", "- / the / the" or plain
 * words); null when it does not fit the number of gaps.
 */
export function partsFor(variant: string, gaps: number): string[] | null {
  const clean = (list: string[]) => list.map((p) => p.trim()).filter(Boolean);
  if (gaps <= 1) return [variant.trim()];
  const dots = clean(variant.split(/\.\.\.|…/));
  if (dots.length === gaps) return dots;
  const slashes = clean(variant.split('/'));
  if (dots.length === 1 && slashes.length === gaps) return slashes;
  const words = clean(variant.replace(/\.\.\.|…/g, ' ').split(/\s+/));
  return words.length === gaps ? words : null;
}

/** All variants of an answer that fit the gaps of the prompt. */
export function gapAnswers(prompt: string, answer: string): string[][] {
  const gaps = countGaps(prompt);
  return answer
    .split('|')
    .map((v) => partsFor(v, gaps))
    .filter((v): v is string[] => !!v);
}

/** The sentence with its gaps filled; verb hints in brackets — "___ (go)", "… (STEAL)" — disappear. */
export function fillGaps(prompt: string, parts: string[]): string {
  let i = 0;
  const filled = prompt.replace(/_{3,}(\s*\([^)]*\))?/g, () => (parts[i++] ?? '').replace(/^[-–]$/, ''));
  return tidy(filled.replace(/\s*\([^)]*\)\s*$/, ''));
}

/** The whole right sentence of a gap exercise (undefined when there is nothing to fill). */
export function modelOf(prompt: string, answer: string): string | undefined {
  const parts = gapAnswers(prompt, primaryAnswer(answer))[0];
  return countGaps(prompt) > 0 && parts ? fillGaps(prompt, parts) : undefined;
}

/** Drop the final bracket: "It was a ___ day. (BEAUTY)" → sentence + "BEAUTY". */
export function trailingBracket(s: string): { text: string; bracket?: string } {
  const m = s.match(/\s*\(([^)]+)\)\s*$/);
  return m && m.index !== undefined ? { text: s.slice(0, m.index).trim(), bracket: m[1].trim() } : { text: s };
}

export const norm = (s: string) => s.trim().toLowerCase();

/** "burnt/burned" → ["burnt", "burned"] */
export function forms(form: string): string[] {
  return form.split(/[/|]/).map((s) => s.trim()).filter(Boolean);
}

/** Czech meanings without explanatory brackets: "půjčit (někomu), vypůjčit" → [půjčit, vypůjčit]. */
export function senses(cs: string): string[] {
  return cs
    .replace(/\s*\([^)]*\)/g, '')
    .split(/[,;/]/)
    .map(norm)
    .filter(Boolean);
}

const bare = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/**
 * Czech meaning used as a question: notes that quote the English word ("spousta (a lot)", "román
 * (ne „novela“)") and senses written the same way ("design / návrh") would give the answer away.
 */
export function askedMeaning(cs: string, en: string): string {
  const heads = en.split(/\s*[/,]\s*/).map((h) => bare(h).trim()).filter(Boolean);
  const tells = (s: string) => heads.some((h) => ` ${bare(s).replace(/[^a-z0-9.']+/g, ' ')} `.includes(` ${h} `));
  const open = cs.replace(/\s*\(([^)]*)\)/g, (all, note: string) => (tells(note) || note.includes('„') ? '' : all)).trim();
  const parts = open.split(/\s*\/\s*/);
  const quiet = parts.map((p) => p.split(/\s*,\s*/).filter((x) => !tells(x)).join(', ')).filter(Boolean);
  return quiet.join(' / ') || open || cs;
}

export function shareSense(a: string, b: string): boolean {
  const own = senses(a);
  return senses(b).some((s) => own.includes(s));
}
