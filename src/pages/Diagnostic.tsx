import { useEffect, useState } from 'react';
import { DIAGNOSTIC_QUESTIONS, DIAGNOSTIC_SCORING, type DiagnosticQuestion } from '../data/diagnostic';
import { getStats, saveStats } from '../db';
import { countLabel } from '../kit';
import { dayKey, parseDayKey } from '../lib/dates';
import { getModule } from '../modules';
import { TaskRun } from '../tasks/TaskRun';
import type { Level, Task } from '../tasks/types';
import type { Answered } from '../tasks/useSession';
import { Box } from '../ui/marks';
import { Back, Label, PageHead, Row } from '../ui/ui';
import { formatDate } from '../utils';

type Skill = DiagnosticQuestion['skill'];
interface Score {
  date: string;
  score: number;
  maxScore: number;
}

const LEVELS: Level[] = ['A1', 'A2', 'B1'];
const ABOUT: Record<Level, string> = {
  A1: 'Znáš základní slova a jednoduché věty. Do maturity je dost co přidávat, a proto má smysl začít teď.',
  A2: 'V běžných situacích se domluvíš. K maturitě chybí hlavně slovní zásoba a jistota v časech.',
  B1: 'Tohle je úroveň, kterou chce maturita. Teď už jde o jistotu a o to zvyknout si na podobu testu.',
};
const SKILLS: { id: Skill; name: string }[] = [
  { id: 'vocab', name: 'slovíčka' },
  { id: 'grammar', name: 'gramatika' },
  { id: 'reading', name: 'čtení' },
];
/** Where to go next: by the weakest skill and the level. */
const NEXT: Record<Skill, Record<Level, string[]>> = {
  vocab: { A1: ['vocab', 'vocab_topics', 'matching'], A2: ['vocab', 'vocab_topics', 'phrasal_verbs'], B1: ['vocab', 'confusables', 'word_formation'] },
  grammar: { A1: ['articles', 'grammar', 'irregular_verbs'], A2: ['grammar', 'prepositions', 'irregular_verbs'], B1: ['conditionals', 'passive_voice', 'reported_speech'] },
  reading: { A1: ['reading', 'listening', 'vocab_topics'], A2: ['reading', 'listening', 'word_order'], B1: ['reading', 'listening', 'sentence_transform'] },
};
function toTask(q: DiagnosticQuestion): Task {
  // Read: "…" Question?  →  the text above, the question below it
  const m = /^Read: "(.*)" (.+)$/s.exec(q.question);
  const base = {
    id: q.id,
    module: 'diagnostic',
    category: q.skill,
    level: q.level,
    prompt: m ? m[2] : q.question,
    source: m?.[1],
    lang: 'en' as const,
    sourceLang: 'en' as const,
    explanation: q.explanationCs,
  };
  if (q.type === 'mcq') {
    return { ...base, kind: 'choice', ask: m ? 'Přečti si text a vyber odpověď.' : 'Vyber, co se hodí.', options: q.options ?? [], right: q.answerIndex ?? 0, optionsLang: 'en', skip: true };
  }
  return { ...base, kind: 'text', form: q.question.includes('___') ? 'gap' : 'word', ask: m ? 'Přečti si text a napiš odpověď.' : 'Doplň jedno slovo.', answer: q.answer ?? '' };
}

const points = (answers: readonly Answered[]) => answers.reduce((n, a) => n + (a.outcome.correct ? DIAGNOSTIC_SCORING.pointsPerLevel[a.task.level!] : 0), 0);

/** Harder questions make no sense once a whole level went badly. */
function tooHard(answers: readonly Answered[]): boolean {
  const last = answers[answers.length - 1]?.task;
  const next = DIAGNOSTIC_QUESTIONS[answers.length];
  if (!last || !next || next.level === last.level) return false;
  const block = answers.filter((a) => a.task.level === last.level);
  return block.filter((a) => a.outcome.correct).length < block.length / 2;
}

