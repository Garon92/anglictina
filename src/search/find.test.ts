import { describe, expect, it } from 'vitest';
import { find } from './find';

const first = (q: string) => find(q).groups[0]?.hits[0];

describe('search', () => {
  it('finds a word in both languages, with or without diacritics', () => {
    expect(first('house')?.en).toBe('house');
    expect(first('dům')?.en).toBe('house');
    expect(first('dum')?.en).toBe('house');
  });
  it('finds the word behind an inflected form', () => {
    expect(find('went').formOf?.en).toBe('go');
    expect(find('children').formOf?.en).toBe('child');
    expect(find('house').formOf).toBeUndefined();
  });
  it('finds rules and exercises by their names', () => {
    const kinds = find('předložky').groups.map((g) => g.kind);
    expect(kinds.slice(0, 2)).toEqual(['rule', 'page']);
    expect(find('present perfect').groups[0].hits[0].to).toBe('/grammar-ref?t=present_perfect');
  });
  it('needs at least two letters', () => {
    expect(find('a').total).toBe(0);
    expect(find('xqzw').total).toBe(0);
  });
});
