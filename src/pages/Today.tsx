import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useSettings } from '../App';
import { wordOfTheDay } from '../data/vocabulary';
import { getDrillSessions, getExamSessions, getStats, kvGet } from '../db';
import { LastTest } from '../exam/LastTest';
import { RUN_KEY } from '../exam/names';
import { testNudge } from '../exam/nudge';
import { useEnglishVoice } from '../hooks/useEnglishVoice';
import { useSpeaker } from '../hooks/useSpeaker';
import { countLabel, greeting } from '../kit';
import { addDays, DAY_NAMES_SHORT, dayKey, daysUntil, parseDayKey } from '../lib/dates';
import { useGreetingName } from '../lib/name';
import { minutesLeft, openLesson, type Lesson } from '../lesson/lesson';
import { LessonSheet } from '../lesson/LessonSheet';
import { SIZES, type Size } from '../lesson/plan';
import { cz } from '../lib/cz';
import { getTodaySummary } from '../progress';
import type { DrillSession, ExamSession } from '../types';
import { Box } from '../ui/marks';
import { Star } from '../ui/Star';
import { Label, PageHead, Row, Select, Speak } from '../ui/ui';

interface Around {
  week: { day: string; minutes: number }[];
  streak: number;
  /** Latest whole test, or at least its larger part. */
  exam?: ExamSession;
  running: boolean;
  tested: boolean;
}

