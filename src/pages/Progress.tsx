import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useSettings } from '../App';
import { LEVEL_NAMES } from '../course/chapters';
import { chapterStates, type ChapterState } from '../course/state';
import { DIAGNOSTIC_SCORING } from '../data/diagnostic';
import { currentStreak, getDrillSessions, getExamSessions, getStats } from '../db';
import { attemptTitle, scoreText } from '../exam/history';
import { Trend } from '../exam/Trend';
import { countLabel } from '../kit';
import { addDays, dayKey, parseDayKey } from '../lib/dates';
import { finishedLessons } from '../lesson/lesson';
import { milestones, type Milestone } from '../milestones';
import { MODULES, moduleMark, moduleTitle, sessionModule } from '../modules';
import { getMistakeSummary, type MistakeSummary } from '../progress';
import { getBest } from '../tasks/best';
import { READING_BEST } from '../tasks/ReadingRun';
import { LISTENING_BEST } from '../tasks/RecordingRun';
import type { DrillSession, ExamSession, UserStats } from '../types';
import { Box } from '../ui/marks';
import { Empty, Fold, Label, Meter, PageHead, Row } from '../ui/ui';
import { formatDateShort, formatMinutes, percentOf } from '../utils';
import { getDeckOverview, type DeckOverview } from '../vocab/deck';
import { Stages } from '../vocab/VocabPage';

interface Everything {
  stats: UserStats;
  sessions: DrillSession[];
  /** Newest first. */
  exams: ExamSession[];
  mistakes: MistakeSummary;
  states: ChapterState[];
  deck: DeckOverview;
  goals: Milestone[];
}

export default function Progress() {
  const { settings } = useSettings();
  const [all, setAll] = useState<Everything | null>(null);

  useEffect(() => {
    let alive = true;
    void (async () => {
      const [stats, sessions, exams, mistakes, deck, texts, recordings, lessons] = await Promise.all([
        getStats(), getDrillSessions(), getExamSessions(), getMistakeSummary(), getDeckOverview(settings), getBest(READING_BEST), getBest(LISTENING_BEST), finishedLessons(),
      ]);
      const states = chapterStates(sessions);
      const whole = exams.filter((e) => e.mode === 'full');
      const goals = milestones({
        lessons,
        bestStreak: stats.bestStreak,
        words: deck.young + deck.mature,
        chapters: states.filter((s) => s.done).length,
        texts: Object.keys(texts).length,
        recordings: Object.keys(recordings).length,
        fixed: mistakes.resolved,
        tests: whole.length,
        points: Math.max(0, ...whole.map((e) => percentOf(e.scoreTotal, e.maxScore || 1))),
        goal: settings.goalScore,
      });
      if (alive) setAll({ stats, sessions, exams: exams.sort((a, b) => b.startedAt - a.startedAt), mistakes, states, deck, goals });
    })();
    return () => {
      alive = false;
    };
  }, [settings]);

  if (!all) return null;
  const { stats, sessions, exams, states, deck } = all;
  const first = sessions.reduce((day, s) => (!day || s.date < day ? s.date : day), '');
  return (
    <div className="page page--wide">
      <PageHead title="Pokrok" sub={first ? `Od ${parseDayKey(first).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'long', year: 'numeric' })}` : undefined} />
      {!first && exams.length === 0 ? (
        <Empty title="Zatím je tu prázdno" action={<Link to="/" className="btn btn--go">Na dnešní lekci</Link>}>
          Po první lekci se tu začne ukazovat, co už umíš a co ještě zlobí.
        </Empty>
      ) : (
        <div className="progress">
          <div>
            <Figures stats={stats} sessions={sessions} deck={deck} />
            <Calendar sessions={sessions} />
            <Skills all={all} />
            {deck.seen > 0 && <Words deck={deck} />}
          </div>
          <div>
            <Chapters states={states} />
            <Tests exams={exams} goal={settings.goalScore} />
            <Goals list={all.goals} />
          </div>
          <Recent sessions={sessions} />
        </div>
      )}
    </div>
  );
}

function Figures({ stats, sessions, deck }: { stats: UserStats; sessions: DrillSession[]; deck: DeckOverview }) {
  const total = sessions.reduce((n, s) => n + s.totalItems, 0);
  const right = sessions.reduce((n, s) => n + s.correctItems, 0);
  const streak = currentStreak(stats);
  const cell = (value: string | number, label: string, more?: string) => (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
      {more && <dd className="note">{more}</dd>}
    </div>
  );
  return (
    <dl className="sheet figures">
      {cell(streak, 'dní v řadě', stats.bestStreak > streak ? `nejvíc ${stats.bestStreak}` : undefined)}
      {cell(stats.totalStudyMinutes < 600 ? formatMinutes(stats.totalStudyMinutes) : `${Math.round(stats.totalStudyMinutes / 60)} h`, 'celkem')}
      {cell(total.toLocaleString('cs-CZ'), 'odpovědí', total ? `${percentOf(right, total)} % správně` : undefined)}
      {cell((deck.young + deck.mature).toLocaleString('cs-CZ'), 'slov v paměti', deck.learning ? `${deck.learning} se učíš` : undefined)}
    </dl>
  );
}

