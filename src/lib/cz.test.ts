import { describe, expect, it } from 'vitest';
import { cz } from './cz';

describe('Czech typography', () => {
  it('ties one-letter words to the next one', () => {
    expect(cz('Na otázku a v parku i u lesa.')).toBe('Na otázku a\u00a0v\u00a0parku i\u00a0u\u00a0lesa.');
    expect(cz('V češtině („k moři“)')).toBe('V\u00a0češtině („k\u00a0moři“)');
  });
  it('keeps a number with its unit', () => {
    expect(cz('8 z 60 bodů, 24. prosince, 55 %')).toBe('8\u00a0z\u00a060\u00a0bodů, 24.\u00a0prosince, 55\u00a0%');
  });
  it('leaves everything else alone', () => {
    expect(cz('Nejdřív kde, potom kdy.')).toBe('Nejdřív kde, potom kdy.');
    expect(cz('')).toBe('');
  });
});
