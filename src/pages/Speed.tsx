import { useEffect, useMemo, useRef, useState } from 'react';
import { useKeyboard } from '../hooks/useKeyboard';
import { countLabel, createStore, isDialogOpen } from '../kit';
import { appStore } from '../lib/appStore';
import { confirmLeave, enterFocusMode } from '../lib/activeSession';
import { pairTask, withOptions, type Pair } from '../tasks/build/pairs';
import { Result } from '../tasks/TaskRun';
import type { ChoiceTask } from '../tasks/types';
import { useSession } from '../tasks/useSession';
import { Icon } from '../ui/icons';
import { FormRow, Kbd, PageHead, Pick } from '../ui/ui';
import { shuffleArray } from '../utils';
import { usePools, type Pool } from '../vocab/pools';

const LIMIT = 60_000;
/** The right answer stays on the screen for a moment; the clock stands still meanwhile. */
const SHOW_RIGHT = 260;
const SHOW_WRONG = 1500;
const MIN_WORDS = 12;

const store = createStore('anglictina-speed', { version: 1, defaults: { best: 0, minute: 0 } });

export default function Speed() {
  const pools = usePools(MIN_WORDS);
  const [chosen, setChosen] = useState(appStore.get('drills').speed?.topic ?? '');
  const [run, setRun] = useState(0);
  const [playing, setPlaying] = useState(false);

  if (!pools) return null;
  const pool = pools.find((p) => p.id === chosen) ?? pools[0];
  const start = () => {
    setRun(run + 1);
    setPlaying(true);
    window.scrollTo({ top: 0 });
  };
  if (playing) return <Minute key={run} pool={pool} onExit={() => setPlaying(false)} onAgain={start} />;

  const best = store.get('minute');
  return (
    <div className="page">
      <PageHead back="/practice" title="Rychlovka" sub="Kolik slov poznáš za minutu? Vybíráš ze tří překladů. Po odpovědi se čas na chvilku zastaví." />
      <section className="drill__start sheet" aria-label="Nastavení">
        <div className="form">
          <FormRow label="Slova" wide>
            <Pick
              label="Slova"
              value={pool.id}
              options={pools.map((p) => ({ value: p.id as string, label: p.label }))}
              onChange={(v) => {
                setChosen(v);
                appStore.set('drills', { ...appStore.get('drills'), speed: { topic: v } });
              }}
            />
          </FormRow>
        </div>
        <div className="drill__go">
          <button type="button" className="btn btn--go btn--big w-full" onClick={start}>Spustit minutu</button>
          {best > 0 && <p className="note mt-2">Tvůj rekord: {countLabel(best, 'slovo', 'slova', 'slov')}</p>}
        </div>
      </section>
    </div>
  );
}

function* endless(pool: readonly Pair[]): Generator<ChoiceTask> {
  let last: Pair | undefined;
  for (;;) {
    for (const p of shuffleArray([...pool])) {
      if (p === last) continue;
      last = p;
      const task = pairTask(p, 'en', pool);
      if (task.kind === 'choice') yield withOptions(task, 3);
    }
  }
}

function Minute({ pool, onExit, onAgain }: { pool: Pool; onExit: () => void; onAgain: () => void }) {
  const questions = useMemo(() => endless(pool.pairs), [pool]);
  const [task, setTask] = useState<ChoiceTask>(() => questions.next().value as ChoiceTask);
  const [picked, setPicked] = useState<number | null>(null);
  const [left, setLeft] = useState(LIMIT);
  const [record, setRecord] = useState<{ best: number; isNewBest: boolean; before: number } | null>(null);
  const session = useSession('speed', { tags: [pool.id] });
  const paused = useRef(false);

  useEffect(() => (record ? undefined : enterFocusMode()), [record]);

  // The clock runs only while a question is open and visible.
  const ticking = !record && picked === null;
  useEffect(() => {
    if (!ticking) return;
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const dt = now - last;
      last = now;
      if (!document.hidden && !isDialogOpen() && !paused.current) setLeft((v) => Math.max(0, v - Math.min(dt, 400)));
    }, 100);
    return () => window.clearInterval(id);
  }, [ticking]);

  const over = left <= 0 && picked === null && !record;
  useEffect(() => {
    if (!over) return;
    void session.finish().then(() => {
      const before = store.get('minute');
      setRecord({ ...store.submitBest('minute', session.correct), before });
      window.scrollTo({ top: 0 });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [over]);

  function answer(i: number) {
    if (picked !== null || record || over || i >= task.options.length) return;
    const correct = i === task.right;
    setPicked(i);
    session.answer(task, { correct, user: task.options[i] });
    window.setTimeout(() => {
      setTask(questions.next().value as ChoiceTask);
      setPicked(null);
    }, correct ? SHOW_RIGHT : SHOW_WRONG);
  }

  async function exit() {
    paused.current = true;
    if (await confirmLeave()) onExit();
    paused.current = false;
  }
  useKeyboard(
    record ? { Escape: onExit } : { Escape: () => void exit(), 1: () => answer(0), 2: () => answer(1), 3: () => answer(2), a: () => answer(0), b: () => answer(1), c: () => answer(2) },
    true,
    ['Escape'],
  );

  if (record) {
    const { isNewBest, before, best } = record;
    return (
      <Result
        answers={session.answers}
        title="Rychlovka"
        headline={
          <>
            <b>{session.correct}</b> {countLabel(session.correct, 'slovo', 'slova', 'slov').replace(/^\S+\s/, '')} za minutu
          </>
        }
        remark={isNewBest && session.correct > 0 ? (before > 0 ? `Nový rekord. Předtím to bylo ${before}.` : 'To je tvůj první zápis, příště ho zkus překonat.') : `Tvůj rekord je ${best}.`}
        onExit={onExit}
        onAgain={onAgain}
        againLabel="Ještě jednou"
      />
    );
  }

  const secs = Math.ceil(left / 1000);
  return (
    <div className="page dash">
      <div className="xbar">
        <button type="button" className="xbar__exit" onClick={() => void exit()} aria-label="Ukončit" title="Ukončit (Esc)">
          <Icon name="close" />
        </button>
        <div className="dash__clock" role="timer" aria-label="Zbývající čas">
          <span className={left < 10_000 ? 'is-low' : ''} style={{ width: `${(left / LIMIT) * 100}%` }} />
        </div>
        <span className="xbar__count">{secs} s</span>
      </div>
      <div className="dash__word">
        <p className="dash__score" aria-live="polite">
          <span className="sr-only">Správně: </span>
          {session.correct}
        </p>
        <p lang="en" key={`${session.answers.length}`}>{task.prompt}</p>
      </div>
      <div className="dash__answers">
        {task.options.map((o, i) => {
          const state = picked === null ? '' : i === task.right ? ' is-right' : i === picked ? ' is-wrong' : ' is-dim';
          return (
            <button key={`${session.answers.length}-${i}`} type="button" className={`dash__answer${state}`} onClick={() => answer(i)} aria-disabled={picked !== null}>
              <span>{o}</span>
              <Kbd>{i + 1}</Kbd>
            </button>
          );
        })}
      </div>
    </div>
  );
}
