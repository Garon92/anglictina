/** Text for searching: without diacritics, capital letters and non-breaking spaces. */
export function fold(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u00a0/g, ' ').toLowerCase().trim();
}
