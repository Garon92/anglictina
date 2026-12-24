import { Fragment, useEffect, useState, type ReactNode } from 'react';
import { displayAnswer, wordCount } from '../lib/answer';
import { cz } from '../lib/cz';
import { Lookup } from '../ui/Lookup';
import { Box } from '../ui/marks';
import { Icon } from '../ui/icons';
import { Picture } from './pictures';
import { Recording } from './Recording';
import { checkOpen, itemResults, stripAffixes, type ExamAnswers } from './scoring';
import { LETTERS, partInfo, type PartNo } from './structure';
import type { ExamSet, TrueFalseItem } from './types';

interface PartViewProps {
  part: PartNo;
  set: ExamSet;
  answers: ExamAnswers;
  onChange?: (next: ExamAnswers) => void;
  /** Corrected: shows what was right and why, nothing can be changed. */
  review?: boolean;
  /** Training: recordings can be played as many times as needed. */
  practice: boolean;
  plays?: Record<string, number>;
  onPlay?: (key: string) => void;
  /** Task to show, e.g. after a tap on the answer sheet; a new object goes there again. */
  target?: { task: number };
}

/** Text of the instructions, as printed in the booklet. */
export function instructions(p: PartNo, set: ExamSet): string {
  switch (p) {
    case 1: return 'Uslyšíte čtyři krátké nahrávky. Nejprve uslyšíte otázku a poté nahrávku. Ke každé úloze vyberte jeden správný obrázek A–D.';
    case 2: return set.part2.introCs;
    case 3: return set.part3.introCs;
    case 4: return 'Uslyšíte čtyři krátké nahrávky. Nejprve uslyšíte otázku a poté nahrávku. Ke každé úloze vyberte jednu správnou odpověď A–D.';
    case 5: return 'Přečtěte si pět krátkých textů. Ke každému vyberte jednu správnou odpověď A–D.';
    case 6: return set.part6.introCs;
    case 7: return set.part7.introCs;
    case 8: return set.part8.introCs;
    case 9: return set.part9.introCs;
    case 10: return set.part10.introCs;
  }
}

export default function PartView(p: PartViewProps) {
  const { target } = p;
  // Wait for the layout of the new part (and of the docked text on phones), then go to the task.
  useEffect(() => {
    if (!target) return;
    const t = window.setTimeout(() => showTask(target.task), 60);
    return () => window.clearTimeout(t);
  }, [target]);
  // The meaning of a word is no secret once the test is over.
  return p.review ? <Lookup className="booklet">{render(p)}</Lookup> : <div className="booklet">{render(p)}</div>;
}

function render(p: PartViewProps) {
  switch (p.part) {
    case 1: return <Pictures {...p} />;
    case 2: return <Dialogue {...p} />;
    case 3: return <Monologue {...p} />;
    case 4: return <ShortRecordings {...p} />;
    case 5: return <ShortTexts {...p} />;
    case 6: return <InfoText {...p} />;
    case 7: return <Article {...p} />;
    case 8: return <Matching {...p} />;
    case 9: return <ClozeChoice {...p} />;
    case 10: return <OpenCloze {...p} />;
  }
}

function showTask(task: number) {
  const el = document.getElementById(`u${task}`);
  if (!el) return;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  void el.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' });
  el.querySelector('.q__no')?.animate([{ background: 'var(--marker)' }, { background: 'var(--marker)', offset: 0.6 }, { background: 'transparent' }], 1600);
}

/* ─── Shared pieces ──────────────────────────────────────────────── */

type AnswerKey = keyof ExamAnswers;

function useAnswer<K extends AnswerKey>(p: PartViewProps, key: K) {
  return (i: number, v: ExamAnswers[K][number]) => {
    const next = [...(p.answers[key] as unknown[])];
    next[i] = v;
    p.onChange?.({ ...p.answers, [key]: next });
  };
}

/** One task: number, content and, when corrected, points in the margin. */
function Task({ p, i, ok, children }: { p: PartViewProps; i: number; ok?: boolean; children: ReactNode }) {
  const info = partInfo(p.part);
  return (
    <li className="q" id={`u${info.firstTask + i}`}>
      <span className="q__no">{info.firstTask + i}</span>
      <div className="q__body">{children}</div>
      {ok !== undefined && <span className={`q__points ${ok ? 'ok' : 'bad'}`} aria-label={ok ? 'správně' : 'špatně'}>{ok ? `+${info.pointsPerItem}` : '0'}</span>}
    </li>
  );
}

