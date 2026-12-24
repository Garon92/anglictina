import { useState } from 'react';
import { CONFUSABLE_PAIRS } from '../data/confusables';
import { cz } from '../lib/cz';
import { fold } from '../lib/fold';
import type { MoreProps } from '../pages/drills';
import { Examples, Rule } from './parts';

export default function ConfusableList({ topic, level }: MoreProps) {
  const [query, setQuery] = useState('');
  const q = fold(query);
  const list = CONFUSABLE_PAIRS.filter(
    (p) => (!topic || p.category === topic) && (!level || p.level === level) && (!q || fold(`${p.wordA} ${p.wordB} ${p.meaningA_cs} ${p.meaningB_cs}`).includes(q)),
  );
  return (
    <div className="sheet">
      <div className="border-b border-border p-2">
        <input type="search" className="field" placeholder="Hledat slovo" aria-label="Hledat slovo" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      {list.length === 0 && <p className="note p-4">Takovou dvojici tu nemáme.</p>}
      {list.map((p) => (
        <Rule key={p.id} title={`${p.wordA} × ${p.wordB}`}>
          <p>{cz(p.explanationCs)}</p>
          <Examples
            items={[
              { en: p.exampleA, cs: `${p.wordA} = ${p.meaningA_cs}` },
              { en: p.exampleB, cs: `${p.wordB} = ${p.meaningB_cs}` },
            ]}
          />
        </Rule>
      ))}
    </div>
  );
}