export default function Diagnostic() {
  const [history, setHistory] = useState<Score[]>([]);
  const [run, setRun] = useState(0);
  const [answers, setAnswers] = useState<Answered[] | null>(null);

  useEffect(() => {
    void getStats().then((s) => setHistory(s.diagnosticScores ?? []));
  }, []);

  function start() {
    setAnswers(null);
    setRun(run + 1);
    window.scrollTo({ top: 0 });
  }
  async function finish(done: Answered[]) {
    const entry: Score = { date: dayKey(), score: points(done), maxScore: DIAGNOSTIC_SCORING.maxPoints };
    setAnswers(done);
    setRun(0);
    window.scrollTo({ top: 0 });
    const stats = await getStats();
    const scores = [...(stats.diagnosticScores ?? []), entry];
    await saveStats({ ...stats, diagnosticScores: scores });
    setHistory(scores);
  }

  if (run > 0) {
    return (
      <TaskRun
        key={run}
        entries={DIAGNOSTIC_QUESTIONS.map((q) => ({ make: () => toTask(q) }))}
        module="diagnostic"
        title="Test úrovně"
        session={{ forget: true }}
        inOrder
        until={tooHard}
        onExit={() => setRun(0)}
        onDone={(a) => void finish(a)}
      />
    );
  }
  if (answers) return <Outcome answers={answers} previous={history[history.length - 2]} onAgain={start} />;
  const last = history[history.length - 1];
  return (
    <div className="page">
      <PageHead back="/exam" title="Test úrovně" />
      <div className="sheet sheet--pad">
        <p>{DIAGNOSTIC_QUESTIONS.length} otázek od nejlehčích po maturitní. Zabere to asi 10 minut a pak uvidíš, na jaké jsi úrovni a čím začít.</p>
        <p className="note mt-2">Když něco nevíš, klidně to přeskoč. Když začnou být otázky moc těžké, test skončí dřív.</p>
        <button type="button" className="btn btn--go btn--big mt-4 w-full" onClick={start}>Začít</button>
      </div>
      {last && (
        <>
          <Label>Jak to šlo dřív</Label>
          <ul className="sheet rows">
            {[...history].reverse().slice(0, 6).map((h, i) => (
              <li key={`${h.date}${i}`}>
                <Row mark={{ text: DIAGNOSTIC_SCORING.getLevel(h.score) }} name={formatDate(parseDayKey(h.date))} meta={`${h.score} z ${h.maxScore}`} />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function Outcome({ answers, previous, onAgain }: { answers: Answered[]; previous?: Score; onAgain: () => void }) {
  const score = points(answers);
  const level = DIAGNOSTIC_SCORING.getLevel(score);
  const share = (skill: Skill) => {
    const list = answers.filter((a) => a.task.category === skill);
    return { right: list.filter((a) => a.outcome.correct).length, total: list.length };
  };
  const skills = SKILLS.map((s) => ({ ...s, ...share(s.id) }));
  const weakest = [...skills].filter((s) => s.total).sort((a, b) => a.right / a.total - b.right / b.total)[0];
  const short = answers.length < DIAGNOSTIC_QUESTIONS.length;
  const before = previous && DIAGNOSTIC_SCORING.getLevel(previous.score);
  return (
    <div className="page">
      <Back to="/exam" />
      <section className="sheet sheet--pad">
        <h1 className="score">Tvoje úroveň je <b>{level}</b></h1>
        <p className="mt-1">{score < 5 ? 'Začínáš od základů. Pár slov a vět každý den a za měsíc uvidíš rozdíl.' : ABOUT[level]}</p>
        {previous && (
          <p className="note mt-1">
            Minule to bylo {before === level ? 'taky ' : ''}{before} a {countLabel(previous.score, 'bod', 'body', 'bodů')}, teď máš {score}.
          </p>
        )}
        <div className="mt-4 grid gap-2">
          {LEVELS.map((l) => {
            const block = DIAGNOSTIC_QUESTIONS.filter((q) => q.level === l);
            const from = DIAGNOSTIC_QUESTIONS.indexOf(block[0]);
            return (
              <div key={l} className="flex items-center gap-2">
                <b className="w-7" lang="en">{l}</b>
                <span className="flex flex-1 flex-wrap gap-1">
                  {block.map((q, i) => {
                    const a = answers[from + i];
                    return <Box key={q.id} seed={i} state={a ? (a.outcome.correct ? 'right' : 'wrong') : 'ghost'} label={a ? (a.outcome.correct ? 'správně' : 'chyba') : 'bez odpovědi'} />;
                  })}
                </span>
              </div>
            );
          })}
        </div>
        <p className="note mt-3">
          {skills.map((s) => `${s.name} ${s.right} z ${s.total}`).join(', ')}.{short && ' Test skončil dřív, těžší otázky by teď nic neukázaly.'}
        </p>
      </section>
      <Label>Čím začít</Label>
      <ul className="sheet rows">
        <li><Row to="/" mark={{ icon: 'today' }} name="Dnešní lekce" desc="poskládá se podle toho, co zatím umíš" /></li>
        {NEXT[weakest?.id ?? 'vocab'][level].map(getModule).map((m) => m && <li key={m.id}><Row to={m.path} mark={m.mark} name={m.title} desc={m.desc} /></li>)}
        {level === 'B1' && <li><Row to="/exam" mark={{ icon: 'exam' }} name="Maturita nanečisto" desc="celý test, jako bude u zkoušky" /></li>}
      </ul>
      <p className="mt-4 text-center"><button type="button" className="btn btn--plain" onClick={onAgain}>Zkusit test znovu</button></p>
    </div>
  );
}
