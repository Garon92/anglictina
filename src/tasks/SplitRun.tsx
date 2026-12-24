import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useKeyboard } from '../hooks/useKeyboard';
import { confirmLeave, enterFocusMode } from '../lib/activeSession';
import { saveBest } from './best';
import { Result, RunBar } from './TaskRun';
import { TaskView } from './TaskView';
import type { Task } from './types';
import { useSession, type Answered, type SessionOptions } from './useSession';

export interface SplitRunProps {
  /** Source of all the questions: a text to read, a recording. */
  children: ReactNode;
  tasks: readonly Task[];
  /** Id of the text or recording, for the best result. */
  id: string;
  bestKey: string;
  module: string;
  title: string;
  session?: SessionOptions;
  /** On phones the source is first shown alone; the button leads to the questions. */
  readFirst?: boolean;
  /** Shown with the result (transcript). */
  after?: ReactNode;
  onExit: () => void;
  onAgain?: () => void;
  againLabel?: string;
  /** Button after the last question. */
  lastLabel?: string;
  onDone?: (answers: Answered[]) => void;
}

/** Questions about one text or recording: the source stays in sight, questions change next to it. */
export function SplitRun({ children, tasks, id, bestKey, module, title, session: options, readFirst = false, after, onExit, onAgain, againLabel, lastLabel = 'Výsledek', onDone }: SplitRunProps) {
  const [at, setAt] = useState(0);
  const [done, setDone] = useState(false);
  const [asking, setAsking] = useState(!readFirst);
  const session = useSession(module, options);
  const busy = useRef(false);

  useEffect(() => (done ? undefined : enterFocusMode()), [done]);

  async function next() {
    if (busy.current) return;
    if (at + 1 < tasks.length) return setAt(at + 1);
    busy.current = true;
    await session.finish();
    await saveBest(bestKey, id, { correct: session.answers.filter((a) => a.outcome.correct).length, total: tasks.length });
    if (onDone) return onDone(session.answers);
    setDone(true);
    window.scrollTo({ top: 0 });
  }

  async function exit() {
    if (await confirmLeave()) onExit();
  }
  useKeyboard({ Escape: () => (done ? onExit() : void exit()) }, true, ['Escape']);

  if (done) {
    return (
      <>
        <Result answers={session.answers} title={title} onExit={onExit} onAgain={onAgain} againLabel={againLabel} />
        {after}
      </>
    );
  }
  const task = tasks[at];
  return (
    <div className="page page--wide">
      <RunBar title={title} total={tasks.length} at={at} answers={session.answers} onExit={() => void exit()} />
      <div className={`split${asking ? ' split--asking' : ''}`}>
        <div className="split__source">{children}</div>
        <div className="split__task sheet sheet--bleed">
          <TaskView
            key={at}
            task={task}
            no={at + 1}
            onAnswer={(o) => session.answer(task, o)}
            onClaim={session.claim}
            onNext={() => void next()}
            nextLabel={at + 1 === tasks.length ? lastLabel : undefined}
          />
        </div>
        {readFirst && (
          <div className="split__go">
            <button type="button" className="btn btn--go btn--big w-full" onClick={() => { setAsking(true); window.scrollTo({ top: 0 }); }}>
              Přejít k otázkám
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
