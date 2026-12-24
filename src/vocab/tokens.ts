/** A run of letters (with an apostrophe or a hyphen inside); "19th" and "10p" are not words to look up. */
const TOKEN = /[\p{L}\d]+(?:['’-]\p{L}+)*/gu;

/** Words of a text that can be looked up. */
export const words = (text: string): string[] => [...text.matchAll(TOKEN)].map((m) => m[0]).filter((w) => !/\d/.test(w));

/** Start and end of the word at the given place of a text. */
export function wordSpan(text: string, at: number): [number, number] | null {
  for (const m of text.matchAll(TOKEN)) {
    const end = m.index + m[0].length;
    if (at >= m.index && at <= end) return /\d/.test(m[0]) ? null : [m.index, end];
  }
  return null;
}
