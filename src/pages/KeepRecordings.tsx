import { useEffect, useRef, useState } from 'react';
import { countLabel } from '../kit';
import { Row } from '../ui/ui';
import { isStored, lengthOf, loadRecordings, prepareRecordings, recordingOf, type Recorded } from '../voice';

/** Bytes per second of a recording. */
const DENSITY = 5700;

interface Shelf {
  keys: string[];
  megabytes: number;
}

/** Recordings of the tests and of the listening practice: the ones that cannot be done without. */
async function listeningShelf(): Promise<Shelf> {
  await loadRecordings();
  const [{ EXAM_SETS, recordingsOf }, { LISTENING_EXERCISES }] = await Promise.all([import('../exam/sets'), import('../data/listening')]);
  const scripts: Recorded[] = [...EXAM_SETS.flatMap((s) => ([1, 2, 3, 4] as const).flatMap((part) => recordingsOf(s, part))), ...LISTENING_EXERCISES.map((x): Recorded => [x.script])];
  const found = scripts.flatMap(([script = '', intro]) => {
    const key = recordingOf(script, intro);
    return key ? [{ key, seconds: lengthOf(script, intro) ?? 0 }] : [];
  });
  return { keys: found.map((x) => x.key), megabytes: (found.reduce((n, x) => n + x.seconds, 0) * DENSITY) / 1e6 };
}

/** Download the listening in advance, e.g. for a journey. */
export function KeepRecordings() {
  const [shelf, setShelf] = useState<Shelf | null>(null);
  const [have, setHave] = useState(0);
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle');
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    void listeningShelf().then((s) => {
      if (!alive.current) return;
      setShelf(s);
      setHave(s.keys.filter(isStored).length);
    });
    return () => {
      alive.current = false;
    };
  }, []);

  if (!('caches' in window) || !shelf?.keys.length) return null;
  const total = shelf.keys.length;
  const done = have >= total;

  async function get() {
    setState('busy');
    await prepareRecordings(shelf!.keys, {
      parallel: 4,
      onEach: (ok) => {
        if (ok) setHave((n) => n + 1);
        return alive.current;
      },
    });
    if (!alive.current) return;
    const now = shelf!.keys.filter(isStored).length;
    setHave(now);
    setState(now < total ? 'failed' : 'idle');
  }
  const size = Math.max(1, Math.round(shelf.megabytes * (1 - have / total)));
  const desc =
    state === 'busy' ? `staženo ${have} z ${total}`
    : done ? 'testy i cvičení hrají i bez internetu'
    : state === 'failed' ? `ještě ${size} MB chybí, zkus to znovu`
    : `${countLabel(total, 'nahrávka', 'nahrávky', 'nahrávek')}, asi ${size} MB, pro poslech bez internetu`;
  return (
    <ul className="sheet rows mt-2">
      <li>
        <Row
          onClick={() => state !== 'busy' && !done && void get()}
          mark={{ icon: done ? 'check' : 'ears' }}
          name={done ? 'Nahrávky k poslechu jsou stažené' : 'Stáhnout nahrávky k poslechu'}
          desc={desc}
        />
      </li>
    </ul>
  );
}
