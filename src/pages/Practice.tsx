import { useEffect, useMemo, useState } from 'react';
import { getDrillSessions } from '../db';
import { fold } from '../lib/fold';
import { GROUPS, MODULES, moduleStats, type ModuleDef, type ModuleGroup, type ModuleStat } from '../modules';
import { getMistakeSummary } from '../progress';
import { Empty, Label, PageHead, Row } from '../ui/ui';
import { percentOf } from '../utils';

/** Which groups share a column on a wide screen. */
const COLUMNS: ModuleGroup[][] = [['vocab'], ['grammar'], ['skills', 'games', 'reference']];

export default function Practice() {
  const [stats, setStats] = useState<Record<string, ModuleStat>>({});
  const [mistakes, setMistakes] = useState<{ active: number; due: number }>({ active: 0, due: 0 });
  const [query, setQuery] = useState('');

  useEffect(() => {
    getDrillSessions().then((s) => setStats(moduleStats(s))).catch(() => {});
    getMistakeSummary().then(setMistakes).catch(() => {});
  }, []);

  const q = fold(query);
  const found = useMemo(
    () => MODULES.filter((m) => (q ? fold(`${m.title} ${m.desc} ${m.keywords ?? ''}`).includes(q) : !m.hidden)),
    [q],
  );

  return (
    <div className="page page--wide">
      <PageHead title="Procvičování">
        <input type="search" className="field practice__search" placeholder="Najít cvičení" aria-label="Najít cvičení" value={query} onChange={(e) => setQuery(e.target.value)} />
      </PageHead>
      {found.length === 0 ? (
        <Empty title="Nic takového tu není" action={<button type="button" className="btn" onClick={() => setQuery('')}>Zobrazit všechno</button>}>
          Slovíčka a pravidla najdeš lupou nahoře v liště.
        </Empty>
      ) : (
        <div className="columns3">
          {COLUMNS.map((groups, i) => (
            <div key={groups[0]}>
              {i === 0 && !q && (
                <div className="mb-[1.125rem]">
                  <Label>Tvoje chyby</Label>
                  <div className="sheet">
                    <Row
                      to="/mistakes"
                      mark={{ icon: 'repeat' }}
                      name="Opakování chyb"
                      desc={mistakes.active === 0 ? 'zatím žádné' : mistakes.due > 0 ? 'každá se vrátí, dokud ji dvakrát nezvládneš' : 'na dnešek hotovo'}
                      meta={mistakes.due > 0 ? <b className="text-accent-text">{mistakes.due}</b> : undefined}
                    />
                  </div>
                </div>
              )}
              {groups.map((g) => {
                const rows = found.filter((m) => m.group === g);
                if (rows.length === 0) return null;
                return (
                  <section key={g} className="group" aria-labelledby={`g-${g}`}>
                    <Label id={`g-${g}`}>{GROUPS.find((x) => x.id === g)?.title}</Label>
                    <ul className="sheet rows">
                      {rows.map((m) => (
                        <li key={m.id}><ModuleRow m={m} stat={stats[m.id]} /></li>
                      ))}
                    </ul>
                  </section>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ModuleRow({ m, stat }: { m: ModuleDef; stat?: ModuleStat }) {
  const share = stat && stat.total >= 5 ? percentOf(stat.correct, stat.total) : undefined;
  return <Row to={m.path} mark={m.mark} name={m.title} desc={m.desc} meta={share === undefined ? undefined : <span title="Správné odpovědi celkem">{share} %</span>} />;
}
