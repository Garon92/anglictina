import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useSettings } from '../App';
import { ChapterIntro } from '../course/ChapterIntro';
import { chapterById, CHAPTERS, type Chapter } from '../course/chapters';
import { chapterRound } from '../course/round';
import { chapterTag } from '../course/state';
import { LISTENING_EXERCISES } from '../data/listening';
import { READING_TEXTS } from '../data/reading';
import { useEnglishVoice } from '../hooks/useEnglishVoice';
import { useKeyboard } from '../hooks/useKeyboard';
import { countLabel } from '../kit';
import { enterFocusMode } from '../lib/activeSession';
import { appStore } from '../lib/appStore';
import { getTodaySummary } from '../progress';
import { celebrate, playComplete } from '../sounds';
import { mistakeKeyOf, mistakeRound } from '../tasks/mistakes';
import { mixRound } from '../tasks/mix';
import { ReadingRun } from '../tasks/ReadingRun';
import { RecordingRun } from '../tasks/RecordingRun';
import { Fixes, TaskRun } from '../tasks/TaskRun';
import type { Entry, Level } from '../tasks/types';
import type { Answered } from '../tasks/useSession';
import type { ListeningExercise, ReadingText, UserSettings, VocabWord } from '../types';
import { Icon } from '../ui/icons';
import { Box } from '../ui/marks';
import { Kbd, useFocusOnMount } from '../ui/ui';
import { percentOf } from '../utils';
import { CardRun, WordTable } from '../vocab/CardRun';
import { dealCards, type Deal } from '../vocab/deck';
import { Sorter } from '../vocab/Sorter';
import type { Tally } from '../vocab/useCards';
import { finishStep, openLesson, waitingMistakes, type Lesson } from './lesson';
import { LessonSheet } from './LessonSheet';
import { SORT_PAGES, type Result, type Step } from './plan';

type Maker = Pick<Entry, 'make'>;
/** A step with everything it needs, ready to start. */
type Work =
  | { kind: 'sort' }
  | { kind: 'words'; deal: Deal }
  | { kind: 'mistakes'; entries: Maker[] }
  | { kind: 'chapter'; chapter: Chapter; intro: boolean; entries: Entry[] }
  | { kind: 'reading'; text: ReadingText }
  | { kind: 'listening'; ex: ListeningExercise }
  | { kind: 'mix'; entries: Entry[] };

/** Which exercises suit the mix on each level. */
const MIXED: Record<Level, readonly Level[]> = { A1: ['A1', 'A2'], A2: ['A1', 'A2', 'B1'], B1: ['A2', 'B1'] };

/** null = nothing to do in this step any more. */
async function prepare(step: Step, lesson: Lesson, settings: UserSettings): Promise<Work | null> {
  switch (step.kind) {
    case 'sort':
      return { kind: 'sort' };
    case 'words': {
      const deal = await dealCards(settings, { maxDue: step.count, maxFresh: step.fresh });
      return deal.cards.length ? { kind: 'words', deal } : null;
    }
    case 'mistakes': {
      const entries = await mistakeRound(await waitingMistakes(), step.count);
      return entries.length ? { kind: 'mistakes', entries } : null;
    }
    case 'chapter':
    case 'second': {
      const chapter = chapterById(step.ref!) ?? CHAPTERS[0];
      const first = lesson.steps.some((s) => s.kind === 'sort');
      return { kind: 'chapter', chapter, intro: true, entries: await chapterRound(chapter, step.count, first) };
    }
    case 'reading':
      return { kind: 'reading', text: READING_TEXTS.find((t) => t.id === step.ref) ?? READING_TEXTS[0] };
    case 'listening':
      return { kind: 'listening', ex: LISTENING_EXERCISES.find((x) => x.id === step.ref) ?? LISTENING_EXERCISES[0] };
    case 'mix':
      return { kind: 'mix', entries: await mixRound({ count: step.count, levels: MIXED[lesson.level] }) };
  }
}

type Stage = { kind: 'work'; no: number; step: Step; work: Work } | { kind: 'between'; last: Step } | { kind: 'end'; last?: Step };

const resultOf = (answers: readonly Answered[]): Result => ({ right: answers.filter((a) => a.outcome.correct).length, total: answers.length });

