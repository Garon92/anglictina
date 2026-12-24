import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useSettings } from '../App';
import { getExamSessions } from '../db';
import { countLabel } from '../kit';
import { safeConfirm } from '../lib/confirm';
import { dayKey, daysUntil } from '../lib/dates';
import type { ExamSession } from '../types';
import { Icon } from '../ui/icons';
import { Label, PageHead, Row, Seg } from '../ui/ui';
import { formatDateShort } from '../utils';
import { attemptTitle, bestAttempts, passedAttempt, scoreText, skillsText } from './history';
import { LastTest } from './LastTest';
import { SET_NAMES } from './names';
import { testNudge } from './nudge';
import { clearRun, loadRun, partHistory, remainingTime, setTitle, trainingUrl, type ExamRun } from './run';
import { EXAM_SETS } from './sets';
import { filled } from './start';
import { MODE_LABELS, minutesForMode, PARTS, partInfo, partMax, partsForMode, type ExamMode } from './structure';

const OFFICIAL = 'https://maturita.cermat.gov.cz/menu/testy-a-zadani-z-predchozich-obdobi/anglicky-jazyk.html';
const SHOWN = 5;

type Scope = Exclude<ExamMode, 'part'>;
const SCOPES: { value: Scope; label: string }[] = [
  { value: 'full', label: 'Celý test' },
  { value: 'listening', label: 'Jen poslech' },
  { value: 'reading', label: 'Čtení a jazyk' },
];

