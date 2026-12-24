import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { useSettings } from '../App';
import { getExamSession } from '../db';
import { countLabel } from '../kit';
import type { ExamSession } from '../types';
import { Icon } from '../ui/icons';
import { Empty, Label, Meter, PageHead, Row } from '../ui/ui';
import { AnswerSheet } from './AnswerSheet';
import { attemptTitle } from './history';
import { PartHead } from './PartHead';
import PartView from './PartViews';
import { partHistory, trainingUrl } from './run';
import { Scale } from './Scale';
import { emptyAnswers, itemResults, scoreExam, type ExamAnswers, type ExamScore } from './scoring';
import { EXAM_SETS, getSet } from './sets';
import { MODE_LABELS, partInfo, partOfTask, PASS_RATIO, SUBTESTS, type PartNo, type Subtest } from './structure';
import type { ExamSet } from './types';

interface Checked {
  attempt: ExamSession;
  parts: PartNo[];
  source: (p: PartNo) => ExamSet;
  answers: ExamAnswers;
  score: ExamScore;
}

/** Scores the stored answers again, so that a corrected key counts for old attempts too. */
function check(attempt: ExamSession): Checked | null {
  if (!attempt.answers || !attempt.sources || !attempt.parts) return null;
  const { sources } = attempt;
  const parts = attempt.parts as PartNo[];
  const source = (p: PartNo) => getSet(sources[p - 1]) ?? EXAM_SETS[0];
  const answers = { ...emptyAnswers(), ...(attempt.answers as Partial<ExamAnswers>) };
  return { attempt, parts, source, answers, score: scoreExam(parts, source, answers) };
}

/** Result of one attempt with the corrected answer sheet; `?u=14` shows the correction of task 14. */
export default function ExamResult() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const [attempt, setAttempt] = useState<ExamSession | null>();
  const task = Number(params.get('u')) || 0;

  useEffect(() => {
    let alive = true;
    getExamSession(Number(id)).then((e) => alive && setAttempt(e ?? null)).catch(() => alive && setAttempt(null));
    return () => {
      alive = false;
    };
  }, [id]);

  const checked = useMemo(() => (attempt ? check(attempt) : null), [attempt]);
  if (attempt === undefined) return null;
  if (!checked) {
    return (
      <div className="page">
        <PageHead title={attempt ? 'Opravené odpovědi tu nejsou' : 'Výsledek se nenašel'} back="/exam" />
        <Empty title={attempt ? 'U nejstarších testů se ukládaly jen body' : 'V tomhle zařízení uložený není'} action={<Link to="/exam" className="btn btn--go">Zpět na testy</Link>} />
      </div>
    );
  }

  const show = (n: number, replace = false) => {
    setParams({ u: String(n) }, { replace });
    if (partOfTask(n) !== (task ? partOfTask(task) : 0)) window.scrollTo({ top: 0 });
  };
  if (checked.parts.length === 1) return <OnePart {...checked} />;
  if (task && checked.parts.includes(partOfTask(task))) return <Correction {...checked} task={task} onPick={(n) => show(n, true)} />;
  return <Whole {...checked} onPick={(n) => show(n)} />;
}

const when = (e: ExamSession) =>
  [new Date(e.startedAt).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'long', year: 'numeric' }), e.activeMinutes && countLabel(e.activeMinutes, 'minuta', 'minuty', 'minut')].filter(Boolean).join(' · ');

/* ─── Whole test ─────────────────────────────────────────────────── */

function verdict(share: number, missing: number): string {
  if (share >= 80) return 'Výborně. S tímhle se maturity bát nemusíš.';
  if (share >= 60) return 'Tohle by stačilo i s rezervou.';
  if (share >= PASS_RATIO * 100) return 'Tohle by stačilo. Každý další bod je rezerva.';
  if (missing <= 10) return `K hranici chybí jen ${countLabel(missing, 'bod', 'body', 'bodů')}.`;
  return 'Zatím to nestačí, ale teď je vidět, kde přidat.';
}

