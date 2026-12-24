import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { displayAnswer, primaryAnswer } from '../lib/answer';
import { useKeyboard } from '../hooks/useKeyboard';
import { useSpeaker } from '../hooks/useSpeaker';
import { cz } from '../lib/cz';
import { playFlip, playNope } from '../sounds';
import { Icon } from '../ui/icons';
import { Box } from '../ui/marks';
import { En, Kbd, Speak } from '../ui/ui';
import { SHOWN, checkFix, checkGaps, checkOrder, checkText, gapsText, rightAnswer } from './check';
import { Player } from './Player';
import { Readable } from './Readable';
import { Blank, Filled, Sentence } from './Sentence';
import { countGaps, partsFor } from './text';
import type { CardTask, ChoiceTask, FixTask, GapsTask, OrderTask, Outcome, Task, TextTask } from './types';

interface TaskViewProps<T extends Task = Task> {
  task: T;
  /** Number shown in front of the instruction. */
  no?: number;
  /** Where the task comes from, when a round mixes modules. */
  tag?: string;
  onAnswer: (outcome: Outcome) => void;
  onClaim?: () => void;
  onNext: () => void;
  nextLabel?: string;
}

/** One exercise: question, answer, correction, "Další". Mount a new one (key) for every task. */
export function TaskView(props: TaskViewProps) {
  switch (props.task.kind) {
    case 'choice':
      return <Choice {...props} task={props.task} />;
    case 'text':
      return <Typed {...props} task={props.task} />;
    case 'gaps':
      return <Gaps {...props} task={props.task} />;
    case 'order':
      return <Order {...props} task={props.task} />;
    case 'fix':
      return <Fix {...props} task={props.task} />;
    case 'card':
      return <Card {...props} task={props.task} />;
  }
}

/* ─── Shared frame ────────────────────────────────────────────────── */

function Head({ task, no, tag, ask }: { task: Task; no?: number; tag?: string; ask?: string }) {
  return (
    <>
      <div className="task__ask">
        {no !== undefined && <span className="task__no">{no}</span>}
        <p>
          {cz(ask ?? task.ask)}
          {task.given && (
            <>
              {' '}
              <span className="given" lang="en">{task.given}</span>
            </>
          )}
        </p>
        {tag && <span className="task__tag">{tag}</span>}
      </div>
      {task.passage && (
        <div className="passage" tabIndex={0} role="region" aria-label="Text">
          <p className="font-bold" lang="en">{task.passage.title}</p>
          <Readable text={task.passage.text} />
        </div>
      )}
      {task.audio && <Player script={task.audio} auto />}
      {task.source && <p className="task__source" lang={task.sourceLang ?? guessSource(task)}>{task.source}</p>}
    </>
  );
}

/** The line above the prompt is English for sentences, Czech for the meaning of a headword. */
function guessSource(task: Task): 'en' | 'cs' {
  return task.headword || /[ěščřžýáíéůúťďň]/i.test(task.source ?? '') || task.category === 'collocation' ? 'cs' : 'en';
}

const promptClass = (task: Task) => `task__prompt${task.headword ? ' task__prompt--word' : ''}`;

/** Read the right sentence (or the headword) aloud once the task is answered. */
function useModelVoice(task: Task, answered: boolean) {
  const { say, on } = useSpeaker();
  useEffect(() => {
    if (!answered || !on || task.audio) return;
    const text = spoken(task);
    if (!text) return;
    const t = window.setTimeout(() => say(text), 350);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answered]);
}

function spoken(task: Task): string | undefined {
  if (task.kind === 'card') return task.say;
  if (task.kind === 'choice' && task.headword) return task.lang === 'en' ? task.prompt : task.options[task.right];
  if (task.kind === 'text' && task.headword) return `${task.lang === 'en' ? `${task.prompt}, ` : ''}${primaryAnswer(task.answer)}`;
  return task.model;
}