/** The daily lesson from the first step to the summary, without returning to the home screen. */
export default function LessonRun() {
  const { settings } = useSettings();
  const voice = useEnglishVoice() !== 'no';
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [stage, setStage] = useState<Stage | null>(null);
  const [answers, setAnswers] = useState<Answered[]>([]);
  const [words, setWords] = useState<{ learned: VocabWord[]; hard: VocabWord[] }>({ learned: [], hard: [] });
  const no = useRef(0);
  const closing = useRef(false);

  useEffect(() => enterFocusMode(), []);

  const begin = useCallback(
    async (l: Lesson, wanted?: Step) => {
      let now = l;
      for (let step = wanted ?? now.steps.find((s) => !s.done); step; step = now.steps.find((s) => !s.done)) {
        const work = await prepare(step, now, settings);
        if (work) {
          closing.current = false;
          no.current += 1;
          setLesson(now);
          setStage({ kind: 'work', no: no.current, step, work });
          window.scrollTo({ top: 0 });
          return;
        }
        now = await finishStep(now, step, { right: 0, total: 0 });
      }
      setLesson(now);
      setStage({ kind: 'end' });
    },
    [settings],
  );

  const opened = useRef(false);
  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    void openLesson(settings, voice).then((l) => begin(l, l.steps.find((s) => s.kind === params.get('krok') && !s.done)));
  }, [begin, params, settings, voice]);

  async function close(step: Step, result: Result) {
    if (!lesson || closing.current) return;
    closing.current = true;
    const after = await finishStep(lesson, step, result);
    const last = after.steps.find((s) => s.kind === step.kind);
    setLesson(after);
    if (after.finished) celebrate();
    else playComplete(result.total ? result.right / result.total : 1);
    setStage(after.finished ? { kind: 'end', last } : { kind: 'between', last: last! });
    window.scrollTo({ top: 0 });
  }

  const exit = () => navigate('/');
  if (!lesson || !stage) return null;

  if (stage.kind === 'between') {
    return <Between lesson={lesson} last={stage.last} onNext={() => void begin(lesson)} onExit={exit} />;
  }
  if (stage.kind === 'end') {
    return <End lesson={lesson} last={stage.last} answers={answers} words={words} onExit={exit} />;
  }

  const { step, work, no: key } = stage;
  const tasks = (list: Answered[]) => {
    setAnswers((a) => [...a, ...list]);
    void close(step, resultOf(list));
  };
  const common = { onExit: exit, onDone: tasks, lastLabel: 'Dál' };
  const session = { quiet: true, tags: ['lesson'] };

  switch (work.kind) {
    case 'sort':
      return <Sorter key={key} pages={SORT_PAGES} onExit={(known) => void close(step, { right: known, total: known })} />;
    case 'words': {
      const done = (t: Tally) => {
        setWords((w) => ({ learned: [...w.learned, ...t.learned], hard: [...w.hard, ...t.hard] }));
        void close(step, { right: t.right, total: t.answered });
      };
      return <CardRun key={key} deal={work.deal} mode={appStore.get('vocabDirection')} title="Slovíčka" onExit={exit} onDone={done} />;
    }
    case 'mistakes':
      return <TaskRun key={key} {...common} entries={work.entries} module="mistakes" title="Opakování chyb" mixed session={{ ...session, mistakeKey: mistakeKeyOf }} />;
    case 'chapter':
      return (
        <ChapterRun
          key={key}
          chapter={work.chapter}
          entries={work.entries}
          onExit={exit}
          onDone={tasks}
          tags={session.tags}
        />
      );
    case 'reading':
      return <ReadingRun key={key} {...common} text={work.text} session={session} />;
    case 'listening':
      return <RecordingRun key={key} {...common} ex={work.ex} session={session} />;
    case 'mix':
      return <TaskRun key={key} {...common} entries={work.entries} module="mixed" title="Mix na závěr" mixed session={session} />;
  }
}

/** Explanation first, exercises after it. */
function ChapterRun({ chapter, entries, tags, onExit, onDone }: {
  chapter: Chapter;
  entries: readonly Entry[];
  tags?: string[];
  onExit: () => void;
  onDone: (answers: Answered[]) => void;
}) {
  const [ready, setReady] = useState(false);
  const start = () => {
    setReady(true);
    window.scrollTo({ top: 0 });
  };
  useKeyboard({ Enter: start, Escape: onExit }, !ready);
  if (ready) {
    return (
      <TaskRun
        entries={entries}
        module={chapter.module}
        title={chapter.name}
        session={{ quiet: true, tags: [...(tags ?? []), chapterTag(chapter.id)] }}
        onExit={onExit}
        onDone={onDone}
        lastLabel="Dál"
      />
    );
  }
  return (
    <div className="page">
      <div className="xbar">
        <button type="button" className="xbar__exit" onClick={onExit} aria-label="Ukončit" title="Ukončit (Esc)"><Icon name="close" /></button>
        <span className="xbar__title">Gramatika krok za krokem</span>
      </div>
      <ChapterIntro chapter={chapter} no={CHAPTERS.indexOf(chapter) + 1}>
        <div className="task__do">
          <button type="button" className="btn btn--go btn--big" onClick={start}>
            Zkusit {countLabel(entries.length, 'úlohu', 'úlohy', 'úloh')} <Kbd>↵</Kbd>
          </button>
        </div>
      </ChapterIntro>
    </div>
  );
}