/** Monday to Sunday of the week with the given day. */
function weekOf(today: string): string[] {
  const monday = addDays(today, -((parseDayKey(today).getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

const minutesOf = (sessions: DrillSession[], day: string) =>
  sessions.filter((s) => s.date === day && s.endedAt).reduce((n, s) => n + Math.max(0, (s.endedAt! - s.startedAt) / 60_000), 0);

async function look(): Promise<Around> {
  const days = weekOf(dayKey());
  const [today, sessions, exams, stats, run] = await Promise.all([getTodaySummary(), getDrillSessions(days[0]), getExamSessions(), getStats(), kvGet(RUN_KEY)]);
  const sorted = [...exams].sort((a, b) => b.startedAt - a.startedAt);
  return {
    week: days.map((day) => ({ day, minutes: minutesOf(sessions, day) })),
    streak: today.streak,
    exam: sorted.find((e) => e.mode === 'full') ?? sorted.find((e) => e.mode === 'reading' || e.mode === 'listening'),
    running: !!run,
    tested: !!stats.diagnosticScores?.length,
  };
}

export default function Today() {
  const { settings } = useSettings();
  const name = useGreetingName();
  const [around, setAround] = useState<Around | null>(null);
  useEffect(() => void look().then(setAround).catch(() => setAround({ week: weekOf(dayKey()).map((day) => ({ day, minutes: 0 })), streak: 0, running: false, tested: true })), []);

  const left = daysUntil(settings.examDate);
  const date = new Date().toLocaleDateString('cs-CZ', { weekday: 'long', day: 'numeric', month: 'long' });
  return (
    <div className="page page--wide">
      <PageHead
        title={greeting(name)}
        sub={
          <>
            {date.charAt(0).toUpperCase() + date.slice(1)}
            {settings.showCountdown && left >= 0 && (left === 0 ? ' · dnes je maturita, hodně štěstí' : ` · do maturity ${countLabel(left, 'den', 'dny', 'dní')}`)}
          </>
        }
      />
      <div className="today">
        <LessonCard />
        {around && (
          <div className="today__side">
            {around.running && (
              <div className="sheet sheet--now mb-4">
                <Row to="/exam/run" mark={{ icon: 'pause' }} name="Pokračovat v testu" desc="Rozdělaný test čeká a čas v něm stojí" />
              </div>
            )}
            <Week days={around.week} streak={around.streak} />
            <Exam last={around.exam} tested={around.tested} goal={settings.goalScore} nudge={testNudge({ today: dayKey(), left, lastWhole: around.exam?.mode === 'full' ? dayKey(new Date(around.exam.startedAt)) : undefined })} />
            <Word />
          </div>
        )}
      </div>
    </div>
  );
}

/* ─── Lesson ──────────────────────────────────────────────────────── */

function LessonCard() {
  const { settings } = useSettings();
  const voice = useEnglishVoice();
  const navigate = useNavigate();
  const [lesson, setLesson] = useState<Lesson | null>(null);

  useEffect(() => {
    let alive = true;
    void openLesson(settings, voice !== 'no').then((l) => alive && setLesson(l));
    return () => {
      alive = false;
    };
  }, [settings, voice]);

  const resize = (v: string) => void openLesson(settings, voice !== 'no', Number(v) as Size).then(setLesson);
  const left = lesson ? minutesLeft(lesson.steps) : 0;
  return (
    <section className="today__main" aria-labelledby="lesson">
      <Label
        id="lesson"
        side={
          lesson && !lesson.finished ? (
            <Select label="Kolik máš dnes času" value={String(lesson.size)} options={SIZES.map((n) => ({ value: String(n), label: `asi ${n} minut` }))} onChange={resize} />
          ) : undefined
        }
      >
        {lesson?.finished ? 'Dnešní lekce je hotová' : 'Dnešní lekce'}
      </Label>
      <div className="sheet today__sheet">
        {lesson && (
          <>
            <LessonSheet lesson={lesson} onPick={(s) => navigate(`/lekce?krok=${s.kind}`)} />
            {!lesson.finished && (
              <div className="drill__go">
                <Link to="/lekce" className="btn btn--go btn--big w-full">{lesson.started ? 'Pokračovat' : 'Začít lekci'}</Link>
                {lesson.started ? (
                  <p className="note mt-2">Zbývá asi {countLabel(left, 'minuta', 'minuty', 'minut')}.</p>
                ) : (
                  lesson.steps[0]?.kind === 'sort' && <p className="note mt-2">První lekce je kratší. Zítra se přidá opakování.</p>
                )}
              </div>
            )}
          </>
        )}
      </div>
      {lesson?.finished && (
        <>
          <Label>Chceš ještě?</Label>
          <ul className="sheet rows">
            <li><Row to="/course" mark={{ icon: 'order' }} name="Další kapitola" desc="gramatika krok za krokem" /></li>
            <li><Row to="/vocab" mark={{ icon: 'cards' }} name="Pár nových slov navíc" desc="kartičky" /></li>
            <li><Row to="/speed" mark={{ icon: 'timer' }} name="Rychlovka" desc="kolik slov poznáš za minutu" /></li>
          </ul>
        </>
      )}
    </section>
  );
}

/* ─── Week ────────────────────────────────────────────────────────── */

function Week({ days, streak }: { days: Around['week']; streak: number }) {
  const today = dayKey();
  const now = Math.round(days.find((d) => d.day === today)?.minutes ?? 0);
  return (
    <section aria-labelledby="week">
      <Label id="week" side={<span className="font-normal">{streak > 1 ? `${countLabel(streak, 'den', 'dny', 'dní')} v řadě` : now > 0 ? `dnes ${now} min` : ''}</span>}>Tento týden</Label>
      <ol className="sheet week">
        {days.map(({ day, minutes }, i) => {
          const done = minutes > 0;
          const m = Math.max(1, Math.round(minutes));
          const name = DAY_NAMES_SHORT[parseDayKey(day).getDay()];
          return (
            <li key={day} aria-current={day === today ? 'date' : undefined}>
              <span>{name}</span>
              <Box state={done ? 'crossed' : day === today ? 'now' : day > today ? 'ghost' : 'empty'} seed={i} label={`${name}: ${done ? `${m} min` : 'nic'}`} />
              <small aria-hidden="true">{done ? `${m} min` : '\u00a0'}</small>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/* ─── Mock exam ───────────────────────────────────────────────────── */

function Exam({ last, tested, goal, nudge }: { last?: ExamSession; tested: boolean; goal: number; nudge?: string }) {
  return (
    <section aria-labelledby="mock">
      <Label id="mock" side={last && <Link to="/exam">Všechny testy</Link>}>Maturita nanečisto</Label>
      {last ? (
        <LastTest attempt={last} goal={goal} nudge={nudge} />
      ) : (
        <ul className="sheet rows">
          {!tested && <li><Row to="/diagnostic" mark={{ icon: 'gauge' }} name="Test úrovně" desc="10 minut, ať ti lekce sednou" /></li>}
          <li><Row to="/exam" mark={{ icon: 'exam' }} name="Vyzkoušet didaktický test" desc="celý, nebo jen kousek" /></li>
        </ul>
      )}
    </section>
  );
}

/* ─── Word of the day ─────────────────────────────────────────────── */

function Word() {
  const { say } = useSpeaker();
  const w = useMemo(() => wordOfTheDay(), []);
  return (
    <section aria-labelledby="word">
      <Label id="word">Slovo dne</Label>
      <article className="sheet entry">
        <p className="entry__head">
          <span className="min-w-0 flex-1">
            <b lang="en">{w.en}</b> {w.cs}
          </span>
          <Speak onClick={() => say(w.en)} label={`Přehrát: ${w.en}`} />
          <Star item={{ id: w.id, type: 'vocab', text: w.en, translation: w.cs }} />
        </p>
        {w.example && (
          <p className="entry__ex">
            <span lang="en">{w.example}</span>
            {w.exampleCs && <span className="note block">{cz(w.exampleCs)}</span>}
          </p>
        )}
      </article>
    </section>
  );
}
