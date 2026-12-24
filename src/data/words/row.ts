import type { VocabWord } from '../../types';

/** id, anglicky, česky, slovní druh, příklad, překlad příkladu */
export type WordRow = readonly [id: string, en: string, cs: string, pos: VocabWord['partOfSpeech'], example: string, exampleCs: string];