function Verdict({ task, outcome, showRight = true, remark, children }: {
  task: Task;
  outcome: Outcome;
  /** Name the right answer (not needed when it is already written in the sentence). */
  showRight?: boolean;
  remark?: string;
  children?: ReactNode;
}) {
  const { say } = useSpeaker();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => void ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), []);
  const right = rightAnswer(task);
  const rightLang = task.kind === 'choice' ? task.optionsLang : 'en';
  return (
    <div ref={ref} className={`verdict${outcome.correct ? '' : ' verdict--bad'}`} role="status">
      <p className="verdict__title">
        {outcome.correct ? (
          <span className="ok">Správně</span>
        ) : showRight ? (
          <>
            Správně je <strong className="ok" lang={rightLang}>{right}</strong>
          </>
        ) : (
          <span className="bad">Tohle si zapamatuj</span>
        )}
      </p>
      {remark && <p className="verdict__why">{cz(remark)}</p>}
      {task.explanation && <p className="verdict__why">{cz(task.explanation)}</p>}
      {task.model && (
        <div className="verdict__model">
          <Speak onClick={() => say(task.model!)} label="Přehrát větu" />
          <span>
            <En>{task.model}</En>
            {task.modelCs && <span className="note block">{cz(task.modelCs)}</span>}
          </span>
        </div>
      )}
      {children}
    </div>
  );
}

function Next({ onClick, label = 'Další' }: { onClick: () => void; label?: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  const shown = useRef(0);
  useEffect(() => {
    shown.current = performance.now();
    const t = window.setTimeout(() => ref.current?.focus({ preventScroll: true }), 30);
    return () => window.clearTimeout(t);
  }, []);
  // A quick double Enter or tap would skip the correction.
  const go = () => {
    if (performance.now() - shown.current > 350) onClick();
  };
  useKeyboard({ Enter: go, ' ': go });
  return (
    <button ref={ref} type="button" className="btn btn--go btn--big" onClick={go}>
      {label}
      <Icon name="next" />
    </button>
  );
}

function CheckButton({ disabled, onClick }: { disabled: boolean; onClick: () => void }) {
  return (
    <button type="button" className="btn btn--go btn--big" disabled={disabled} onClick={onClick}>
      Zkontrolovat
    </button>
  );
}

function Hint({ text }: { text?: string }) {
  const [open, setOpen] = useState(false);
  if (!text) return null;
  return open ? (
    <p className="note">{text}</p>
  ) : (
    <button type="button" className="btn btn--plain" onClick={() => setOpen(true)}>Nápověda</button>
  );
}

/** Better than a guess: show the answer and count the task as a mistake. */
function DontKnow({ onClick }: { onClick: () => void }) {
  return <button type="button" className="btn btn--plain" onClick={onClick}>Nevím</button>;
}

/* ─── Choice A–D ──────────────────────────────────────────────────── */

const SKIPPED = -1;

function Choice({ task, no, tag, onAnswer, onNext, nextLabel }: TaskViewProps<ChoiceTask>) {
  const [picked, setPicked] = useState<number | null>(null);
  const done = picked !== null;
  const outcome = done ? { correct: picked === task.right, user: task.options[picked] ?? '' } : null;
  useModelVoice(task, done);

  function pick(i: number) {
    if (done) return;
    setPicked(i);
    onAnswer({ correct: i === task.right, user: task.options[i] ?? '' });
  }

  const keys: Record<string, () => void> = {};
  task.options.forEach((_, i) => {
    keys[String(i + 1)] = () => pick(i);
    keys[String.fromCharCode(97 + i)] = () => pick(i);
  });
  useKeyboard(keys, !done);

  const gaps = countGaps(task.prompt);
  const mine = done ? (partsFor(task.options[picked] ?? '', gaps) ?? []) : null;
  const right = partsFor(task.options[task.right], gaps);
  const short = task.options.length === 4 && task.options.every((o) => o.length <= 5);

  return (
    <div className="task">
      <Head task={task} no={no} tag={tag} />
      <p className={promptClass(task)} lang={task.lang}>
        {gaps ? (
          <Sentence text={task.prompt} gap={(i) => (mine && right ? <Filled user={mine[i] ?? ''} right={right[i]} /> : <Blank now />)} />
        ) : (
          task.prompt
        )}
      </p>
      <div className={`answers${short ? ' answers--two' : ''}`} role="group" aria-label="Možnosti">
        {task.options.map((o, i) => {
          const isRight = i === task.right;
          const state = !done ? '' : isRight ? ' is-right' : i === picked ? ' is-wrong' : ' is-dim';
          return (
            <button key={`${i}${o}`} type="button" className={`answer${state}`} disabled={done} onClick={() => pick(i)}>
              <Box state={i !== picked ? 'empty' : isRight ? 'right' : 'wrong'} missed={done && isRight} draw={i === picked} seed={i + task.prompt.length} />
              <span className="answer__key" aria-hidden="true">{String.fromCharCode(65 + i)}</span>
              <span className="answer__text" lang={task.optionsLang}>{done && i === picked && !isRight ? <s>{o}</s> : o}</span>
              {!done && <Kbd>{i + 1}</Kbd>}
              {done && isRight && <span className="sr-only">správná odpověď</span>}
            </button>
          );
        })}
      </div>
      {outcome && <Verdict task={task} outcome={outcome} showRight={!gaps || !right} />}
      {(done || task.skip) && (
        <div className="task__do">{done ? <Next onClick={onNext} label={nextLabel} /> : <DontKnow onClick={() => pick(SKIPPED)} />}</div>
      )}
    </div>
  );
}

/* ─── Typed answers ───────────────────────────────────────────────── */

const TYPING = { autoCapitalize: 'off', autoCorrect: 'off', autoComplete: 'off', spellCheck: false, lang: 'en' } as const;

/** Focus synchronously, so phones open the keyboard right after "Další" was tapped. */
function useTyping<T extends HTMLElement>(active = true) {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    if (active) ref.current?.focus({ preventScroll: true });
  }, [active]);
  return ref;
}