export default function ExamHome() {
  const { settings } = useSettings();
  const [run, setRun] = useState<ExamRun | null>(null);
  /** Newest first. */
  const [attempts, setAttempts] = useState<ExamSession[] | null>(null);
  const [parts, setParts] = useState<Awaited<ReturnType<typeof partHistory>>>({});

  useEffect(() => {
    void loadRun().then((r) => setRun(r ?? null));
    void getExamSessions().then((all) => setAttempts(all.sort((a, b) => b.startedAt - a.startedAt))).catch(() => setAttempts([]));
    void partHistory().then(setParts).catch(() => {});
  }, []);

  if (!attempts) return null;
  const left = daysUntil(settings.examDate);
  const last = attempts.find((e) => e.mode === 'full');
  return (
    <div className="page page--wide">
      <PageHead
        title="Maturita nanečisto"
        sub={`Didaktický test má 64 úloh a 110 minut, ze 100 bodů jich stačí 44.${left > 0 ? ` Zbývá ${countLabel(left, 'den', 'dny', 'dní')}.` : ''}`}
      />
      {run && <Unfinished run={run} onDiscard={() => void clearRun().then(() => setRun(null))} />}
      <div className="mock">
        <Tests attempts={attempts} />
        <section className="mock__parts" aria-labelledby="parts">
          <Label id="parts" side={<span className="font-normal">bez časového limitu</span>}>Po částech</Label>
          <ul className="sheet rows">
            {PARTS.map((p) => {
              const h = parts[p.no];
              return (
                <li key={p.no}>
                  <Row
                    to={trainingUrl(p.no, h?.sets)}
                    mark={{ text: String(p.no) }}
                    name={p.title}
                    desc={p.kind}
                    meta={h ? <><span className={h.best >= 0.7 ? 'ok' : ''}>{Math.round(h.best * partMax(p.no))}</span> z {partMax(p.no)} b</> : `${partMax(p.no)} b`}
                  />
                </li>
              );
            })}
          </ul>
        </section>
        <div className="mock__rest">
          {last && (
            <section aria-labelledby="last">
              <Label id="last">Poslední celý test</Label>
              <LastTest attempt={last} goal={settings.goalScore} nudge={testNudge({ today: dayKey(), left, lastWhole: dayKey(new Date(last.startedAt)) })} />
            </section>
          )}
          {attempts.length > 0 && <History attempts={attempts} />}
          <section aria-labelledby="more">
            <Label id="more">K maturitě ještě patří</Label>
            <ul className="sheet rows">
              <li><Row to="/writing" mark={{ icon: 'letter' }} name="Písemná práce" desc="e-mail, dopis, vypravování" /></li>
              <li><Row to="/conversation" mark={{ icon: 'talk' }} name="Ústní zkouška" desc="témata, otázky a vzorové odpovědi" /></li>
              <li>
                <a href={OFFICIAL} target="_blank" rel="noopener noreferrer" className="row">
                  <span className="row__mark" aria-hidden="true"><Icon name="exam" /></span>
                  <span className="row__text">
                    <span className="row__name">Testy z minulých let</span>
                    <span className="row__desc">zadání, nahrávky a klíče od Cermatu</span>
                  </span>
                  <span className="row__meta" aria-hidden="true">↗</span>
                </a>
              </li>
              <li><Row to="/exam/timer" mark={{ icon: 'timer' }} name="Časovač" desc="k vytištěnému testu" /></li>
              <li><Row to="/diagnostic" mark={{ icon: 'gauge' }} name="Test úrovně" desc="A1, A2, nebo B1 za 10 minut" /></li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

function Tests({ attempts }: { attempts: ExamSession[] }) {
  const [scope, setScope] = useState<Scope>('full');
  const best = bestAttempts(attempts, scope);
  const next = EXAM_SETS.find((s) => !best.has(s.id))?.id;
  const tasks = partsForMode(scope).reduce((n, p) => n + partInfo(p).items, 0);
  const row = (id: string, mark: Parameters<typeof Row>[0]['mark'], name: string, desc: string) => {
    const b = best.get(id);
    return (
      <li key={id}>
        <Row
          to={`/exam/run?mode=${scope}&set=${id}`}
          mark={mark}
          name={name}
          desc={desc}
          meta={b ? <span className={b.passed ? 'ok' : ''}>{scoreText(b.attempt)}</span> : id === next ? <span className="mock__next">na řadě</span> : ''}
        />
      </li>
    );
  };
  return (
    <section className="mock__tests" aria-labelledby="tests">
      <Label id="tests" side={<span className="font-normal">{tasks} úloh, {minutesForMode(scope)} minut</span>}>Testy</Label>
      <div className="sheet">
        <div className="mock__scope"><Seg label="Rozsah testu" value={scope} options={SCOPES} onChange={setScope} /></div>
        <ul className="rows">
          {EXAM_SETS.map((s) => row(s.id, { text: SET_NAMES[s.id].slice(-1) }, s.title, s.descriptionCs))}
          {row('mix', { icon: 'mix' }, 'Mix', 'každá část z jiného testu')}
        </ul>
      </div>
    </section>
  );
}

function History({ attempts }: { attempts: ExamSession[] }) {
  const [all, setAll] = useState(false);
  const list = all ? attempts : attempts.slice(0, SHOWN);
  return (
    <section aria-labelledby="history">
      <Label id="history" side={attempts.length > SHOWN && <button type="button" className="linkbtn" onClick={() => setAll(!all)}>{all ? 'Jen poslední' : `Všech ${attempts.length}`}</button>}>Výsledky</Label>
      <ul className="sheet rows">
        {list.map((e) => (
          <li key={e.id}>
            <Row
              to={e.partPoints ? `/exam/history/${e.id}` : undefined}
              mark={{ icon: 'exam' }}
              name={attemptTitle(e)}
              desc={[formatDateShort(new Date(e.startedAt)), skillsText(e)].filter(Boolean).join(' · ')}
              meta={<span className={passedAttempt(e) ? 'ok' : ''}>{scoreText(e)}</span>}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Unfinished({ run, onDiscard }: { run: ExamRun; onDiscard: () => void }) {
  const { done, total } = filled(run);
  const ms = remainingTime(run);
  const what = run.mode === 'part' && run.part ? `${run.part}. část, ${setTitle(run)}` : `${setTitle(run)}, ${MODE_LABELS[run.mode].toLowerCase()}`;
  async function discard() {
    const ok = await safeConfirm({ title: 'Zahodit rozdělaný test?', message: 'Vyplněné odpovědi se smažou.', confirmLabel: 'Zahodit', cancelLabel: 'Nechat', danger: true });
    if (ok) onDiscard();
  }
  return (
    <section className="sheet sheet--now unfinished" aria-label="Rozdělaný test">
      <p>
        <b>Máš rozdělaný test.</b> {what}, vyplněno {done} z {total}
        {ms !== null && `, zbývá ${countLabel(Math.max(1, Math.round(ms / 60_000)), 'minuta', 'minuty', 'minut')}`}.
      </p>
      <Link to="/exam/run" className="btn btn--go">Pokračovat</Link>
      <button type="button" className="btn btn--plain btn--red" onClick={() => void discard()}>Zahodit</button>
    </section>
  );
}