/* ─── Calendar ────────────────────────────────────────────────────── */

const WEEKS = 26;

/** Weeks from the newest; those that do not fit wrap below and stay hidden. */
function Calendar({ sessions }: { sessions: DrillSession[] }) {
  const today = dayKey();
  const minutes = new Map<string, number>();
  for (const s of sessions) if (s.endedAt) minutes.set(s.date, (minutes.get(s.date) ?? 0) + (s.endedAt - s.startedAt) / 60_000);
  const monday = addDays(today, -((parseDayKey(today).getDay() + 6) % 7));
  const month = (day: string) => parseDayKey(day).toLocaleDateString('cs-CZ', { month: 'short' }).replace('.', '');
  return (
    <section aria-labelledby="cal">
      <Label id="cal" side={<span className="font-normal">{countLabel(minutes.size, 'den', 'dny', 'dní')} s angličtinou</span>}>Kalendář</Label>
      <div className="sheet calendar" role="img" aria-label={`Kalendář procvičování, celkem ${countLabel(minutes.size, 'den', 'dny', 'dní')}`}>
        <div className="calendar__days" aria-hidden="true">
          <small />
          {['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'].map((d) => <small key={d}>{d}</small>)}
        </div>
        <div className="calendar__weeks">
          {Array.from({ length: WEEKS }, (_, w) => {
            const days = Array.from({ length: 7 }, (_, d) => addDays(monday, d - w * 7));
            const start = days.find((d) => d.endsWith('-01'));
            return (
              <div key={w} className="calendar__week">
                <small>{start ? month(start) : ''}</small>
                {days.map((day, i) => {
                  const m = minutes.get(day);
                  return (
                    <span key={day} title={m === undefined ? undefined : `${formatDateShort(parseDayKey(day))} ${Math.max(1, Math.round(m))} min`}>
                      {day <= today && <Box small seed={w * 7 + i} state={m !== undefined ? 'crossed' : day === today ? 'now' : 'ghost'} />}
                    </span>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ─── Skills ──────────────────────────────────────────────────────── */

const RECENT = 100;
const SKILLS = [
  { id: 'listening', name: 'Poslech', to: '/listening', icon: 'ears' },
  { id: 'reading', name: 'Čtení', to: '/reading', icon: 'book' },
  { id: 'language', name: 'Slova a gramatika', to: '/practice', icon: 'practice' },
] as const;
const SKILL_OF = new Map(MODULES.map((m) => [m.id, m.examSkill]));

/** Success in the last answers, so that old beginnings do not drag it down. */
function lately(sessions: DrillSession[], fits: (s: DrillSession) => boolean) {
  let right = 0;
  let total = 0;
  for (const s of [...sessions].filter(fits).sort((a, b) => b.startedAt - a.startedAt)) {
    if (total >= RECENT) break;
    right += s.correctItems;
    total += s.totalItems;
  }
  return { total, share: percentOf(right, total) };
}

function Skills({ all: { sessions, mistakes, stats } }: { all: Everything }) {
  const weak = MODULES.filter((m) => m.tracked && m.examSkill)
    .map((m) => ({ m, ...lately(sessions, (s) => sessionModule(s) === m.id) }))
    .filter((x) => x.total >= 10 && x.share < 70)
    .sort((a, b) => a.share - b.share)
    .slice(0, 3);
  const level = stats.diagnosticScores?.slice(-1)[0];
  return (
    <>
      <section aria-labelledby="skills">
        <Label id="skills" side={<span className="font-normal">poslední odpovědi</span>}>Dovednosti</Label>
        <ul className="sheet rows">
          {SKILLS.map((k) => {
            const { total, share } = lately(sessions, (s) => SKILL_OF.get(sessionModule(s)) === k.id);
            return (
              <li key={k.id}>
                <Row to={k.to} mark={{ icon: k.icon }} name={k.name} desc={total ? <Meter value={share} max={100} label={k.name} /> : 'zatím nic'} meta={total ? `${share} %` : undefined} />
              </li>
            );
          })}
          <li><Row to="/diagnostic" mark={{ icon: 'gauge' }} name="Test úrovně" desc={level ? `naposledy ${formatDateShort(level.date)}` : 'zjisti, jestli jsi na A1, A2, nebo B1'} meta={level && <b>{DIAGNOSTIC_SCORING.getLevel(level.score)}</b>} /></li>
        </ul>
      </section>
      {(weak.length > 0 || mistakes.active > 0) && (
        <section aria-labelledby="weak">
          <Label id="weak">Na čem zapracovat</Label>
          <ul className="sheet rows">
            {weak.map(({ m, share }) => <li key={m.id}><Row to={m.path} mark={m.mark} name={moduleTitle(m.id)} desc={m.desc} meta={`${share} %`} /></li>)}
            {mistakes.active > 0 && (
              <li>
                <Row
                  to="/mistakes"
                  mark={{ icon: 'repeat' }}
                  name="Chyby k zopakování"
                  desc={mistakes.resolved ? `opraveno už ${mistakes.resolved}` : 'dvakrát správně a chyba zmizí'}
                  meta={String(mistakes.active)}
                />
              </li>
            )}
          </ul>
        </section>
      )}
    </>
  );
}

/* ─── Course and words ────────────────────────────────────────────── */

function Chapters({ states }: { states: ChapterState[] }) {
  const done = states.filter((s) => s.done).length;
  return (
    <section aria-labelledby="chapters">
      <Label id="chapters" side={<Link to="/course">{done} z {states.length} kapitol</Link>}>Gramatika krok za krokem</Label>
      <Link to="/course" className="sheet sheet--link grids">
        {(['A1', 'A2', 'B1'] as const).map((l) => (
          <span key={l} className="grids__row">
            <b>{l}</b>
            <span className="note">{LEVEL_NAMES[l]}</span>
            <span className="grids__boxes">
              {states.filter((s) => s.chapter.level === l).map((s) => (
                <span key={s.no} title={`${s.chapter.name}${s.total ? `: ${s.right} z ${s.total}` : ''}`}>
                  <Box small seed={s.no} state={s.done ? 'crossed' : s.lastDay ? 'empty' : 'ghost'} />
                </span>
              ))}
            </span>
          </span>
        ))}
      </Link>
    </section>
  );
}

function Words({ deck }: { deck: DeckOverview }) {
  return (
    <section aria-labelledby="words">
      <Label id="words" side={<Link to="/vocab">Kartičky</Link>}>Slovíčka</Label>
      <div className="sheet stages--alone"><Stages o={deck} /></div>
    </section>
  );
}

/* ─── Mock exams ──────────────────────────────────────────────────── */

function Tests({ exams, goal }: { exams: ExamSession[]; goal: number }) {
  const whole = exams.filter((e) => e.mode === 'full');
  return (
    <section aria-labelledby="tests">
      <Label id="tests" side={exams.length > 0 && <Link to="/exam">Maturita nanečisto</Link>}>Testy nanečisto</Label>
      <div className="sheet">
        {whole.length > 1 && <Trend tests={whole} goal={goal} />}
        <ul className="rows">
          {exams.slice(0, 5).map((e) => (
            <li key={e.id}>
              <Row
                to={e.partPoints ? `/exam/history/${e.id}` : undefined}
                mark={{ icon: 'exam' }}
                name={attemptTitle(e)}
                desc={formatDateShort(new Date(e.startedAt))}
                meta={scoreText(e)}
              />
            </li>
          ))}
          {exams.length === 0 && <li><Row to="/exam" mark={{ icon: 'exam' }} name="Vyzkoušet didaktický test" desc="celý, nebo jen kousek" /></li>}
        </ul>
      </div>
    </section>
  );
}

/* ─── Milestones ──────────────────────────────────────────────────── */

function Goals({ list }: { list: Milestone[] }) {
  return (
    <section aria-labelledby="goals">
      <Label id="goals">Milníky</Label>
      <ul className="sheet goals">
        {list.map((m) => (
          <li key={m.id}>
            <span>{m.name}</span>
            <span className="goals__boxes" aria-hidden="true">
              {m.steps.map((s, i) => <span key={s} title={String(s)}><Box small seed={i} state={m.value >= s ? 'crossed' : s === m.next ? 'empty' : 'ghost'} /></span>)}
            </span>
            <span className="goals__value">{m.done ? <b>{m.value}</b> : <><b>{m.value}</b> z {m.next}</>}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Recent({ sessions }: { sessions: DrillSession[] }) {
  const list = [...sessions].sort((a, b) => b.startedAt - a.startedAt).slice(0, 12);
  if (list.length === 0) return null;
  return (
    <div className="sheet folds mt-4">
      <Fold title="Poslední cvičení">
        <ul className="rows rows--two">
          {list.map((s) => {
            const id = sessionModule(s);
            return (
              <li key={s.id ?? s.startedAt}>
                <Row mark={moduleMark(id)} name={moduleTitle(id)} desc={formatDateShort(new Date(s.startedAt))} meta={`${s.correctItems} z ${s.totalItems}`} />
              </li>
            );
          })}
        </ul>
      </Fold>
    </div>
  );
}