/** Why the answer is what it is: open after a mistake, folded when it was right. */
function Why({ ok, children }: { ok: boolean; children: string }) {
  return ok ? (
    <details className="why">
      <summary>Proč</summary>
      <p>{cz(children)}</p>
    </details>
  ) : (
    <p className="verdict verdict--bad verdict__why">{cz(children)}</p>
  );
}

const Question = ({ children }: { children: ReactNode }) => <p className="q__text" lang="en">{children}</p>;

function Sound({ p, id, script, intro, excuse }: { p: PartViewProps; id: string; script: string; intro?: string; excuse?: boolean }) {
  return (
    <Recording
      script={script}
      intro={intro}
      used={p.plays?.[id] ?? 0}
      limited={!p.practice && !p.review}
      onPlay={() => p.onPlay?.(id)}
      transcript={!!p.review}
      excuse={excuse}
    />
  );
}

/** Which box was crossed just now (only that one is drawn stroke by stroke). */
function useDrawn() {
  const [drawn, setDrawn] = useState<string | null>(null);
  return { isNew: (k: string | number) => drawn === String(k), draw: (k: string | number) => setDrawn(String(k)) };
}

function OptionBox({ i, value, right, review, isNew }: { i: number; value: number | null | undefined; right: number; review?: boolean; isNew: boolean }) {
  const mine = value === i;
  return <Box state={!mine ? 'empty' : !review ? 'crossed' : i === right ? 'right' : 'wrong'} missed={!!review && i === right} draw={mine && isNew} seed={i * 3 + right} />;
}

const optionState = (i: number, value: number | null | undefined, right: number, review?: boolean) =>
  !review ? '' : i === right ? ' is-right' : i === value ? ' is-wrong' : ' is-dim';

/** Something to cross; in a corrected test only text, with the result in words for those who cannot see it. */
function Choice({ review, mine, right, className, label, title, onPick, children }: {
  review?: boolean;
  mine: boolean;
  right: boolean;
  className: string;
  label?: string;
  title?: string;
  onPick: () => void;
  children: ReactNode;
}) {
  if (!review) return <button type="button" className={className} aria-pressed={mine} aria-label={label} title={title} onClick={onPick}>{children}</button>;
  const says = [right && 'správná odpověď', mine && 'tvoje odpověď'].filter(Boolean).join(', ');
  return (
    <div className={className} title={title}>
      {children}
      {says && <span className="sr-only">{says}</span>}
    </div>
  );
}

function Options({ options, value, right, onPick, review, label }: {
  options: readonly string[];
  value: number | null;
  right: number;
  onPick: (i: number) => void;
  review?: boolean;
  label: string;
}) {
  const pen = useDrawn();
  return (
    <div className="answers" role="group" aria-label={label}>
      {options.map((o, i) => (
        <Choice key={i} review={review} mine={value === i} right={i === right} className={`answer${optionState(i, value, right, review)}`} onPick={() => { pen.draw(i); onPick(i); }}>
          <OptionBox i={i} value={value} right={right} review={review} isNew={pen.isNew(i)} />
          <span className="answer__key" aria-hidden="true">{LETTERS[i]}</span>
          <span className="answer__text" lang="en">{review && i === value && i !== right ? <s>{o}</s> : o}</span>
        </Choice>
      ))}
    </div>
  );
}

/** A line in capitals is a heading (`sections`: so is any short line without a full stop), one with a bullet belongs to a list. */
function Paragraphs({ text, sections = false }: { text: string; sections?: boolean }) {
  const heading = (s: string) => (s === s.toUpperCase() && /[A-Z]{3}/.test(s)) || (sections && s.length < 40 && !/[.,:!?]$/.test(s));
  return (
    <div className="q__read" lang="en">
      {text.split(/\n+/).map((para, i) => (
        <p key={i} className={heading(para) ? 'is-heading' : para.startsWith('•') ? 'is-item' : undefined}>{para}</p>
      ))}
    </div>
  );
}

/* ─── 1: pictures ────────────────────────────────────────────────── */

