import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { onDialogChange, toast } from '../kit';
import { enterFocusMode, setActiveSession } from '../lib/activeSession';
import { safeConfirm } from '../lib/confirm';
import { playComplete } from '../sounds';
import { Drawer } from '../ui/Drawer';
import { Icon } from '../ui/icons';
import { Empty, PageHead } from '../ui/ui';
import { prepare, stopSpeaking } from '../voice';
import { AnswerSheet } from './AnswerSheet';
import { clock } from './clock';
import { Cover } from './Cover';
import { PartHead } from './PartHead';
import PartView from './PartViews';
import { createRun, loadRun, pauseRun, resumeRun, runParts, runSource, saveRun, setTitle, submitRun, type ExamRun } from './run';
import { answeredCount } from './scoring';
import { recordingsOf } from './sets';
import { filled, makeRoom } from './start';
import { MODE_LABELS, partInfo, partOfTask, type ExamMode, type PartNo } from './structure';

type View =
  | { kind: 'loading' | 'missing' }
  | { kind: 'cover'; mode: Exclude<ExamMode, 'part'>; setId: string }
  | { kind: 'run'; run: ExamRun }
  | { kind: 'done'; attempt?: number };

/** Seconds left; the value stands still while the run is paused. */
function useRemaining(run: ExamRun | null): number | null {
  const deadline = run?.timed ? run.deadline : null;
  const frozen = run?.remainingMs;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!deadline || frozen !== undefined) return;
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const t = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(t);
    };
  }, [deadline, frozen]);
  if (!deadline) return null;
  return Math.max(0, Math.round((frozen ?? deadline - now) / 1000));
}

const MODES = new Set(['full', 'listening', 'reading', 'part']);

