import { useState } from 'react';
import { appStore } from '../lib/appStore';
import { mixRound } from '../tasks/mix';
import { TaskRun } from '../tasks/TaskRun';
import type { Entry, Level } from '../tasks/types';
import { FormRow, PageHead, Pick } from '../ui/ui';

const COUNTS = [10, 20, 30];
const DIFFICULTY: { value: string; label: string; levels?: Level[] }[] = [
  { value: 'easy', label: 'Lehčí', levels: ['A1', 'A2'] },
  { value: 'all', label: 'Všechno' },
];

export default function MixedQuiz() {
  const last = appStore.get('drills').mixed ?? {};
  const [count, setCount] = useState(last.count ?? 20);
  const [level, setLevel] = useState(last.level === 'all' ? 'all' : 'easy');
  const [run, setRun] = useState<{ no: number; entries: Entry[] } | null>(null);
  const [busy, setBusy] = useState(false);

  function remember(n: number, l: string) {
    setCount(n);
    setLevel(l);
    appStore.set('drills', { ...appStore.get('drills'), mixed: { count: n, level: l } });
  }
  async function start() {
    if (busy) return;
    setBusy(true);
    const entries = await mixRound({ count, levels: DIFFICULTY.find((d) => d.value === level)?.levels });
    setRun({ no: (run?.no ?? 0) + 1, entries });
    setBusy(false);
  }

  if (run) return <TaskRun key={run.no} entries={run.entries} module="mixed" title="Mix ze všeho" mixed onExit={() => setRun(null)} onAgain={() => void start()} />;
  return (
    <div className="page">
      <PageHead back="/practice" title="Mix ze všeho" sub="Slovíčka, gramatika, předložky a ustálená spojení na přeskáčku. Jen se klepe, nic se nepíše." />
      <section className="drill__start sheet" aria-label="Nastavení">
        <div className="form">
          <FormRow label="Počet otázek" wide>
            <Pick label="Počet otázek" value={String(count)} options={COUNTS.map((n) => ({ value: String(n), label: String(n) }))} onChange={(v) => remember(Number(v), level)} />
          </FormRow>
          <FormRow label="Obtížnost" wide>
            <Pick label="Obtížnost" value={level} options={DIFFICULTY} onChange={(v) => remember(count, v)} />
          </FormRow>
        </div>
        <div className="drill__go">
          <button type="button" className="btn btn--go btn--big w-full" disabled={busy} onClick={() => void start()}>Začít</button>
        </div>
      </section>
    </div>
  );
}
