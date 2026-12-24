import { useMemo } from 'react';
import type { ListeningExercise } from '../types';
import { MATURITA_TOPICS } from '../types';
import { Lookup } from '../ui/Lookup';
import { Label } from '../ui/ui';
import { listeningTask } from './build/listening';
import { Player, Transcript } from './Player';
import { SplitRun, type SplitRunProps } from './SplitRun';

export const LISTENING_BEST = 'listening:best';

export const topicName = (id: string) => MATURITA_TOPICS.find((t) => t.id === id)?.cs ?? id;

export function RecordingRun({ ex, session, ...rest }: { ex: ListeningExercise } & Pick<SplitRunProps, 'session' | 'onExit' | 'onAgain' | 'againLabel' | 'lastLabel' | 'onDone'>) {
  const tasks = useMemo(() => ex.questions.map((q) => listeningTask(ex, q, false)), [ex]);
  return (
    <SplitRun
      {...rest}
      id={ex.id}
      bestKey={LISTENING_BEST}
      module="listening"
      title={ex.title ?? topicName(ex.topic)}
      tasks={tasks}
      session={{ ...session, tags: [ex.type, ex.topic, ...(session?.tags ?? [])] }}
      after={
        <div className="page">
          <Label side={<span className="font-normal">klepni na slovo, které neznáš</span>}>Přepis nahrávky</Label>
          <Lookup className="sheet sheet--pad"><Transcript script={ex.script} /></Lookup>
        </div>
      }
    >
      <section className="reader sheet sheet--bleed" aria-label="Nahrávka">
        <Player script={ex.script} lead="Pusť si nahrávku, kolikrát chceš. Přepis uvidíš na konci." size="big" />
      </section>
    </SplitRun>
  );
}
