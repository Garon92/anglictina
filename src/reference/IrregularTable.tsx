import { useState } from 'react';
import { IRREGULAR_VERBS } from '../data/irregularVerbs';
import { useSpeaker } from '../hooks/useSpeaker';
import { fold } from '../lib/fold';
import { sayForms, showForm, threeForms } from '../tasks/build/irregular';
import { Speak } from '../ui/ui';
import type { MoreProps } from '../pages/drills';

/** Three forms side by side. */
export default function IrregularTable({ level }: MoreProps) {
  const { say } = useSpeaker();
  const [query, setQuery] = useState('');
  const q = fold(query);
  const verbs = IRREGULAR_VERBS.filter((v) => (!level || v.level === level) && (!q || fold(`${v.base} ${v.past} ${v.pastParticiple} ${v.meaningCs}`).includes(q)));
  return (
    <div className="sheet">
      <div className="border-b border-border p-2">
        <input type="search" className="field" placeholder="Hledat sloveso, třeba went nebo psát" aria-label="Hledat sloveso" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      {verbs.length === 0 ? (
        <p className="note p-4">Takové sloveso v tabulce není.</p>
      ) : (
        <table className="forms">
          <thead>
            <tr>
              <th scope="col">Základní tvar</th>
              <th scope="col">Minulý čas</th>
              <th scope="col">Příčestí</th>
              <th scope="col" className="forms__cs">Význam</th>
              <th><span className="sr-only">Výslovnost</span></th>
            </tr>
          </thead>
          <tbody>
            {verbs.map((v) => (
              <tr key={v.id}>
                <td lang="en" className="font-bold">
                  {v.base}
                  <span className="note forms__under" lang="cs">{v.meaningCs}</span>
                </td>
                <td lang="en">{showForm(v.past)}</td>
                <td lang="en">{showForm(v.pastParticiple)}</td>
                <td className="forms__cs text-muted">{v.meaningCs}</td>
                <td><Speak onClick={() => say(sayForms(v))} label={`Přehrát: ${threeForms(v)}`} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
