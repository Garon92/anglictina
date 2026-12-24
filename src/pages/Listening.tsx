import { useState } from 'react';
import { Link } from 'react-router';
import { useSettings } from '../App';
import { useSound } from '../hooks/useSound';
import { countLabel } from '../kit';
import { appStore } from '../lib/appStore';
import { DICTATIONS, RECORDINGS, SENTENCES } from '../tasks/build/listening';
import { nextToTry, useBest } from '../tasks/best';
import { clockAt } from '../tasks/Player';
import { LISTENING_BEST, RecordingRun, topicName } from '../tasks/RecordingRun';
import { getSeen, pickRound } from '../tasks/round';
import { TaskRun } from '../tasks/TaskRun';
import type { Entry } from '../tasks/types';
import type { ListeningExercise } from '../types';
import { FormRow, Label, PageHead, Pick, Row } from '../ui/ui';
import { lengthOf } from '../voice';
import { BestMark } from './Reading';

type Kind = 'recordings' | 'sentences' | 'write';
const KINDS: { value: Kind; label: string }[] = [
  { value: 'recordings', label: 'Nahrávky' },
  { value: 'sentences', label: 'Věty' },
  { value: 'write', label: 'Diktát' },
];
const LEVELS = ['A1', 'A2', 'B1'];
const ROUND = 10;

type Run = { no: number } & ({ ex: ListeningExercise } | { entries: Entry[] });

export default function Listening() {
  const last = appStore.get('drills').listening ?? {};
  const [kind, setKind] = useState<Kind>((KINDS.find((k) => k.value === last.mode)?.value) ?? 'recordings');
  const [level, setLevel] = useState(last.level ?? '');
  const [run, setRun] = useState<Run | null>(null);
  const { best, refresh } = useBest(LISTENING_BEST);
  const sound = useSound();
  const { ttsRate } = useSettings().settings;

  const byLevel = <T extends { level?: string }>(list: readonly T[]) => list.filter((x) => !level || x.level === level);
  const recordings = byLevel(RECORDINGS);
  const entries = byLevel(kind === 'write' ? DICTATIONS : SENTENCES);

  function remember(k: Kind, l: string) {
    setKind(k);
    setLevel(l);
    appStore.set('drills', { ...appStore.get('drills'), listening: { mode: k, level: l || undefined } });
  }
  /** Dialogue or not, what about, how long. */
  const about = ({ script, topic }: ListeningExercise) => {
    const length = lengthOf(script);
    return [/^\s*[MW]:/m.test(script) ? 'Rozhovor' : 'Vypravování', topicName(topic).toLowerCase(), ...(length ? [clockAt(length, ttsRate)] : [])].join(' · ');
  };
  const no = (run?.no ?? 0) + 1;
  const open = (ex?: ListeningExercise) => ex && setRun({ no, ex });
  async function start() {
    if (kind === 'recordings') return open(nextToTry(recordings, best));
    setRun({ no, entries: pickRound(entries, ROUND, await getSeen('listening')) });
  }
  const leave = () => {
    setRun(null);
    refresh();
    window.scrollTo({ top: 0 });
  };

  if (run && 'ex' in run) {
    return (
      <RecordingRun
        key={run.no}
        ex={run.ex}
        onExit={leave}
        onAgain={() => open(nextToTry(recordings.filter((x) => x !== run.ex), best) ?? run.ex)}
        againLabel="Další nahrávka"
      />
    );
  }
  if (run) {
    return <TaskRun key={run.no} entries={run.entries} module="listening" title={kind === 'write' ? 'Diktát' : 'Věty podle sluchu'} session={{ tags: [kind] }} onExit={leave} onAgain={() => void start()} />;
  }
  return (
    <div className="page page--mid">
      <PageHead back="/practice" title="Poslech" sub="Nahrávku si můžeš pustit, kolikrát chceš, i pomaleji." />
      <div className="drill">
        <section className="drill__start sheet" aria-label="Nastavení">
          <div className="form">
            <FormRow label="Cvičení" wide>
              <Pick label="Cvičení" value={kind} options={KINDS} onChange={(v) => remember(v, level)} />
            </FormRow>
            <FormRow label="Úroveň" wide>
              <Pick label="Úroveň" value={level} options={[{ value: '', label: 'Všechny' }, ...LEVELS.map((l) => ({ value: l, label: l }))]} onChange={(v) => remember(kind, v)} />
            </FormRow>
          </div>
          <div className="drill__go">
            <button type="button" className="btn btn--go btn--big w-full" disabled={(kind === 'recordings' ? recordings : entries).length === 0} onClick={() => void start()}>Začít</button>
            {sound === 'no' ? (
              <p className="note mt-2">Bez internetu se nahrávky nepustí. Místo nich uvidíš přepis.</p>
            ) : (
              <p className="note mt-2">Hlas a rychlost změníš v <Link to="/settings">nastavení</Link>.</p>
            )}
          </div>
        </section>
        <section className="drill__more" aria-labelledby="rec">
          {kind === 'recordings' ? (
            <>
              <Label id="rec">{countLabel(recordings.length, 'nahrávka', 'nahrávky', 'nahrávek')}</Label>
              <ul className="sheet rows">
                {recordings.map((ex) => (
                  <li key={ex.id}>
                    <Row
                      onClick={() => open(ex)}
                      mark={{ text: ex.level }}
                      name={ex.title}
                      nameLang="en"
                      desc={about(ex)}
                      meta={<BestMark best={best[ex.id]} />}
                    />
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <>
              <Label id="rec">Jak to funguje</Label>
              <div className="sheet sheet--pad prose">
                {kind === 'sentences' ? (
                  <p>Slyšíš krátkou větu. Vybereš, která to byla, nebo doplníš chybějící slovo. Kolo má {ROUND} úloh, na výběr je jich {entries.length}.</p>
                ) : (
                  <p>Slyšíš větu a celou ji napíšeš. Velká písmena a interpunkce se nehodnotí. Je to nejtěžší, ale taky nejúčinnější cvičení poslechu.</p>
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
