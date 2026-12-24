import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useKeyboard } from '../hooks/useKeyboard';
import { useSoundsAhead } from '../hooks/useSpeaker';
import { confirmLeave, enterFocusMode } from '../lib/activeSession';
import { moduleTitle } from '../modules';
import { Icon } from '../ui/icons';
import { Box } from '../ui/marks';
import { Back, Label, Meter } from '../ui/ui';
import { Correction } from './Correction';
import { spoken } from './spoken';
import { TaskView } from './TaskView';
import type { Entry, Task } from './types';
import { useSession, type Answered, type SessionOptions } from './useSession';

type Maker = Pick<Entry, 'make'>;

interface TaskRunProps {
  /** Exercises of the round; turned into tasks (options shuffled) when the round starts. */
  entries: readonly Maker[];
  /** Module under which the session is counted. */
  module: string;
  title: string;
  session?: SessionOptions;
  /** Show where each exercise comes from (quizzes across modules). */
  mixed?: boolean;
  /** Back to where the round was started from. */
  onExit: () => void;
  /** Start another round. */
  onAgain?: () => void;
  againLabel?: string;
  /** Extra line in the result when it did not go well. */
  advice?: ReactNode;
  /** Take over after the last task instead of showing the result (daily lesson). */
  onDone?: (answers: Answered[]) => void;
  /** Button after the last exercise. */
  lastLabel?: string;
  /** Keep the order of the exercises (otherwise the round opens with easy ones). */
  inOrder?: boolean;
  /** End the round early. */
  until?: (answers: readonly Answered[]) => boolean;
}

interface Item extends Maker {
  task: Task;
}

const build = (entries: readonly Maker[]): Item[] => entries.map((e) => ({ make: e.make, task: e.make() }));

/** Typing whole sentences is the hardest; a round should not open with it. */
const isLight = (t: Task) => t.kind === 'choice' || t.kind === 'card' || (t.kind === 'gaps' && !!t.bank);

function easyStart(items: Item[]): Item[] {
  const light = items.filter((x) => isLight(x.task)).slice(0, 2);
  return [...light, ...items.filter((x) => !light.includes(x))];
}

/** A round of exercises from the first task to the result. */
export function TaskRun({ entries, module, title, session: options, mixed = false, onExit, onAgain, againLabel, advice, onDone, lastLabel = 'Výsledek', inOrder = false, until }: TaskRunProps) {
  const [items, setItems] = useState<Item[]>(() => (inOrder ? build(entries) : easyStart(build(entries))));
  const [at, setAt] = useState(0);
  const [done, setDone] = useState(false);
  const session = useSession(module, options);
  const { start, finish } = session;
  const busy = useRef(false);

  const begin = useCallback(
    (list: readonly Maker[]) => {
      busy.current = false;
      setItems(build(list));
      setAt(0);
      setDone(false);
      start();
      window.scrollTo({ top: 0 });
    },
    [start],
  );

  useEffect(() => (done ? undefined : enterFocusMode()), [done]);
  const texts = useMemo(() => items.map(({ task }) => task.audio ?? spoken(task)), [items]);
  useSoundsAhead(texts);

  async function next() {
    if (busy.current) return;
    if (at + 1 < items.length && !until?.(session.answers)) {
      setAt(at + 1);
      window.scrollTo({ top: 0 });
      return;
    }
    busy.current = true;
    await finish();
    if (onDone) onDone(session.answers);
    else {
      setDone(true);
      window.scrollTo({ top: 0 });
    }
  }

  async function exit() {
    if (await confirmLeave()) onExit();
  }

  useKeyboard({ Escape: () => (done ? onExit() : void exit()) }, true, ['Escape']);

  if (done) {
    const wrong = items.filter((_, i) => session.answers[i] && !session.answers[i].outcome.correct);
    return (
      <Result
        answers={session.answers}
        title={title}
        mixed={mixed}
        advice={advice}
        onExit={onExit}
        onAgain={onAgain}
        againLabel={againLabel}
        onRepeat={wrong.length ? () => begin(wrong) : undefined}
      />
    );
  }

  const item = items[at];
  if (!item) return null;
  return (
    <div className="page">
      <RunBar title={title} total={items.length} at={at} answers={session.answers} onExit={() => void exit()} />
      <div className="sheet sheet--bleed">
        <TaskView
          key={`${at}:${item.task.module}:${item.task.id}`}
          task={item.task}
          no={at + 1}
          tag={mixed ? moduleTitle(item.task.module) : undefined}
          onAnswer={(o) => session.answer(item.task, o)}
          onClaim={session.claim}
          onNext={() => void next()}
          nextLabel={at + 1 === items.length ? lastLabel : undefined}
        />
      </div>
    </div>
  );
}

const MAX_BOXES = 24;