function Pictures(p: PartViewProps) {
  const put = useAnswer(p, 'p1');
  const pen = useDrawn();
  const results = p.review ? itemResults(1, p.set, p.answers) : [];
  return (
    <ol className="qs qs--apart">
      {p.set.part1.items.map((it, i) => (
        <Task key={i} p={p} i={i} ok={results[i]}>
          <Question>{it.question}</Question>
          <Sound p={p} id={`p1-${i}`} script={it.script} intro={it.question} excuse={i === 0} />
          <div className="pictures" role="group" aria-label={it.question}>
            {it.options.map((caption, j) => (
              <Choice key={caption} review={p.review} mine={p.answers.p1[i] === j} right={j === it.answer} className={`picture${optionState(j, p.answers.p1[i], it.answer, p.review)}`} onPick={() => { pen.draw(`${i}-${j}`); put(i, j); }}>
                <Picture caption={caption} />
                <span className="picture__foot">
                  <OptionBox i={j} value={p.answers.p1[i]} right={it.answer} review={p.review} isNew={pen.isNew(`${i}-${j}`)} />
                  <b aria-hidden="true">{LETTERS[j]}</b>
                  {p.review && <span lang="en">{caption}</span>}
                </span>
              </Choice>
            ))}
          </div>
          {p.review && <Why ok={results[i]}>{it.explanationCs}</Why>}
        </Task>
      ))}
    </ol>
  );
}

/* ─── 2 and 6: true or false ─────────────────────────────────────── */

function Statements({ p, name, items }: { p: PartViewProps; name: 'p2' | 'p6'; items: TrueFalseItem[] }) {
  const put = useAnswer(p, name);
  const pen = useDrawn();
  const values = p.answers[name];
  return (
    <ol className="sheet sheet--bleed qs">
      {items.map((st, i) => {
        const ok = values[i] === st.answer;
        return (
          <Task key={i} p={p} i={i} ok={p.review ? ok : undefined}>
            <div className="tf">
              <Question>{st.text}</Question>
              <div className="tf__boxes" role="group" aria-label="Pravda, nebo nepravda">
                {[true, false].map((v) => {
                  const mine = values[i] === v;
                  return (
                    <Choice key={String(v)} review={p.review} mine={mine} right={v === st.answer} className="tick" label={v ? 'Pravda' : 'Nepravda'} title={v ? 'Pravda' : 'Nepravda'} onPick={() => { pen.draw(`${i}${v}`); put(i, v); }}>
                      <span aria-hidden="true">{v ? 'P' : 'N'}</span>
                      <Box state={!mine ? 'empty' : !p.review ? 'crossed' : ok ? 'right' : 'wrong'} missed={p.review && v === st.answer} draw={mine && pen.isNew(`${i}${v}`)} seed={i * 2 + Number(v)} />
                    </Choice>
                  );
                })}
              </div>
            </div>
            {p.review && <Why ok={ok}>{st.explanationCs}</Why>}
          </Task>
        );
      })}
    </ol>
  );
}

function Dialogue(p: PartViewProps) {
  return (
    <>
      <div className="sheet booklet__sound"><Sound p={p} id="p2" script={p.set.part2.script} /></div>
      <Statements p={p} name="p2" items={p.set.part2.statements} />
    </>
  );
}

/* ─── 3: short answers ───────────────────────────────────────────── */

function Monologue(p: PartViewProps) {
  const put = useAnswer(p, 'p3');
  return (
    <>
      <div className="sheet booklet__sound"><Sound p={p} id="p3" script={p.set.part3.script} /></div>
      <ol className="sheet sheet--bleed qs">
        {p.set.part3.questions.map((q, i) => {
          const value = p.answers.p3[i] ?? '';
          const outcome = p.review ? checkOpen(value, q.accept, q.prefix, q.suffix) : null;
          const ok = outcome !== 'wrong';
          return (
            <Task key={i} p={p} i={i} ok={p.review ? ok : undefined}>
              <Question>{q.question}</Question>
              <p className="q__line" lang="en">
                {q.prefix && <span>{q.prefix}</span>}
                {!p.review ? (
                  <input
                    className="gap"
                    value={value}
                    onChange={(e) => put(i, e.target.value)}
                    aria-label={`Odpověď na úlohu ${partInfo(3).firstTask + i}`}
                    autoCapitalize="off"
                    autoCorrect="off"
                    autoComplete="off"
                    spellCheck={false}
                    maxLength={60}
                  />
                ) : (
                  <Corrected user={value} ok={outcome === 'right'} right={q.accept[0]} />
                )}
                {q.suffix && <span>{q.suffix}</span>}
              </p>
              {!p.review && wordCount(stripAffixes(value, q.prefix, q.suffix)) > 3 && <p className="q__warn">Víc než tři slova, to by se jako odpověď nepočítalo.</p>}
              {outcome === 'spelling' && <p className="note">Počítá se to, jen pozor na pravopis.</p>}
              {p.review && <Why ok={ok}>{q.explanationCs}</Why>}
            </Task>
          );
        })}
      </ol>
    </>
  );
}

