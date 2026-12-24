import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { ChapterIntro } from '../course/ChapterIntro';
import { chapterById, CHAPTERS, LEVEL_NAMES, type Chapter } from '../course/chapters';
import { chapterRound } from '../course/round';
import { chapterStates, chapterTag, learnerLevel, nextChapter, type ChapterState } from '../course/state';
import { getDrillSessions, getStats } from '../db';
import { TaskRun } from '../tasks/TaskRun';
import type { Entry, Level } from '../tasks/types';
import { Box } from '../ui/marks';
import { Back, Label, PageHead } from '../ui/ui';

const LEVELS: Level[] = ['A1', 'A2', 'B1'];
const COUNT = 12;

/** The whole course as three forms with twelve boxes; `?t=` opens one chapter. */
export default function Course() {
  const [params, setParams] = useSearchParams();
  const [states, setStates] = useState<ChapterState[] | null>(null);
  const [level, setLevel] = useState<Level>('A1');
  const refresh = useCallback(async () => {
    const [sessions, stats] = await Promise.all([getDrillSessions(), getStats()]);
    const s = chapterStates(sessions);
    setStates(s);
    setLevel(learnerLevel(s, stats));
  }, []);
  useEffect(() => void refresh(), [refresh]);

  const open = chapterById(params.get('t') ?? '');
  if (open) {
    return <OneChapter key={open.id} chapter={open} state={states?.find((s) => s.chapter === open)} onSaved={() => void refresh()} onBack={() => setParams({})} onNext={(id) => setParams({ t: id })} />;
  }
  if (!states) return null;
  const next = nextChapter(states, level).state;
  const done = states.filter((s) => s.done).length;
  return (
    <div className="page page--wide">
      <PageHead back="/practice" title="Gramatika krok za krokem" sub={`${CHAPTERS.length} kapitol, v denní lekci přijde na řadu vždycky jedna. ${done ? `Zvládnuto ${done}.` : 'Kapitola je zvládnutá, když máš 8\u00a0z\u00a010 správně.'}`} />
      <div className="columns3">
        {LEVELS.map((l) => (
          <section key={l} aria-labelledby={`l-${l}`}>
            <Label id={`l-${l}`} side={<span className="font-normal">{states.filter((s) => s.chapter.level === l && s.done).length} z 12</span>}>{l} · {LEVEL_NAMES[l]}</Label>
            <ol className="sheet rows">
              {states.filter((s) => s.chapter.level === l).map((s) => (
                <li key={s.chapter.id}>
                  <button type="button" className="row" onClick={() => setParams({ t: s.chapter.id })}>
                    <span className="row__mark">
                      <Box seed={s.no} state={s.done ? 'crossed' : s === next ? 'now' : 'empty'} label={s.done ? 'zvládnuto' : undefined} />
                    </span>
                    <span className="row__text"><span className="row__name">{s.chapter.name}</span></span>
                    {s.total > 0 && <span className="row__meta">{s.right} z {s.total}</span>}
                  </button>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </div>
  );
}

function OneChapter({ chapter, state, onSaved, onBack, onNext }: { chapter: Chapter; state?: ChapterState; onSaved: () => void; onBack: () => void; onNext: (id: string) => void }) {
  const no = CHAPTERS.indexOf(chapter) + 1;
  const [round, setRound] = useState<{ no: number; entries: Entry[] } | null>(null);
  const busy = useRef(false);

  async function start() {
    if (busy.current) return;
    busy.current = true;
    const entries = await chapterRound(chapter, COUNT);
    setRound((r) => ({ no: (r?.no ?? 0) + 1, entries }));
    busy.current = false;
    window.scrollTo({ top: 0 });
  }

  if (round) {
    return (
      <TaskRun
        key={round.no}
        entries={round.entries}
        module={chapter.module}
        title={chapter.name}
        session={{ tags: [chapterTag(chapter.id)], onSaved }}
        advice="Vysvětlení ke kapitole je o stránku zpátky, stačí dát Hotovo."
        onExit={() => { setRound(null); window.scrollTo({ top: 0 }); }}
        onAgain={() => void start()}
      />
    );
  }
  const after = CHAPTERS[no];
  return (
    <div className="page">
      <Back label="Všechny kapitoly" onClick={onBack} />
      <ChapterIntro chapter={chapter} no={no}>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button type="button" className="btn btn--go btn--big" onClick={() => void start()}>Procvičit</button>
          {after && <button type="button" className="btn btn--plain" onClick={() => onNext(after.id)}>Další kapitola</button>}
          {state && state.total > 0 && <span className="note ml-auto">{state.done ? 'zvládnuto, ' : ''}naposledy {state.right} z {state.total}</span>}
        </div>
      </ChapterIntro>
    </div>
  );
}