function LessonBar({ lesson, onExit }: { lesson: Lesson; onExit: () => void }) {
  const done = lesson.steps.filter((s) => s.done).length;
  return (
    <div className="xbar">
      <button type="button" className="xbar__exit" onClick={onExit} aria-label="Zavřít" title="Zavřít (Esc)"><Icon name="close" /></button>
      <span className="xbar__title">Dnešní lekce</span>
      <div className="xbar__track" aria-hidden="true">
        {lesson.steps.map((s, i) => <Box key={s.kind} small seed={i} state={s.done ? 'crossed' : 'ghost'} />)}
      </div>
      <span className="xbar__count">{done} / {lesson.steps.length}</span>
    </div>
  );
}

function Between({ lesson, last, onNext, onExit }: { lesson: Lesson; last: Step; onNext: () => void; onExit: () => void }) {
  const head = useRef<HTMLHeadingElement>(null);
  useFocusOnMount(head);
  useKeyboard({ Enter: onNext, ' ': onNext, Escape: onExit });
  const next = lesson.steps.find((s) => !s.done);
  return (
    <div className="page">
      <LessonBar lesson={lesson} onExit={onExit} />
      <h1 ref={head} tabIndex={-1} className="page__title outline-none">{last.name}: hotovo</h1>
      <p className="page__sub">{summary(last)}</p>
      <div className="sheet mt-3">
        <LessonSheet lesson={lesson} drawn={last.kind} />
        <div className="drill__go grid gap-2 sm:flex">
          <button type="button" className="btn btn--go btn--big sm:flex-1" onClick={onNext}>
            Dál: {next?.name} <Kbd>↵</Kbd>
          </button>
          <button type="button" className="btn btn--plain" onClick={onExit}>Pro dnešek stačí</button>
        </div>
      </div>
    </div>
  );
}

/** One line under the heading; kind also when it did not go well. */
function summary(step: Step): string {
  const r = step.done;
  if (!r || r.total === 0) return step.kind === 'sort' ? 'Dál se budou učit jen slova, která nemáš odškrtnutá.' : 'Tady už dnes nic nečekalo.';
  if (step.kind === 'sort') return `Už umíš ${countLabel(r.right, 'slovo', 'slova', 'slov')}. Učit se budeš jen ta ostatní.`;
  const share = r.right / r.total;
  const count = `${r.right} z ${r.total} správně.`;
  if (share === 1) return `${count} Bez jediné chyby.`;
  if (share >= 0.8) return `${count} Výborně.`;
  if (share >= 0.5) return `${count} Co nevyšlo, se ti ještě připomene.`;
  return `${count} Tohle je těžké, ještě se k tomu vrátíme.`;
}

function End({ lesson, last, answers, words, onExit }: { lesson: Lesson; last?: Step; answers: Answered[]; words: { learned: VocabWord[]; hard: VocabWord[] }; onExit: () => void }) {
  const head = useRef<HTMLHeadingElement>(null);
  useFocusOnMount(head);
  useKeyboard({ Enter: onExit, Escape: onExit });
  const [streak, setStreak] = useState(0);
  useEffect(() => void getTodaySummary().then((t) => setStreak(t.streak)), []);
  const total = lesson.steps.reduce<Result>((n, s) => (s.kind === 'sort' || !s.done ? n : { right: n.right + s.done.right, total: n.total + s.done.total }), { right: 0, total: 0 });
  const parts = [
    total.total > 0 && `${countLabel(total.total, 'odpověď', 'odpovědi', 'odpovědí')}, ${percentOf(total.right, total.total)} % správně`,
    streak > 1 && `${countLabel(streak, 'den', 'dny', 'dní')} v řadě`,
  ].filter(Boolean);
  return (
    <div className="page">
      <LessonBar lesson={lesson} onExit={onExit} />
      <h1 ref={head} tabIndex={-1} className="page__title outline-none">Dnešní lekce je hotová</h1>
      <p className="page__sub">{parts.join(' · ') || 'Zítra bude připravená další.'}</p>
      <div className="sheet mt-3">
        <LessonSheet lesson={lesson} drawn={last?.kind} />
        <div className="drill__go">
          <button type="button" className="btn btn--go btn--big w-full" onClick={onExit}>Hotovo <Kbd>↵</Kbd></button>
        </div>
      </div>
      <WordTable title="Dnes nově" words={words.learned} note="zítra se připomenou" />
      <WordTable title="Slova, která dělala potíže" words={words.hard.filter((w) => !words.learned.includes(w))} />
      <Fixes answers={answers} />
    </div>
  );
}