/** A written answer after the red pen went over it. */
function Corrected({ user, ok, right }: { user: string; ok: boolean; right: string }) {
  if (ok) return <span className="gap gap--done gap--right">{user}</span>;
  return (
    <span className="gap gap--done">
      {user.trim() && <><s>{user}</s> </>}
      <ins>{displayAnswer(right, 1)}</ins>
    </span>
  );
}

/* ─── 4: short recordings ────────────────────────────────────────── */

function ShortRecordings(p: PartViewProps) {
  const put = useAnswer(p, 'p4');
  return (
    <ol className="qs qs--apart">
      {p.set.part4.items.map((it, i) => {
        const ok = p.answers.p4[i] === it.answer;
        return (
          <Task key={i} p={p} i={i} ok={p.review ? ok : undefined}>
            <Question>{it.question}</Question>
            <Sound p={p} id={`p4-${i}`} script={it.script} intro={it.question} excuse={i === 0} />
            <Options options={it.options} value={p.answers.p4[i]} right={it.answer} onPick={(j) => put(i, j)} review={p.review} label={it.question} />
            {p.review && <Why ok={ok}>{it.explanationCs}</Why>}
          </Task>
        );
      })}
    </ol>
  );
}

/* ─── 5: short texts ─────────────────────────────────────────────── */

function ShortTexts(p: PartViewProps) {
  const put = useAnswer(p, 'p5');
  return (
    <ol className="qs qs--apart">
      {p.set.part5.items.map((it, i) => {
        const ok = p.answers.p5[i] === it.answer;
        return (
          <Task key={i} p={p} i={i} ok={p.review ? ok : undefined}>
            <div className="q__pair">
              <div className="notice">
                {it.kind && <small lang="en">{it.kind}</small>}
                <Paragraphs text={it.text} />
              </div>
              <div>
                <Question>{it.question}</Question>
                <Options options={it.options} value={p.answers.p5[i]} right={it.answer} onPick={(j) => put(i, j)} review={p.review} label={it.question} />
                {p.review && <Why ok={ok}>{it.explanationCs}</Why>}
              </div>
            </div>
          </Task>
        );
      })}
    </ol>
  );
}

/* ─── Text beside its tasks (6, 7, 8, 9) ─────────────────────────── */

/**
 * Wide screens: text on the left, tasks on the right. Phones: first the whole text, then it stays
 * in the upper part of the screen with the tasks below it.
 */
function Beside({ p, text, children, go }: { p: PartViewProps; text: ReactNode; children: ReactNode; go: string }) {
  const [asking, setAsking] = useState(!!p.review || !!p.target);
  const [seen, setSeen] = useState(p.target);
  if (p.target !== seen) {
    setSeen(p.target);
    if (p.target) setAsking(true);
  }
  const turn = (to: boolean) => {
    setAsking(to);
    window.setTimeout(() => window.scrollTo({ top: 0 }), 0);
  };
  return (
    <div className={`beside${asking ? ' beside--asking' : ''}`}>
      <div className="beside__text">
        <div className="sheet sheet--bleed beside__scroll">{text}</div>
        <button type="button" className="btn btn--small beside__whole" onClick={() => turn(false)}><Icon name="book" />Celý text</button>
      </div>
      <button type="button" className="btn btn--go btn--big beside__go" onClick={() => turn(true)}>{go}</button>
      <div className="beside__tasks">{children}</div>
    </div>
  );
}

const Heading = ({ children }: { children: string }) => <h2 className="reader__title" lang="en">{children}</h2>;

function InfoText(p: PartViewProps) {
  const { title, text, statements } = p.set.part6;
  return (
    <Beside p={p} go="Přejít k úlohám" text={<><Heading>{title}</Heading><Paragraphs text={text} sections /></>}>
      <Statements p={p} name="p6" items={statements} />
    </Beside>
  );
}

