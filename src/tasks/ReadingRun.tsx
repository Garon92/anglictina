import { useMemo } from 'react';
import type { ReadingText } from '../types';
import { readingTask } from './build/reading';
import { Readable } from './Readable';
import { SplitRun, type SplitRunProps } from './SplitRun';

export const READING_BEST = 'reading:best';

export function ReadingRun({ text, session, ...rest }: { text: ReadingText } & Pick<SplitRunProps, 'session' | 'onExit' | 'onAgain' | 'againLabel' | 'lastLabel' | 'onDone'>) {
  const tasks = useMemo(() => text.questions.map((q) => readingTask(text, q)), [text]);
  return (
    <SplitRun
      {...rest}
      id={text.id}
      bestKey={READING_BEST}
      module="reading"
      title={text.title}
      tasks={tasks}
      session={{ ...session, tags: [text.topic, text.id, ...(session?.tags ?? [])] }}
      readFirst
    >
      <article className="reader sheet sheet--bleed" aria-label="Text">
        <h1 className="reader__title" lang="en">{text.title}</h1>
        <Readable text={text.text} />
        <p className="note mt-3">Nerozumíš slovu? Klepni na něj.</p>
      </article>
    </SplitRun>
  );
}
