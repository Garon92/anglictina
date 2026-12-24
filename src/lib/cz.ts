/**
 * Czech typography: a one-letter word never stays alone at the end of a line and a number is not
 * torn from what it counts ("v parku", "z 60 bodů", "24. prosince").
 */
export function cz(text: string): string {
  return tieShort(text).replace(/(\d\.?) (?=[a-zá-žA-ZÁ-Ž%])/g, '$1\u00a0');
}

/** Only the one-letter words. Also used on the source code itself, see vite.config.ts. */
export function tieShort(text: string): string {
  return text.replace(/(^|[\s(„])((?:[kosuvzaiKOSUVZAI] )+)(?=\S)/g, (_, before: string, short: string) => before + short.replace(/ /g, '\u00a0'));
}