function Article(p: PartViewProps) {
  const put = useAnswer(p, 'p7');
  const { title, text, questions } = p.set.part7;
  return (
    <Beside p={p} go="Přejít k úlohám" text={<><Heading>{title}</Heading><Paragraphs text={text} /></>}>
      <ol className="sheet sheet--bleed qs">
        {questions.map((q, i) => {
          const ok = p.answers.p7[i] === q.answer;
          return (
            <Task key={i} p={p} i={i} ok={p.review ? ok : undefined}>
              <Question>{q.question}</Question>
              <Options options={q.options} value={p.answers.p7[i]} right={q.answer} onPick={(j) => put(i, j)} review={p.review} label={q.question} />
              {p.review && <Why ok={ok}>{q.explanationCs}</Why>}
            </Task>
          );
        })}
      </ol>
    </Beside>
  );
}

/* ─── 8: people and offers ───────────────────────────────────────── */

function Matching(p: PartViewProps) {
  const put = useAnswer(p, 'p8');
  const pen = useDrawn();
  const { people, offers } = p.set.part8;
  /** Phones show one offer at a time. */
  const [open, setOpen] = useState(0);
  const mine = p.answers.p8;
  return (
    <Beside
      p={p}
      go="Přejít k lidem"
      text={
        <>
          <div className="offers__tabs" role="group" aria-label="Nabídky">
            {offers.map((o, j) => (
              <button key={j} type="button" aria-pressed={open === j} aria-label={`Nabídka ${LETTERS[j]}: ${o.title}`} className={mine.includes(j) ? 'is-used' : ''} onClick={() => setOpen(j)}>{LETTERS[j]}</button>
            ))}
          </div>
          <ol className="offers">
            {offers.map((o, j) => (
              <li key={j} className={`${open === j ? 'is-open' : ''}${mine.includes(j) ? ' is-used' : ''}`}>
                <b className="offers__letter">{LETTERS[j]}</b>
                <div>
                  <h3 lang="en">{o.title}</h3>
                  <Paragraphs text={o.text} />
                </div>
              </li>
            ))}
          </ol>
        </>
      }
    >
      <ol className="sheet sheet--bleed qs">
        {people.map((person, i) => {
          const ok = mine[i] === person.answer;
          return (
            <Task key={i} p={p} i={i} ok={p.review ? ok : undefined}>
              <p className="q__text" lang="en"><b>{person.name}</b></p>
              <Paragraphs text={person.text} />
              <div className="letters" role="group" aria-label={`Nabídka pro: ${person.name}`}>
                {offers.map((o, j) => {
                  const taken = !p.review && mine[i] !== j && mine.includes(j);
                  return (
                    <Choice
                      key={j}
                      review={p.review}
                      mine={mine[i] === j}
                      right={j === person.answer}
                      className={`tick${taken ? ' is-taken' : ''}${optionState(j, mine[i], person.answer, p.review)}`}
                      label={`${LETTERS[j]}: ${o.title}`}
                      title={taken ? `${o.title} (už u někoho jiného)` : o.title}
                      onPick={() => {
                        pen.draw(`${i}-${j}`);
                        setOpen(j);
                        put(i, mine[i] === j ? null : j);
                      }}
                    >
                      <span aria-hidden="true">{LETTERS[j]}</span>
                      <OptionBox i={j} value={mine[i]} right={person.answer} review={p.review} isNew={pen.isNew(`${i}-${j}`)} />
                    </Choice>
                  );
                })}
              </div>
              {p.review && <Why ok={ok}>{person.explanationCs}</Why>}
            </Task>
          );
        })}
      </ol>
    </Beside>
  );
}

/* ─── 9 and 10: text with gaps ───────────────────────────────────── */

function GapText({ text, gap }: { text: string; gap: (n: number) => ReactNode }) {
  return (
    <div className="q__read q__read--gaps" lang="en">
      {text.split(/\n+/).map((para, k) => (
        <p key={k}>
          {para.split(/(\{\{\d+\}\})/).map((chunk, c) => {
            const m = /^\{\{(\d+)\}\}$/.exec(chunk);
            return <Fragment key={c}>{m ? gap(Number(m[1])) : chunk}</Fragment>;
          })}
        </p>
      ))}
    </div>
  );
}