function Typed({ task, no, tag, onAnswer, onClaim, onNext, nextLabel }: TaskViewProps<TextTask>) {
  const [text, setText] = useState('');
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [claimed, setClaimed] = useState(false);
  const input = useTyping<HTMLInputElement>(task.form !== 'sentence');
  const area = useTyping<HTMLTextAreaElement>(task.form === 'sentence');
  useModelVoice(task, !!outcome);

  function close(o: Outcome) {
    if (outcome) return;
    setOutcome(o);
    onAnswer(o);
  }
  function check() {
    if (text.trim()) close({ correct: checkText(task, text), user: text.trim() });
  }

  const onEnter = (e: React.KeyboardEvent) => {
    if (e.key !== 'Enter' || e.shiftKey || e.repeat) return;
    e.preventDefault();
    check();
  };

  const inGap = task.form === 'gap';
  const right = primaryAnswer(task.answer);
  const remark = outcome ? task.remark?.(outcome.user, outcome.correct) : undefined;
  const shown = outcome && claimed ? { ...outcome, correct: true } : outcome;

  return (
    <div className="task">
      <Head task={task} no={no} tag={tag} />
      <p className={promptClass(task)} lang={task.lang}>
        {inGap ? (
          <Sentence
            text={task.prompt}
            gap={() =>
              outcome ? (
                <Filled user={outcome.user} right={outcome.correct ? outcome.user : displayAnswer(task.answer, SHOWN)} />
              ) : (
                <input ref={input} className="gap" value={text} size={12} aria-label="Doplň do mezery" enterKeyHint="done" {...TYPING} onChange={(e) => setText(e.target.value)} onKeyDown={onEnter} />
              )
            }
          />
        ) : (
          task.prompt
        )}
      </p>
      {!inGap && !outcome &&
        (task.form === 'word' ? (
          <input ref={input} className="lines lines--one" value={text} aria-label="Tvoje odpověď" placeholder="Napiš odpověď" enterKeyHint="done" {...TYPING} onChange={(e) => setText(e.target.value)} onKeyDown={onEnter} />
        ) : (
          <textarea ref={area} className="lines" value={text} rows={2} aria-label="Tvoje věta" placeholder="Napiš větu" enterKeyHint="done" {...TYPING} onChange={(e) => setText(e.target.value)} onKeyDown={onEnter} />
        ))}
      {!inGap && outcome?.user && (
        <p className={`lines${task.form === 'word' ? ' lines--one' : ''}`} lang="en">{shown?.correct ? outcome.user : <s>{outcome.user}</s>}</p>
      )}
      {outcome && shown && (
        <Verdict task={task} outcome={shown} showRight={!inGap || !right} remark={claimed ? (task.claimLabel ? 'Uznáno.' : 'Uznáno. Vzorová věta je jen jedna z možností.') : remark}>
          {task.claim && !shown.correct && outcome.user && onClaim && (
            <button
              type="button"
              className="linkbtn mt-2"
              onClick={() => {
                setClaimed(true);
                onClaim();
              }}
            >
              {task.claimLabel ?? 'Moje věta je taky správně'}
            </button>
          )}
        </Verdict>
      )}
      <div className="task__do">
        {outcome ? (
          <Next onClick={onNext} label={nextLabel} />
        ) : (
          <>
            <Hint text={task.hint} />
            {!text.trim() && <DontKnow onClick={() => close({ correct: false, user: '' })} />}
            <CheckButton disabled={!text.trim()} onClick={check} />
          </>
        )}
      </div>
    </div>
  );
}