/** Runs a test. The address says what to start; without parameters the unfinished one continues. */
export default function ExamRunner() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [view, setView] = useState<View>({ kind: 'loading' });
  const submitting = useRef(false);

  const begin = useCallback(
    async (run: ExamRun) => {
      await saveRun(run);
      navigate('/exam/run', { replace: true }); // a reload continues instead of starting over
      window.scrollTo({ top: 0 });
      setView({ kind: 'run', run });
    },
    [navigate],
  );

  const mounted = useRef(false);
  const started = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    if (started.current) return; // once per visit: it may ask a question
    started.current = true;
    void (async () => {
      const mode = params.get('mode');
      if (mode && MODES.has(mode)) {
        const setId = params.get('set') ?? 'set-a';
        if (mode !== 'part') {
          setView({ kind: 'cover', mode: mode as Exclude<ExamMode, 'part'>, setId });
          return;
        }
        const part = Math.min(10, Math.max(1, Number(params.get('part')) || 1)) as PartNo;
        const free = await makeRoom();
        if (!mounted.current) return;
        if (free) await begin(createRun({ mode: 'part', part, setId, practice: true }));
        else navigate('/exam', { replace: true });
        return;
      }
      const run = await loadRun();
      setView(run ? { kind: 'run', run: resumeRun(run) } : { kind: 'missing' });
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => () => stopSpeaking(), []);

  // Keep the run saved; the clock stops when the page is left.
  const run = view.kind === 'run' ? view.run : null;
  const latest = useRef<ExamRun | null>(null);
  latest.current = run;
  useEffect(() => {
    let left: ExamRun | null = null;
    const leave = () => {
      if (!latest.current || submitting.current) return;
      left = pauseRun(latest.current);
      void saveRun(left);
    };
    // Back from the browser's page cache: go on from the moment the page was left.
    const back = (e: PageTransitionEvent) => {
      if (e.persisted && left) setView({ kind: 'run', run: resumeRun(left) });
    };
    window.addEventListener('pagehide', leave);
    window.addEventListener('pageshow', back);
    return () => {
      window.removeEventListener('pagehide', leave);
      window.removeEventListener('pageshow', back);
      leave();
    };
  }, []);
  useEffect(() => {
    if (!run) return;
    const t = window.setTimeout(() => !submitting.current && void saveRun(run), 400);
    return () => window.clearTimeout(t);
  }, [run]);

  const running = !!run;
  const runId = run?.id ?? '';
  // All recordings at the beginning, so that a lost connection does not matter later.
  useEffect(() => {
    if (latest.current) prepare(runParts(latest.current).flatMap((p) => recordingsOf(runSource(latest.current!)(p), p)));
  }, [runId]);
  useEffect(() => {
    if (!running) return;
    const focus = enterFocusMode();
    const off = setActiveSession({
      id: runId,
      confirm: true,
      title: 'Přerušit test?',
      message: 'Odpovědi i zbývající čas zůstanou uložené a v testu můžeš kdykoli pokračovat.',
      confirmLabel: 'Přerušit',
      cancelLabel: 'Zůstat v testu',
      finalize: async () => {
        stopSpeaking();
        if (latest.current && !submitting.current) await saveRun(pauseRun(latest.current));
      },
    });
    return () => {
      off();
      focus();
    };
  }, [running, runId]);

  const update = useCallback((fn: (r: ExamRun) => ExamRun) => setView((v) => (v.kind === 'run' ? { kind: 'run', run: fn(v.run) } : v)), []);

  // The clock runs only while the test is on the screen: not under a dialog, not in a locked phone.
  useEffect(() => {
    if (!running) return;
    let covered = false;
    const sync = () => {
      if (submitting.current) return;
      const away = covered || document.hidden;
      update((r) => (away ? pauseRun(r) : resumeRun(r)));
      // The phone may close the app in the background without another word.
      if (document.hidden && latest.current) void saveRun(pauseRun(latest.current));
    };
    const off = onDialogChange((open) => {
      covered = open;
      sync();
    });
    document.addEventListener('visibilitychange', sync);
    return () => {
      off();
      document.removeEventListener('visibilitychange', sync);
    };
  }, [running, update]);

  const submit = useCallback(async (r: ExamRun, late = false) => {
    if (submitting.current) return;
    submitting.current = true;
    stopSpeaking();
    try {
      const { score, sessionId } = await submitRun(r);
      if (late) toast('Čas vypršel, test se sám odevzdal.', { variant: 'accent', duration: 5000 });
      playComplete(score.ratio);
      setView({ kind: 'done', attempt: sessionId });
    } catch (e) {
      console.error(e);
      submitting.current = false;
      toast('Test se nepovedlo uložit. Zkus to prosím znovu.', { variant: 'danger' });
    }
  }, []);

  const remaining = useRemaining(run);
  useEffect(() => {
    if (run && remaining === 0) void submit(run, true);
  }, [remaining, run, submit]);
  const before = useRef(remaining);
  useEffect(() => {
    if (remaining !== null && remaining <= 600 && before.current !== null && before.current > 600) toast('Zbývá 10 minut.', { variant: 'accent' });
    before.current = remaining;
  }, [remaining]);

  switch (view.kind) {
    case 'loading':
      return null;
    case 'done':
      return <Navigate to={view.attempt === undefined ? '/exam' : `/exam/history/${view.attempt}`} replace />;
    case 'cover':
      return (
        <Cover
          mode={view.mode}
          setId={view.setId}
          onStart={async () => {
            if (await makeRoom()) await begin(createRun({ mode: view.mode, setId: view.setId }));
          }}
        />
      );
    case 'missing':
      return (
        <div className="page">
          <PageHead title="Žádný rozdělaný test" back="/exam" />
          <Empty heading title="Tady teď nic nečeká" action={<Link to="/exam" className="btn btn--go">Vybrat test</Link>}>
            Rozdělaný test tu najdeš, když ho v půlce přerušíš.
          </Empty>
        </div>
      );
    case 'run':
      return <Running run={view.run} update={update} remaining={remaining} onSubmit={(r) => void submit(r)} onLeave={() => navigate('/exam')} />;
  }
}

