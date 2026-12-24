import { useEffect, useRef, useState } from 'react';
import { kvDelete, kvGet, kvSet } from '../db';
import { sfx } from '../kit';
import { Label, PageHead, Row } from '../ui/ui';
import { clock } from './clock';
import { FULL_MINUTES, LISTENING_MINUTES, READING_MINUTES } from './structure';

interface TimerState {
  totalMs: number;
  deadline: number | null;
  /** Remaining ms while paused. */
  pausedMs: number | null;
  withListening: boolean;
}

const KEY = 'exam:timer';
const PRESETS = [
  { name: 'Celý test', desc: `${LISTENING_MINUTES} minut poslech, pak čtení a jazyk`, minutes: FULL_MINUTES, withListening: true },
  { name: 'Čtení a jazyk', desc: 'bez nahrávek', minutes: READING_MINUTES, withListening: false },
  { name: 'Jen poslech', desc: 'nahrávky si pustíš zvlášť', minutes: LISTENING_MINUTES, withListening: false },
];

/** Keeps the screen on while the clock runs. */
function useWakeLock(on: boolean) {
  useEffect(() => {
    if (!on || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let alive = true;
    const ask = () => {
      if (document.visibilityState !== 'visible') return;
      navigator.wakeLock.request('screen').then((l) => {
        if (alive) lock = l;
        else void l.release();
      }, () => {});
    };
    ask();
    document.addEventListener('visibilitychange', ask); // the lock is lost whenever the page hides
    return () => {
      alive = false;
      document.removeEventListener('visibilitychange', ask);
      void lock?.release().catch(() => {});
    };
  }, [on]);
}

/** Countdown for a printed test. Runs by the clock on the wall, so it survives a reload or a locked screen. */
export default function ExamTimer() {
  const [state, setState] = useState<TimerState | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const said = useRef(new Set<string>());

  useEffect(() => void kvGet<TimerState>(KEY).then((s) => s && setState(s)).catch(() => {}), []);

  const running = !!state?.deadline;
  useEffect(() => {
    if (!running) return;
    const tick = () => setNow(Date.now());
    tick();
    const t = window.setInterval(tick, 500);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(t);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [running]);
  useWakeLock(running);

  const remaining = !state ? 0 : Math.max(0, state.deadline ? state.deadline - now : state.pausedMs ?? state.totalMs);
  const elapsed = state ? state.totalMs - remaining : 0;

  // A beep when the listening part ends, ten minutes before the end and at the end.
  useEffect(() => {
    if (!state || !running) return;
    const marks: [string, boolean][] = [
      ['listening', state.withListening && elapsed >= LISTENING_MINUTES * 60_000],
      ['ten', state.totalMs > 15 * 60_000 && remaining <= 10 * 60_000],
      ['end', remaining <= 0],
    ];
    for (const [k, hit] of marks) {
      if (!hit || said.current.has(k)) continue;
      said.current.add(k);
      if (k === 'end') sfx.win();
      else sfx.countdown();
    }
    if (remaining <= 0) keep({ ...state, deadline: null, pausedMs: 0 });
  }, [remaining, elapsed, running, state]);

  function keep(s: TimerState | null) {
    setState(s);
    void (s ? kvSet(KEY, s) : kvDelete(KEY));
  }
  function start(minutes: number, withListening: boolean) {
    said.current = new Set();
    setNow(Date.now());
    keep({ totalMs: minutes * 60_000, deadline: Date.now() + minutes * 60_000, pausedMs: null, withListening });
  }

  const listening = state?.withListening && elapsed < LISTENING_MINUTES * 60_000;
  return (
    <div className="page">
      <PageHead title="Časovač k testu" sub="K vytištěnému testu z minulých let. Běží dál, i když zhasneš displej." back="/exam" />
      {!state ? (
        <>
          <ul className="sheet rows">
            {PRESETS.map((p) => (
              <li key={p.name}><Row onClick={() => start(p.minutes, p.withListening)} mark={{ icon: 'timer' }} name={p.name} desc={p.desc} meta={`${p.minutes} min`} /></li>
            ))}
          </ul>
          <Label>Vlastní čas</Label>
          <form
            className="sheet sheet--pad flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const minutes = Number(new FormData(e.currentTarget).get('minutes'));
              if (minutes > 0) start(Math.min(240, minutes), false);
            }}
          >
            <input name="minutes" type="number" inputMode="numeric" min={1} max={240} defaultValue={30} className="field !w-24" aria-label="Počet minut" />
            <span>minut</span>
            <button type="submit" className="btn btn--go ml-auto">Spustit</button>
          </form>
        </>
      ) : (
        <section className="sheet countdown" aria-label="Odpočet">
          {state.withListening && remaining > 0 && <p className="note">{listening ? `Poslech, ještě asi ${Math.max(1, Math.ceil(LISTENING_MINUTES - elapsed / 60_000))} min` : 'Čtení a jazyk'}</p>}
          <p className={`countdown__time${remaining <= 5 * 60_000 ? ' is-last' : ''}`} role="timer">{clock(Math.ceil(remaining / 1000))}</p>
          <div className="countdown__track" aria-hidden="true">
            <i style={{ width: `${(elapsed / state.totalMs) * 100}%` }} />
            {state.withListening && <b style={{ left: `${((LISTENING_MINUTES * 60_000) / state.totalMs) * 100}%` }} />}
          </div>
          <p className="note">{remaining <= 0 ? 'Čas vypršel, odlož pero.' : running ? `Konec v ${new Date(now + remaining).toLocaleTimeString('cs-CZ', { hour: 'numeric', minute: '2-digit' })}` : 'Pozastaveno'}</p>
          <div className="task__do justify-center">
            {running ? (
              <button type="button" className="btn btn--big" onClick={() => keep({ ...state, deadline: null, pausedMs: remaining })}>Pozastavit</button>
            ) : (
              remaining > 0 && <button type="button" className="btn btn--go btn--big" onClick={() => { setNow(Date.now()); keep({ ...state, deadline: Date.now() + remaining, pausedMs: null }); }}>Pokračovat</button>
            )}
            <button type="button" className="btn btn--big" onClick={() => keep(null)}>Nastavit znovu</button>
          </div>
        </section>
      )}
    </div>
  );
}