/* ─── Several gaps ────────────────────────────────────────────────── */

function Gaps({ task, no, tag, onAnswer, onNext, nextLabel }: TaskViewProps<GapsTask>) {
  const count = countGaps(task.prompt);
  const [parts, setParts] = useState<string[]>(() => Array.from({ length: count }, () => ''));
  const [at, setAt] = useState(0);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  useModelVoice(task, !!outcome);
  const full = parts.every((p) => p.trim());

  useLayoutEffect(() => {
    if (!task.bank) inputs.current[0]?.focus({ preventScroll: true });
  }, [task.bank]);

  function close(o: Outcome) {
    if (outcome) return;
    setOutcome(o);
    onAnswer(o);
  }
  function check() {
    if (full) close({ correct: checkGaps(task, parts), user: gapsText(parts) });
  }

  function put(i: number, value: string) {
    setParts((p) => p.map((x, k) => (k === i ? value : x)));
  }

  function choose(value: string) {
    if (outcome) return;
    const next = parts.map((x, k) => (k === at ? value : x));
    setParts(next);
    const free = Array.from({ length: count }, (_, k) => (at + 1 + k) % count).find((k) => !next[k]);
    if (free !== undefined) setAt(free);
  }

  const keys: Record<string, () => void> = {};
  if (task.bank && !outcome) {
    task.bank.forEach((b, i) => {
      keys[String(i + 1)] = () => choose(b);
    });
    keys.ArrowLeft = () => setAt((k) => Math.max(0, k - 1));
    keys.ArrowRight = () => setAt((k) => Math.min(count - 1, k + 1));
    keys.Enter = check;
  }
  useKeyboard(keys, !!task.bank && !outcome);

  /** Compare with the variant closest to what was written. */
  const variant = [...task.variants].sort((a, b) => hits(b, parts) - hits(a, parts))[0];

  return (
    <div className="task">
      <Head task={task} no={no} tag={tag} />
      <p className={promptClass(task)} lang={task.lang}>
        <Sentence
          text={task.prompt}
          gap={(i) =>
            outcome ? (
              <Filled user={parts[i]} right={outcome.correct ? parts[i] : variant[i]} />
            ) : task.bank ? (
              <button type="button" className={`gap${i === at ? ' gap--now' : ''}`} onClick={() => setAt(i)} aria-label={`Mezera ${i + 1}: ${parts[i] || 'prázdná'}`}>
                {parts[i] || '\u00a0'}
              </button>
            ) : (
              <input
                ref={(el) => {
                  inputs.current[i] = el;
                }}
                className="gap"
                size={9}
                value={parts[i]}
                aria-label={`Mezera ${i + 1}`}
                enterKeyHint={i < count - 1 ? 'next' : 'done'}
                {...TYPING}
                onChange={(e) => put(i, e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter' || e.repeat) return;
                  e.preventDefault();
                  if (i < count - 1) inputs.current[i + 1]?.focus();
                  else check();
                }}
              />
            )
          }
        />
      </p>
      {task.bank && !outcome && (
        <div className="bank" role="group" aria-label={`Doplň do mezery ${at + 1}`}>
          {task.bank.map((b, i) => (
            <button key={b} type="button" className={`word${parts[at] === b ? ' word--on' : ''}`} lang="en" onClick={() => choose(b)}>
              {b} <Kbd>{i + 1}</Kbd>
            </button>
          ))}
        </div>
      )}
      {outcome && <Verdict task={task} outcome={outcome} showRight={false} />}
      <div className="task__do">
        {outcome ? (
          <Next onClick={onNext} label={nextLabel} />
        ) : (
          <>
            <Hint text={task.hint} />
            {!parts.some((p) => p.trim()) && <DontKnow onClick={() => close({ correct: false, user: '' })} />}
            <CheckButton disabled={!full} onClick={check} />
          </>
        )}
      </div>
    </div>
  );
}