function Running({ run, update, remaining, onSubmit, onLeave }: {
  run: ExamRun;
  update: (fn: (r: ExamRun) => ExamRun) => void;
  remaining: number | null;
  onSubmit: (r: ExamRun) => void;
  onLeave: () => void;
}) {
  const parts = runParts(run);
  const source = runSource(run);
  const at = parts.includes(run.current) ? run.current : parts[0];
  const idx = parts.indexOf(at);
  const training = run.mode === 'part';
  const { done, total } = filled(run);
  const [sheet, setSheet] = useState(false);
  const [target, setTarget] = useState<{ task: number }>();

  const turn = (p: PartNo) => {
    stopSpeaking();
    setTarget(undefined);
    update((r) => ({ ...r, current: p }));
    window.scrollTo({ top: 0 });
  };
  const goTo = (task: number) => {
    setSheet(false);
    const p = partOfTask(task);
    if (p !== at) {
      stopSpeaking();
      update((r) => ({ ...r, current: p }));
      window.scrollTo({ top: 0 });
      // The name of a part leads to its beginning, a task in it to the task.
      setTarget(task === partInfo(p).firstTask ? undefined : { task });
    } else setTarget({ task });
  };

  async function hand() {
    setSheet(false);
    const empty = total - done;
    const ok = await safeConfirm({
      title: training ? 'Zkontrolovat odpovědi?' : 'Odevzdat test?',
      message: empty > 0 ? `Bez odpovědi: ${empty} z ${total}. Za špatnou odpověď se body neodečítají, takže se vyplatí tipnout.` : 'Vyplněné je všechno.',
      confirmLabel: training ? 'Zkontrolovat' : 'Odevzdat',
      cancelLabel: 'Ještě ne',
    });
    if (ok) onSubmit(run);
  }

  const last = idx === parts.length - 1;
  const arch = <AnswerSheet parts={parts} source={source} answers={run.answers} at={at} onPick={goTo} />;
  const handIn = <button type="button" className="btn btn--go" onClick={() => void hand()}>{training ? 'Zkontrolovat' : 'Odevzdat'}</button>;
  return (
    <div className={`page page--wide exam${training ? ' exam--part' : ''}`}>
      <div className="xbar exam__bar">
        <button type="button" className="xbar__exit" onClick={onLeave} aria-label="Přerušit test"><Icon name="close" /></button>
        <p className="exam__title">
          <b>{training ? `${at}. část` : setTitle(run)}</b> <span>{training ? setTitle(run) : MODE_LABELS[run.mode]}</span>
        </p>
        {remaining !== null && (
          <span className={`exam__clock${remaining < 300 ? ' is-last' : remaining < 600 ? ' is-low' : ''}`} role="timer" aria-label={`Zbývá ${Math.ceil(remaining / 60)} minut`}>{clock(remaining)}</span>
        )}
        <span className="exam__hand">{handIn}</span>
      </div>
      <div className="exam__cols">
        <div className="exam__booklet">
          <PartHead part={at} set={source(at)} />
          <PartView
            key={at}
            part={at}
            set={source(at)}
            answers={run.answers}
            onChange={(answers) => update((r) => ({ ...r, answers }))}
            practice={run.practice}
            plays={run.plays}
            onPlay={(k) => update((r) => ({ ...r, plays: { ...r.plays, [k]: (r.plays[k] ?? 0) + 1 } }))}
            target={target}
          />
          <nav className="exam__turn" aria-label="Části testu">
            {!training && (
              <button type="button" className="btn" disabled={idx === 0} onClick={() => turn(parts[idx - 1])} aria-label={idx > 0 ? `Zpět na ${parts[idx - 1]}. část` : 'Předchozí část'}>
                <Icon name="back" /><span>{idx > 0 ? `${parts[idx - 1]}. část` : 'Zpět'}</span>
              </button>
            )}
            {!training && (
              <button type="button" className="btn exam__open" onClick={() => setSheet(true)}>
                <Icon name="exam" />Arch {done}/{total}
              </button>
            )}
            {last ? handIn : (
              <button type="button" className={`btn${answeredCount(at, run.answers) === partInfo(at).items ? ' btn--go' : ''}`} onClick={() => turn(parts[idx + 1])}>
                <span>{parts[idx + 1]}. část</span><Icon name="next" />
              </button>
            )}
          </nav>
        </div>
        {!training && (
          <aside className="sheet exam__arch" aria-label="Záznamový arch">
            <p className="exam__archhead"><b>Záznamový arch</b> <span>{done} z {total}</span></p>
            {arch}
          </aside>
        )}
      </div>
      {!training && (
        <Drawer open={sheet} onClose={() => setSheet(false)} title={`Záznamový arch, ${done} z ${total}`}>
          {arch}
          <div className="drawer__foot"><button type="button" className="btn btn--go btn--big w-full" onClick={() => void hand()}>Odevzdat test</button></div>
        </Drawer>
      )}
    </div>
  );
}