function Whole({ attempt, parts, source, answers, score, onPick }: Checked & { onPick: (task: number) => void }) {
  const { settings } = useSettings();
  const share = Math.round(score.ratio * 100);
  const lost = score.parts.map((s) => ({ ...s, lost: s.max - s.points })).filter((s) => s.lost > 0).sort((a, b) => b.lost - a.lost).slice(0, 3);
  // The correction starts where something went wrong.
  const firstWrong = parts.flatMap((p) => itemResults(p, source(p), answers).map((ok, i) => ({ ok, n: partInfo(p).firstTask + i }))).find((x) => !x.ok)?.n;
  return (
    <div className="page page--wide">
      <PageHead title={attemptTitle(attempt)} sub={[attempt.mode === 'full' && MODE_LABELS.full, when(attempt)].filter(Boolean).join(' · ')} back="/exam" />
      <div className="result">
        <div className="result__main">
          <section className="sheet result__score" aria-label="Výsledek">
            <p className="score"><b>{score.points}</b> {score.max === 100 ? 'bodů ze 100' : `z ${score.max} bodů (${share} %)`}</p>
            <p className="result__say">{verdict(share, Math.ceil(score.max * PASS_RATIO) - score.points)}</p>
            <Scale value={share} goal={settings.goalScore} />
            <dl className="result__skills">
              {(Object.keys(SUBTESTS) as Subtest[]).filter((k) => score.bySubtest[k].max).map((k) => {
                const s = score.bySubtest[k];
                return (
                  <div key={k}>
                    <dt>{SUBTESTS[k].title}</dt>
                    <dd><Meter value={s.points} max={s.max} label={`${s.points} z ${s.max} bodů`} /></dd>
                    <dd>{s.points} z {s.max}</dd>
                  </div>
                );
              })}
            </dl>
            <div className="task__do">
              <button type="button" className="btn btn--go btn--big" onClick={() => onPick(firstWrong ?? partInfo(parts[0]).firstTask)}>{firstWrong ? 'Projít chyby' : 'Projít odpovědi'}</button>
              <Link to="/exam" className="btn btn--big">Další test</Link>
            </div>
          </section>
          {lost.length > 0 && (
            <section className="result__gain" aria-labelledby="gain">
              <Label id="gain">Kde získáš nejvíc</Label>
              <Gain parts={lost} />
            </section>
          )}
        </div>
        <section className="result__arch" aria-labelledby="arch">
          <Label id="arch" side={<span className="font-normal">klepni na úlohu</span>}>Opravený arch</Label>
          <div className="sheet result__paper"><AnswerSheet parts={parts} source={source} answers={answers} checked onPick={onPick} /></div>
        </section>
      </div>
    </div>
  );
}

function Gain({ parts }: { parts: { part: PartNo; lost: number; max: number }[] }) {
  const [history, setHistory] = useState<Awaited<ReturnType<typeof partHistory>>>({});
  useEffect(() => void partHistory().then(setHistory).catch(() => {}), []);
  return (
    <ul className="sheet rows">
      {parts.map(({ part, lost, max }) => (
        <li key={part}>
          <Row to={trainingUrl(part, history[part]?.sets)} mark={{ text: String(part) }} name={partInfo(part).title} desc={`chybí ${lost} z ${max} b, ${partInfo(part).kind}`} meta="procvičit" />
        </li>
      ))}
    </ul>
  );
}

/* ─── Corrected answers ──────────────────────────────────────────── */

const WordTip = () => <p className="note exam__tip">Nerozumíš slovu? Klepni na něj a uvidíš, co znamená.</p>;

function Correction({ attempt, parts, source, answers, score, task, onPick }: Checked & { task: number; onPick: (task: number) => void }) {
  const at = partOfTask(task);
  const idx = parts.indexOf(at);
  const target = useMemo(() => (task === partInfo(at).firstTask ? undefined : { task }), [task, at]);
  const link = (p: PartNo) => onPick(partInfo(p).firstTask);
  return (
    <div className="page page--wide exam">
      <PageHead title={`Oprava: ${attemptTitle(attempt)}`} back={`/exam/history/${attempt.id}`} backLabel="Výsledek" />
      <div className="exam__cols">
        <div className="exam__booklet">
          <PartHead part={at} set={source(at)} points={score.parts[idx].points} />
          <WordTip />
          <PartView key={at} part={at} set={source(at)} answers={answers} review practice target={target} />
          <nav className="exam__turn" aria-label="Části testu">
            <button type="button" className="btn" disabled={idx === 0} onClick={() => link(parts[idx - 1])}><Icon name="back" />{idx > 0 ? `${parts[idx - 1]}. část` : 'Zpět'}</button>
            {idx < parts.length - 1 ? (
              <button type="button" className="btn btn--go" onClick={() => link(parts[idx + 1])}>{parts[idx + 1]}. část<Icon name="next" /></button>
            ) : (
              <Link to={`/exam/history/${attempt.id}`} className="btn btn--go">Hotovo</Link>
            )}
          </nav>
        </div>
        <aside className="sheet exam__arch" aria-label="Opravený arch">
          <p className="exam__archhead"><b>Opravený arch</b> <span>{score.points} z {score.max} b</span></p>
          <AnswerSheet parts={parts} source={source} answers={answers} checked at={at} onPick={onPick} />
        </aside>
      </div>
    </div>
  );
}

/** Training of one part: the score and the corrections on one page. */
function OnePart({ attempt, parts: [part], source, answers, score }: Checked) {
  const [history, setHistory] = useState<Awaited<ReturnType<typeof partHistory>>>({});
  useEffect(() => void partHistory().then(setHistory).catch(() => {}), []);
  const right = score.parts[0].correct;
  const all = score.parts[0].items;
  return (
    <div className="page page--wide exam exam--part">
      <PageHead title={partInfo(part).title} sub={`${attemptTitle(attempt)} · ${when(attempt)}`} back="/exam" />
      <section className="sheet result__score result__score--part" aria-label="Výsledek">
        <p className="score"><b>{score.points}</b> z {score.max} bodů</p>
        <p className="result__say">{right === all ? 'Všechno správně.' : `Správně ${right} z ${all}. Níž je opravený test i s vysvětlením.`}</p>
        <div className="task__do">
          <Link to={trainingUrl(part, history[part]?.sets)} className="btn btn--go">Stejná část, jiný test</Link>
          <Link to="/exam" className="btn">Zpět na testy</Link>
        </div>
      </section>
      <PartHead part={part} set={source(part)} points={score.points} />
      <WordTip />
      <PartView part={part} set={source(part)} answers={answers} review practice />
    </div>
  );
}
