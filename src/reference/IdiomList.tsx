import { useState } from 'react';
import { COLLOCATIONS, IDIOMS } from '../data/idioms';
import type { MoreProps } from '../pages/drills';
import { Seg } from '../ui/ui';
import { DictList } from './parts';

export default function IdiomList({ topic, level }: MoreProps) {
  const [tab, setTab] = useState<'collocations' | 'idioms'>('collocations');
  const shown = topic === 'collocation' ? 'collocations' : topic ? 'idioms' : tab;
  const entries =
    shown === 'collocations'
      ? COLLOCATIONS.filter((c) => !level || c.level === level).map((c) => ({ id: c.id, en: c.full, cs: c.meaningCs, example: c.example, fav: 'collocation' as const }))
      : IDIOMS.filter((i) => (!level || i.level === level) && (!topic || i.category === topic)).map((i) => ({
          id: i.id,
          en: i.idiom,
          cs: i.czechEquivalent ? `${i.meaningCs} (${i.czechEquivalent})` : i.meaningCs,
          example: i.example,
          exampleCs: i.exampleCs,
          fav: 'idiom' as const,
        }));
  return (
    <>
      {!topic && (
        <div className="mb-2">
          <Seg label="Seznam" value={tab} onChange={setTab} options={[{ value: 'collocations', label: 'Kolokace' }, { value: 'idioms', label: 'Idiomy' }]} />
        </div>
      )}
      <DictList key={shown} entries={entries} />
    </>
  );
}
