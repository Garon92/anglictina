import { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { getDrillSessions } from '../db';
import { appStore } from '../lib/appStore';
import { countLabel } from '../kit';
import { dayKey, daysBetween } from '../lib/dates';
import { getModule, moduleStats, type ModuleStat } from '../modules';
import { loadSource, type DrillModule } from '../tasks/registry';
import { filterEntries, getSeen, pickRound, type Filter, type Seen } from '../tasks/round';
import { TaskRun } from '../tasks/TaskRun';
import type { Entry, Source } from '../tasks/types';
import { FormRow, Label, PageHead, Pick } from '../ui/ui';
import { percentOf } from '../utils';
import { DRILLS } from './drills';

const COUNTS = [10, 15, 20];

/** A practice page: choose what, start, and have the rules or the word list at hand. */
export default function DrillPage({ module }: { module: DrillModule }) {
  const info = getModule(module)!;
  const { lead, More, moreTitle } = DRILLS[module];
  const [params] = useSearchParams();
  const [source, setSource] = useState<Source | null>(null);
  const [filter, setFilter] = useState<Filter>({});
  const [count, setCount] = useState(15);
  const [seen, setSeen] = useState<Seen>({});
  const [stat, setStat] = useState<ModuleStat>();
  const [round, setRound] = useState<{ no: number; entries: Entry[] } | null>(null);
  const [no, setNo] = useState(0);
  const wanted = params.get('t');

  const refresh = useCallback(async () => {
    const [s, sessions] = await Promise.all([getSeen(module), getDrillSessions().catch(() => [])]);
    setSeen(s);
    setStat(moduleStats(sessions)[module]);
  }, [module]);

  useEffect(() => {
    let alive = true;
    void loadSource(module).then((src) => {
      if (!alive) return;
      const last = appStore.get('drills')[module] ?? {};
      const next: Filter = {};
      for (const f of src.filters) {
        const value = f.id === 'topic' && wanted ? wanted : last[f.id];
        if (f.options.some((o) => o.value === value)) next[f.id] = value;
        else if (!f.all) next[f.id] = f.options[0].value;
      }
      setFilter(next);
      setCount(last.count ?? 15);
      setSource(src);
    });
    void refresh();
    return () => {
      alive = false;
    };
  }, [module, wanted, refresh]);

  if (!source) return null;

  const pool = filterEntries(source, filter);

  function remember(next: Filter, n: number) {
    setFilter(next);
    setCount(n);
    appStore.set('drills', { ...appStore.get('drills'), [module]: { ...next, count: n } });
  }

  function begin() {
    setNo(no + 1);
    setRound({ no: no + 1, entries: pickRound(pool, count, seen) });
  }

  if (round) {
    const leave = () => {
      setRound(null);
      void refresh();
    };
    return (
      <TaskRun
        key={round.no}
        entries={round.entries}
        module={module}
        title={info.title}
        session={{ tags: Object.values(filter).filter(Boolean), onSaved: () => void refresh() }}
        advice="Pravidla k tomu máš hned vedle zadání, stačí dát Hotovo."
        onExit={leave}
        onAgain={begin}
      />
    );
  }

  const done = pool.filter((e) => seen[e.id]).length;
  return (
    <div className="page page--mid">
      <PageHead back="/practice" title={info.title} sub={lead} />
      <div className="drill">
        <section className="drill__start sheet" aria-label="Nastavení kola">
          <div className="form">
            {source.filters.map((f) => (
              <FormRow key={f.id} label={f.label} wide>
                <Pick
                  label={f.label}
                  value={filter[f.id] ?? ''}
                  options={[...(f.all ? [{ value: '', label: f.all }] : []), ...f.options]}
                  onChange={(v) => remember({ ...filter, [f.id]: v || undefined }, count)}
                />
              </FormRow>
            ))}
            <FormRow label="Počet úloh" wide>
              <Pick label="Počet úloh" value={String(count)} options={COUNTS.map((n) => ({ value: String(n), label: String(n) }))} onChange={(v) => remember(filter, Number(v))} />
            </FormRow>
          </div>
          <div className="drill__go">
            <button type="button" className="btn btn--go btn--big w-full" disabled={pool.length === 0} onClick={begin}>Začít</button>
            <p className="note mt-2">{pool.length === 0 ? 'Téhle volbě žádná úloha neodpovídá.' : history(pool.length, done, stat)}</p>
          </div>
        </section>
        <section className="drill__more" aria-labelledby="more">
          <Label id="more">{moreTitle}</Label>
          <Suspense fallback={null}>
            <More topic={filter.topic} level={filter.level} />
          </Suspense>
        </section>
      </div>
    </div>
  );
}

/** "Zkoušeno 34 ze 110 · celkem 78 % správně · naposledy včera" */
function history(total: number, done: number, stat?: ModuleStat): string {
  const parts = [done ? `Zkoušeno ${done} z ${total}` : countLabel(total, 'úloha', 'úlohy', 'úloh')];
  if (stat && stat.total >= 5) parts.push(`celkem ${percentOf(stat.correct, stat.total)} % správně`);
  if (stat?.lastDay) {
    const days = daysBetween(stat.lastDay, dayKey());
    parts.push(days <= 0 ? 'naposledy dnes' : days === 1 ? 'naposledy včera' : `naposledy před ${countLabel(days, 'dnem', 'dny', 'dny')}`);
  }
  return parts.join(' · ');
}