function ClozeChoice(p: PartViewProps) {
  const put = useAnswer(p, 'p9');
  const pen = useDrawn();
  const { title, text, gaps } = p.set.part9;
  const [now, setNow] = useState<number | null>(null);
  const first = partInfo(9).firstTask;

  /** Keep the sentence with the given gap in sight while the text is scrolled on its own. */
  function follow(i: number) {
    setNow(i);
    const gap = document.getElementById(`m${first + i}`);
    const box = gap?.closest<HTMLElement>('.beside__scroll');
    if (!gap || !box || box.scrollHeight <= box.clientHeight) return;
    box.scrollTo({ top: gap.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - box.clientHeight / 2, behavior: 'smooth' });
  }

  return (
    <Beside
      p={p}
      go="Přejít k možnostem"
      text={
        <>
          <Heading>{title}</Heading>
          <GapText
            text={text}
            gap={(n) => {
              const i = n - 1;
              const v = p.answers.p9[i];
              const g = gaps[i];
              const right = v === g.answer;
              return (
                <button type="button" id={`m${first + i}`} className={`gap gap--numbered${now === i ? ' gap--now' : ''}${p.review && right ? ' gap--right' : ''}`} onClick={() => { setNow(i); showTask(first + i); }}>
                  <small>{first + i}</small>
                  {p.review && !right ? <>{v !== null && <><s>{g.options[v]}</s> </>}<ins>{g.options[g.answer]}</ins></> : v !== null ? g.options[v] : ''}
                </button>
              );
            }}
          />
        </>
      }
    >
      <ol className="sheet sheet--bleed qs qs--tight">
        {gaps.map((g, i) => {
          const v = p.answers.p9[i];
          const ok = v === g.answer;
          return (
            <Task key={i} p={p} i={i} ok={p.review ? ok : undefined}>
              <div className="threes" role="group" aria-label={`Možnosti pro mezeru ${first + i}`}>
                {g.options.map((o, j) => (
                  <Choice key={j} review={p.review} mine={v === j} right={j === g.answer} className={`tick${optionState(j, v, g.answer, p.review)}`} onPick={() => { pen.draw(`${i}-${j}`); put(i, j); follow(i); }}>
                    <OptionBox i={j} value={v} right={g.answer} review={p.review} isNew={pen.isNew(`${i}-${j}`)} />
                    <span lang="en">{p.review && v === j && !ok ? <s>{o}</s> : o}</span>
                  </Choice>
                ))}
              </div>
              {p.review && <Why ok={ok}>{g.explanationCs}</Why>}
            </Task>
          );
        })}
      </ol>
    </Beside>
  );
}

function OpenCloze(p: PartViewProps) {
  const put = useAnswer(p, 'p10');
  const { title, text, example, gaps } = p.set.part10;
  const first = partInfo(10).firstTask;
  const results = p.review ? itemResults(10, p.set, p.answers) : [];
  return (
    <>
      <div className="sheet sheet--bleed booklet__text">
        <Heading>{title}</Heading>
        <GapText
          text={text}
          gap={(n) => {
            if (n === 0) return <span className="gap gap--numbered gap--example" title="Vzor"><small>0</small>{example}</span>;
            const i = n - 1;
            const value = p.answers.p10[i] ?? '';
            return (
              <span className="gap--with" id={p.review ? undefined : `u${first + i}`}>
                <small className="q__no">{first + i}</small>
                {p.review ? (
                  <Corrected user={value} ok={results[i]} right={gaps[i].accept[0]} />
                ) : (
                  <input
                    className="gap"
                    value={value}
                    onChange={(e) => put(i, e.target.value.replace(/\s+/g, ' '))}
                    aria-label={`Slovo do mezery ${first + i}`}
                    autoCapitalize="off"
                    autoCorrect="off"
                    autoComplete="off"
                    spellCheck={false}
                    maxLength={24}
                  />
                )}
              </span>
            );
          }}
        />
      </div>
      {p.review && (
        <ol className="sheet sheet--bleed qs">
          {gaps.map((g, i) => (
            <Task key={i} p={p} i={i} ok={results[i]}>
              <p className="q__text" lang="en"><Corrected user={p.answers.p10[i] ?? ''} ok={results[i]} right={g.accept[0]} /></p>
              <Why ok={results[i]}>{g.explanationCs}</Why>
            </Task>
          ))}
        </ol>
      )}
    </>
  );
}
