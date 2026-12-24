import { describe, expect, it } from 'vitest';
import { parseWordList } from './ownWords';

describe('pasted list of words', () => {
  it('understands the usual separators and skips the rest', () => {
    expect(parseWordList('anglicky;česky\ndog;pes\n"cat"; "kočka"\n# poznámka\nmother-in-law - tchyně\nrun\tběžet\nso = tak\nup=nahoru\nsea, moře\nnic\n')).toEqual([
      { en: 'dog', cs: 'pes' },
      { en: 'cat', cs: 'kočka' },
      { en: 'mother-in-law', cs: 'tchyně' },
      { en: 'run', cs: 'běžet' },
      { en: 'so', cs: 'tak' },
      { en: 'up', cs: 'nahoru' },
      { en: 'sea', cs: 'moře' },
    ]);
  });
  it('keeps commas in the translation', () => {
    expect(parseWordList('run – běžet, utíkat')).toEqual([{ en: 'run', cs: 'běžet, utíkat' }]);
  });
});
