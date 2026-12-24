import { useEffect, useMemo, useState } from 'react';
import { VOCABULARY } from '../data/vocabulary';
import { getAllSRSStates } from '../db';
import { DictList } from '../reference/parts';
import { MATURE_DAYS } from '../srs';
import type { SRSState } from '../types';
import { Seg } from '../ui/ui';
import { VOCAB_DECK } from './deck';

type Show = 'all' | 'learning' | 'known' | 'hard';

const FITS: Record<Show, (s: SRSState | undefined) => boolean> = {
  all: () => true,
  learning: (s) => !!s && s.intervalDays < MATURE_DAYS,
  known: (s) => !!s && s.intervalDays >= MATURE_DAYS,
  hard: (s) => !!s && (s.lapses >= 2 || s.ease < 2),
};

/** The whole dictionary, also only the words in work. */
export function WordList() {
  const [states, setStates] = useState<Map<string, SRSState>>(new Map());
  const [show, setShow] = useState<Show>('all');
  useEffect(() => {
    void getAllSRSStates(VOCAB_DECK).then((list) => setStates(new Map(list.filter((s) => s.totalReviews > 0).map((s) => [s.cardId, s])))).catch(() => {});
  }, []);
  const entries = useMemo(
    () => VOCABULARY.filter((w) => FITS[show](states.get(w.id))).map((w) => ({ id: `vocab_${w.id}`, en: w.en, cs: w.cs, example: w.example, exampleCs: w.exampleCs, fav: 'vocab' as const })),
    [show, states],
  );
  return (
    <>
      <div className="mb-2">
        <Seg
          label="Která slova"
          value={show}
          onChange={setShow}
          options={[
            { value: 'all', label: 'Všechna' },
            { value: 'learning', label: 'Učím se' },
            { value: 'known', label: 'Umím' },
            { value: 'hard', label: 'Potíže' },
          ]}
        />
      </div>
      <DictList key={show} entries={entries} empty={show === 'hard' ? 'Žádné slovo ti zatím potíže nedělá.' : show === 'all' ? undefined : 'Tady zatím nic není.'} />
    </>
  );
}
