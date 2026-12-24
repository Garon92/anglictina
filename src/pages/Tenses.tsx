import { useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router';
import { TENSES, type Tense } from '../data/tenses';
import { useSpeaker } from '../hooks/useSpeaker';
import { cz } from '../lib/cz';
import { Marked, unmarked } from '../reference/Marked';
import { Examples } from '../reference/parts';
import { Timeline } from '../reference/Timeline';
import { PageHead, Speak } from '../ui/ui';

export default function Tenses() {
  const [params] = useSearchParams();
  const open = params.get('t');
  const target = useRef<HTMLDetailsElement>(null);
  useEffect(() => void target.current?.scrollIntoView({ block: 'start' }), [open]);
  return (
    <div className="page page--mid">
      <PageHead back="/practice" title="Přehled časů" sub="Jedna věta ve všech časech. Křížek je událost, vlnka děj, který trvá." />
      <div className="sheet folds">
        {TENSES.map((t) => (
          <details key={t.id} ref={t.id === open ? target : undefined} className="fold tense" open={t.id === open || undefined} name="tense">
            <summary>
              <span className="tense__name">
                <span lang="en">{t.en}</span>
                <span className="note">{t.cs}, {t.level}</span>
              </span>
              <Timeline marks={t.line} label={t.lead} />
            </summary>
            <Detail t={t} />
          </details>
        ))}
      </div>
      <p className="note mt-3">
        Všechno na jedné stránce k vytištění najdeš v <Link to="/cheatsheet">taháku</Link>.
      </p>
    </div>
  );
}

function Detail({ t }: { t: Tense }) {
  const { say } = useSpeaker();
  const rows: [string, string][] = [...t.yes.map((s): [string, string] => ['+', s]), ['–', t.no], ['?', t.ask]];
  return (
    <div className="fold__body tense__body">
      <div>
        <p className="mb-2">{cz(t.lead)}</p>
        <ul className="pairs !mt-0">
          {rows.map(([sign, s]) => (
            <li key={s}>
              <span className="tense__sign" aria-hidden="true">{sign}</span>
              <span className="flex-1"><Marked text={s} /></span>
              <Speak onClick={() => say(unmarked(s))} label={`Přehrát: ${unmarked(s)}`} />
            </li>
          ))}
        </ul>
      </div>
      <div>
        <p className="note font-semibold">Kdy se používá</p>
        <ul className="points mt-1">
          {t.usage.map((u) => <li key={u}>{cz(u)}</li>)}
        </ul>
        <p className="note mt-3 font-semibold">Podle čeho ho poznáš</p>
        <p lang="en" className="text-[1.0625rem]">{t.signals.join(', ')}</p>
        <Examples items={t.examples} />
        {t.topic && (
          <p className="mt-3 flex flex-wrap gap-2">
            <Link to={`/grammar?t=${t.topic}`} className="btn btn--go">Procvičit</Link>
            <Link to={`/grammar-ref?t=${t.topic}`} className="btn">Podrobná pravidla</Link>
          </p>
        )}
      </div>
    </div>
  );
}
