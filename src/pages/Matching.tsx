import { useEffect, useMemo, useRef, useState } from 'react';
import { useKeyboard } from '../hooks/useKeyboard';
import { useSpeaker } from '../hooks/useSpeaker';
import { createStore, isDialogOpen } from '../kit';
import { appStore } from '../lib/appStore';
import { confirmLeave, enterFocusMode } from '../lib/activeSession';
import { playCorrect, playIncorrect, playTap } from '../sounds';
import { pairTask, type Pair } from '../tasks/build/pairs';
import { Result, RunBar } from '../tasks/TaskRun';
import { askedMeaning, shareSense } from '../tasks/text';
import { useSession } from '../tasks/useSession';
import { FormRow, Kbd, PageHead, Pick } from '../ui/ui';
import { shuffleArray } from '../utils';
import { usePools, type Pool } from '../vocab/pools';

const ROWS = 5;
const BOARDS = 4;
const MIN_WORDS = 10;
const LETTERS = ['a', 'b', 'c', 'd', 'e'];

const store = createStore('anglictina-pairs', { version: 1, defaults: { times: {} as Record<string, number> } });

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export default function Matching() {
  const pools = usePools(MIN_WORDS);
  const [chosen, setChosen] = useState(appStore.get('drills').matching?.topic ?? '');
  const [run, setRun] = useState(0);
  const [playing, setPlaying] = useState(false);

  if (!pools) return null;
  const pool = pools.find((p) => p.id === chosen) ?? pools[0];
  const start = () => {
    setRun(run + 1);
    setPlaying(true);
    window.scrollTo({ top: 0 });
  };
  if (playing) return <Game key={run} pool={pool} onExit={() => setPlaying(false)} onAgain={start} />;

  const best = store.get('times')[pool.id];
  return (
    <div className="page">
      <PageHead back="/practice" title="Dvojice" sub="Klepni na anglické slovo a potom na jeho překlad. Čtyři tabulky po pěti slovech." />
      <section className="drill__start sheet" aria-label="Nastavení">
        <div className="form">
          <FormRow label="Slova" wide>
            <Pick
              label="Slova"
              value={pool.id}
              options={pools.map((p) => ({ value: p.id as string, label: p.label }))}
              onChange={(v) => {
                setChosen(v);
                appStore.set('drills', { ...appStore.get('drills'), matching: { topic: v } });
              }}
            />
          </FormRow>
        </div>
        <div className="drill__go">
          <button type="button" className="btn btn--go btn--big w-full" onClick={start}>Začít</button>
          {best && <p className="note mt-2">Nejlepší čas s těmihle slovy: {clock(best)}</p>}
        </div>
      </section>
    </div>
  );
}

/** Boards of five words with clearly different meanings. */
function deal(pairs: readonly Pair[]): Pair[][] {
  const boards: Pair[][] = [];
  const rest = shuffleArray([...pairs]);
  while (boards.length < BOARDS && rest.length) {
    const board: Pair[] = [];
    for (let i = 0; i < rest.length && board.length < ROWS; ) {
      if (board.some((p) => shareSense(p.cs, rest[i].cs))) i++;
      else board.push(...rest.splice(i, 1));
    }
    if (board.length < 3) break;
    boards.push(board);
  }
  return boards;
}

type Side = 'en' | 'cs';