/** Exit, one small box per task, "4 / 15". */
export function RunBar({ title, total, at, answers, onExit, exitLabel = 'Ukončit' }: {
  title: string;
  total: number;
  at: number;
  answers: readonly Answered[];
  onExit: () => void;
  exitLabel?: string;
}) {
  return (
    <div className="xbar">
      <button type="button" className="xbar__exit" onClick={onExit} aria-label={exitLabel} title={`${exitLabel} (Esc)`}>
        <Icon name="close" />
      </button>
      <span className="xbar__title">{title}</span>
      <div className="xbar__track" aria-hidden="true">
        {total <= MAX_BOXES ? (
          Array.from({ length: total }, (_, i) => {
            const a = answers[i];
            return <Box key={i} small seed={i} state={a ? (a.outcome.correct ? 'right' : 'wrong') : i === at ? 'now' : 'ghost'} draw={i === at} />;
          })
        ) : (
          <div className="w-full">
            <Meter value={answers.length} max={total} />
          </div>
        )}
      </div>
      <span className="xbar__count" aria-live="polite">
        <span className="sr-only">Úloha </span>
        {Math.min(at + 1, total)} / {total}
      </span>
    </div>
  );
}

function comment(share: number): string {
  if (share === 1) return 'Bez chyby.';
  if (share >= 0.85) return 'Výborně, tohle ti jde.';
  if (share >= 0.65) return 'Dobrá práce.';
  if (share >= 0.44) return 'Dobrý základ. Napodruhé to půjde líp.';
  return 'Tohle je těžší téma. Projdi si opravy a zkus to znovu.';
}

export function Result({ answers, title, headline, remark, mixed = false, advice, onExit, onAgain, againLabel = 'Další kolo', onRepeat, exitLabel = 'Hotovo' }: {
  answers: readonly Answered[];
  title: string;
  /** Games: the score in their own words instead of "12 z 15". */
  headline?: ReactNode;
  remark?: ReactNode;
  mixed?: boolean;
  advice?: ReactNode;
  onExit: () => void;
  onAgain?: () => void;
  againLabel?: string;
  onRepeat?: () => void;
  exitLabel?: string;
}) {
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => head.current?.focus({ preventScroll: true }), []);
  const total = answers.length;
  const correct = answers.filter((a) => a.outcome.correct).length;
  const share = total ? correct / total : 0;
  return (
    <div className="page">
      <Back onClick={onExit} label={title} />
      <section className="sheet sheet--pad">
        <h1 ref={head} tabIndex={-1} className="score outline-none">
          {headline ?? (
            <>
              <b>{correct}</b> z {total}
              <span className="ml-auto text-sm font-normal text-muted">{Math.round(share * 100)} %</span>
            </>
          )}
        </h1>
        <p className="mt-1">{remark ?? comment(share)}</p>
        {share < 0.65 && advice && <div className="note mt-1">{advice}</div>}
        {total <= 40 && (
          <div className="marks">
            {answers.map((a, i) => (
              <span key={i} className="marks__one">
                <Box seed={i} state={a.outcome.correct ? 'right' : 'wrong'} label={`Úloha ${i + 1}: ${a.outcome.correct ? 'správně' : 'chyba'}`} />
                {i + 1}
              </span>
            ))}
          </div>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          {onRepeat && (
            <button type="button" className={`btn ${share < 0.85 || !onAgain ? 'btn--go' : ''}`} onClick={onRepeat}>
              <Icon name="repeat" />
              Zopakovat chyby
            </button>
          )}
          {onAgain && (
            <button type="button" className={`btn ${onRepeat && share < 0.85 ? '' : 'btn--go'}`} onClick={onAgain}>{againLabel}</button>
          )}
          <button type="button" className="btn btn--plain" onClick={onExit}>{exitLabel}</button>
        </div>
      </section>
      <Fixes answers={answers} mixed={mixed} numbered />
    </div>
  );
}

/** What went wrong and how it should be. */
export function Fixes({ answers, mixed = false, numbered = false }: { answers: readonly Answered[]; mixed?: boolean; numbered?: boolean }) {
  const wrong = answers.map((a, i) => ({ ...a, no: i + 1 })).filter((a) => !a.outcome.correct);
  if (wrong.length === 0) return null;
  return (
    <>
      <Label side={<span className="note font-normal">vrátí se ti v další lekci</span>}>Opravy</Label>
      <div className="sheet px-4">
        <ul className="fixes">
          {wrong.map(({ task, outcome, no }) => (
            <li key={no} className="flex gap-2.5">
              {numbered && <span className="task__no w-5 shrink-0 text-right">{no}</span>}
              <div className="fixes__one">
                {mixed && <span className="fixes__from">{moduleTitle(task.module)}</span>}
                <Correction task={task} user={outcome.user} />
                {task.explanation && <p className="note mt-0.5">{task.explanation}</p>}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