const hits = (variant: string[], parts: string[]) => variant.filter((v, i) => v.toLowerCase() === parts[i]?.trim().toLowerCase()).length;

/* ─── Word order ──────────────────────────────────────────────────── */

function Order({ task, no, tag, onAnswer, onNext, nextLabel }: TaskViewProps<OrderTask>) {
  const [placed, setPlaced] = useState<number[]>([]);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  useModelVoice(task, !!outcome);
  const full = placed.length === task.words.length;
  const written = capital(placed.map((i) => task.words[i]).join(' ')) + (full ? task.end : '');

  function close(o: Outcome) {
    if (outcome) return;
    setOutcome(o);
    onAnswer(o);
  }
  const check = () => full && close({ correct: checkOrder(task, placed.map((i) => task.words[i])), user: written });

  const free = task.words.map((_, i) => i).filter((i) => !placed.includes(i));
  const keys: Record<string, () => void> = {
    Enter: check,
    Backspace: () => setPlaced((p) => p.slice(0, -1)),
  };
  free.slice(0, 9).forEach((w, n) => {
    keys[String(n + 1)] = () => setPlaced((p) => [...p, w]);
  });
  useKeyboard(keys, !outcome);

  return (
    <div className="task">
      <Head task={task} no={no} tag={tag} />
      <p className={promptClass(task)} lang={task.lang}>{task.prompt}</p>
      {outcome ? (
        outcome.user && <p className="lines" lang="en">{outcome.correct ? outcome.user : <s>{outcome.user}</s>}</p>
      ) : (
        <>
          <div className="orderline" aria-label="Tvoje věta" role="group">
            {placed.map((i, n) => (
              <button key={i} type="button" className="word" lang="en" onClick={() => setPlaced((p) => p.filter((x) => x !== i))} aria-label={`${task.words[i]}, vrátit`}>
                {n === 0 ? capital(task.words[i]) : task.words[i]}
                {full && n === placed.length - 1 ? task.end : ''}
              </button>
            ))}
          </div>
          <div className="bank" role="group" aria-label="Slova">
            {task.words.map((w, i) => (
              <button key={i} type="button" className={`word${placed.includes(i) ? ' word--used' : ''}`} lang="en" disabled={placed.includes(i)} onClick={() => setPlaced((p) => [...p, i])}>
                {w}
              </button>
            ))}
          </div>
        </>
      )}
      {outcome && <Verdict task={task} outcome={outcome} />}
      <div className="task__do">
        {outcome ? (
          <Next onClick={onNext} label={nextLabel} />
        ) : (
          <>
            {placed.length === 0 && <DontKnow onClick={() => close({ correct: false, user: '' })} />}
            <CheckButton disabled={!full} onClick={check} />
          </>
        )}
      </div>
    </div>
  );
}

const capital = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/* ─── Find and correct the mistake ────────────────────────────────── */

const MISSES = 2;