function Game({ pool, onExit, onAgain }: { pool: Pool; onExit: () => void; onAgain: () => void }) {
  const boards = useMemo(() => deal(pool.pairs).map((b) => ({ en: shuffleArray(b), cs: shuffleArray(b) })), [pool]);
  const total = boards.reduce((n, b) => n + b.en.length, 0);
  const [at, setAt] = useState(0);
  const [hold, setHold] = useState<{ side: Side; pair: Pair } | null>(null);
  const [matched, setMatched] = useState<ReadonlySet<Pair>>(new Set());
  const [wrong, setWrong] = useState<{ en: Pair; cs: Pair } | null>(null);
  const [result, setResult] = useState<{ time: number; best: number; isNew: boolean } | null>(null);
  const missed = useRef(new Set<Pair>());
  const time = useRef(0);
  const { say, on } = useSpeaker();
  const session = useSession('matching', { tags: [pool.id], mute: true });
  const board = boards[at];

  useEffect(() => (result ? undefined : enterFocusMode()), [result]);
  useEffect(() => {
    if (result) return;
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      if (!document.hidden && !isDialogOpen()) time.current += Math.min(now - last, 1000);
      last = now;
    }, 250);
    return () => window.clearInterval(id);
  }, [result]);

  async function finish() {
    await session.finish();
    const seconds = Math.round(time.current / 1000);
    const times = store.get('times');
    const prev = times[pool.id];
    const isNew = total === ROWS * BOARDS && (!prev || seconds < prev);
    if (isNew) store.set('times', { ...times, [pool.id]: seconds });
    setResult({ time: seconds, best: prev ?? seconds, isNew: isNew && !!prev });
    window.scrollTo({ top: 0 });
  }

  function tap(side: Side, pair: Pair) {
    if (!pair || matched.has(pair) || wrong || result) return;
    if (side === 'en' && on) say(pair.en);
    if (!hold || hold.side === side) {
      playTap();
      setHold(hold?.pair === pair ? null : { side, pair });
      return;
    }
    const en = side === 'en' ? pair : hold.pair;
    setHold(null);
    if (hold.pair !== pair) {
      playIncorrect();
      missed.current.add(en);
      setWrong({ en, cs: side === 'cs' ? pair : hold.pair });
      window.setTimeout(() => setWrong(null), 700);
      return;
    }
    playCorrect();
    const correct = !missed.current.has(pair);
    session.answer(pairTask(pair, 'en', pool.pairs), { correct, user: correct ? pair.cs : '' });
    const next = new Set(matched).add(pair);
    setMatched(next);
    if (board.en.every((p) => next.has(p))) {
      window.setTimeout(() => (at + 1 < boards.length ? setAt(at + 1) : void finish()), 450);
    }
  }

  async function exit() {
    if (await confirmLeave()) onExit();
  }
  useKeyboard(
    result
      ? { Escape: onExit }
      : {
          Escape: () => void exit(),
          ...Object.fromEntries(board.en.map((p, i) => [String(i + 1), () => tap('en', p)])),
          ...Object.fromEntries(board.cs.map((p, i) => [LETTERS[i], () => tap('cs', p)])),
        },
    true,
    ['Escape'],
  );

  if (result) {
    return (
      <Result
        answers={session.answers}
        title="Dvojice"
        headline={
          <>
            <b>{clock(result.time)}</b>
            <span className="ml-auto text-sm font-normal text-muted">{session.correct} z {total} napoprvé</span>
          </>
        }
        remark={result.isNew ? `Nový nejlepší čas. Předtím to bylo ${clock(result.best)}.` : result.time === result.best ? 'Čas je zapsaný, příště ho zkus překonat.' : `Tvůj nejlepší čas je ${clock(result.best)}.`}
        onExit={onExit}
        onAgain={onAgain}
        againLabel="Nová hra"
      />
    );
  }

  const cell = (side: Side, p: Pair, i: number) => {
    const state = matched.has(p) ? ' is-done' : wrong?.[side] === p ? ' is-wrong' : hold?.side === side && hold.pair === p ? ' is-held' : '';
    return (
      <button
        key={`${at}-${p.id}`}
        type="button"
        className={`match__cell${state}`}
        lang={side}
        aria-pressed={hold?.side === side && hold.pair === p}
        disabled={matched.has(p)}
        onClick={() => tap(side, p)}
      >
        <span>{side === 'en' ? p.en : askedMeaning(p.cs, p.en)}</span>
        <Kbd>{side === 'en' ? i + 1 : LETTERS[i].toUpperCase()}</Kbd>
      </button>
    );
  };
  return (
    <div className="page dash">
      <RunBar title="Dvojice" total={total} at={matched.size} answers={session.answers} onExit={() => void exit()} />
      <p className="sr-only" aria-live="polite">{wrong ? 'To k sobě nepatří.' : ''}</p>
      <div className="match">
        <div className="match__col">{board.en.map((p, i) => cell('en', p, i))}</div>
        <div className="match__col">{board.cs.map((p, i) => cell('cs', p, i))}</div>
      </div>
    </div>
  );
}