function Fix({ task, no, tag, onAnswer, onNext, nextLabel }: TaskViewProps<FixTask>) {
  const [found, setFound] = useState(false);
  const [misses, setMisses] = useState<number[]>([]);
  const [text, setText] = useState('');
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const input = useTyping<HTMLInputElement>(found);
  useModelVoice(task, !!outcome);

  function finish(o: Outcome) {
    if (outcome) return;
    setOutcome(o);
    onAnswer(o);
  }

  function tap(i: number) {
    if (found || outcome || misses.includes(i)) return;
    if (task.span.includes(i)) {
      setFound(true);
      return;
    }
    const next = [...misses, i];
    setMisses(next);
    if (next.length >= MISSES) finish({ correct: false, user: next.map((k) => task.tokens[k].text).join(', ') });
    else playNope();
  }

  function check() {
    if (outcome || !text.trim()) return;
    finish({ correct: checkFix(task, text), user: text.trim() });
  }

  const from = task.span[0];
  const typed = found && outcome && !outcome.correct ? outcome.user : '';
  return (
    <div className="task">
      <Head task={task} no={no} tag={tag} ask={found && !outcome ? 'Tady je. Jak to má být správně?' : task.ask} />
      <p className={`${promptClass(task)} fix`} lang="en">
        {task.tokens.map((t, i) => {
          const space = t.spaceBefore ? ' ' : '';
          if ((found || outcome) && task.span.includes(i)) {
            if (i !== from) return null;
            return (
              <span key={i}>
                {space}
                <s>{task.wrong}</s>{' '}
                {outcome ? (
                  <>
                    {typed && <s>{typed}</s>} <ins>{outcome.correct ? outcome.user : displayAnswer(task.answer, SHOWN)}</ins>
                  </>
                ) : (
                  <input
                    ref={input}
                    className="gap"
                    size={10}
                    value={text}
                    aria-label={`Čím nahradit „${task.wrong}“`}
                    enterKeyHint="done"
                    {...TYPING}
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key !== 'Enter' || e.repeat) return;
                      e.preventDefault();
                      check();
                    }}
                  />
                )}
              </span>
            );
          }
          if (!t.word || found || outcome) return <span key={i}>{space}{t.text}</span>;
          return (
            <span key={i}>
              {space}
              <button type="button" className={`fix__word${misses.includes(i) ? ' fix__word--no' : ''}`} onClick={() => tap(i)}>{t.text}</button>
            </span>
          );
        })}
      </p>
      {!outcome && misses.length > 0 && !found && <p className="note mt-2">Tohle je v pořádku. Zkus to ještě jednou.</p>}
      {outcome && <Verdict task={task} outcome={outcome} showRight={false} />}
      <div className="task__do">
        {outcome ? (
          <Next onClick={onNext} label={nextLabel} />
        ) : (
          <>
            {!text.trim() && <DontKnow onClick={() => finish({ correct: false, user: '' })} />}
            {found && <CheckButton disabled={!text.trim()} onClick={check} />}
          </>
        )}
      </div>
    </div>
  );
}

/* ─── Card to turn ────────────────────────────────────────────────── */

function Card({ task, no, tag, onAnswer, onNext }: TaskViewProps<CardTask>) {
  const [turned, setTurned] = useState(false);
  const done = useRef(false);
  const { say } = useSpeaker();
  useModelVoice(task, turned);

  function turn() {
    if (turned) return;
    setTurned(true);
    playFlip();
  }
  function grade(correct: boolean) {
    if (!turned || done.current) return;
    done.current = true;
    onAnswer({ correct, user: '' });
    onNext();
  }
  useKeyboard(turned ? { '1': () => grade(false), '2': () => grade(true), Enter: () => grade(true), ' ': () => grade(true) } : { Enter: turn, ' ': turn });

  return (
    <div className="task">
      <Head task={task} no={no} tag={tag} />
      <p className={promptClass(task)} lang={task.lang}>{task.prompt}</p>
      {turned && (
        <div className="verdict">
          <p className="text-xl font-semibold" lang={task.backLang}>{task.back}</p>
          {task.backNote && (
            <div className="verdict__model">
              <Speak onClick={() => say(task.backNote!)} label="Přehrát větu" />
              <span>
                <En>{task.backNote}</En>
                {task.modelCs && <span className="note block">{cz(task.modelCs)}</span>}
              </span>
            </div>
          )}
        </div>
      )}
      <div className="task__do">
        {turned ? (
          <>
            <button type="button" className="btn btn--big flex-1" onClick={() => grade(false)}>Ještě ne <Kbd>1</Kbd></button>
            <button type="button" className="btn btn--go btn--big flex-1" onClick={() => grade(true)}>Vím <Kbd>2</Kbd></button>
          </>
        ) : (
          <button type="button" className="btn btn--go btn--big" onClick={turn}>Otočit</button>
        )}
      </div>
    </div>
  );
}
