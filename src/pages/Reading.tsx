import { useMemo, useState } from 'react';
import { READING_TEXTS } from '../data/reading';
import { countLabel } from '../kit';
import { nextToTry, useBest, type Best } from '../tasks/best';
import { READING_BEST, ReadingRun } from '../tasks/ReadingRun';
import { topicName } from '../tasks/RecordingRun';
import type { ReadingText } from '../types';
import { MATURITA_TOPICS } from '../types';
import { Box } from '../ui/marks';
import { FormRow, Label, PageHead, Pick, Row } from '../ui/ui';

const LEVELS = [
  { id: 'A1', name: 'A1, nejlehčí' },
  { id: 'A2', name: 'A2' },
  { id: 'B1', name: 'B1, jako u maturity' },
];
const TOPICS = MATURITA_TOPICS.filter((t) => READING_TEXTS.some((x) => x.topic === t.id));
const words = (s: string) => s.trim().split(/\s+/).length;

export default function Reading() {
  const { best, refresh } = useBest(READING_BEST);
  const [level, setLevel] = useState('');
  const [topic, setTopic] = useState('');
  const [run, setRun] = useState<{ no: number; text: ReadingText } | null>(null);

  const list = useMemo(
    () => READING_TEXTS.filter((t) => (!level || t.level === level) && (!topic || t.topic === topic)).sort((a, b) => a.level.localeCompare(b.level)),
    [level, topic],
  );

  const open = (text?: ReadingText) => {
    if (!text) return;
    setRun({ no: (run?.no ?? 0) + 1, text });
    window.scrollTo({ top: 0 });
  };

  if (run) {
    return (
      <ReadingRun
        key={run.no}
        text={run.text}
        onExit={() => { setRun(null); refresh(); }}
        onAgain={() => open(nextToTry(list.filter((t) => t !== run.text), best) ?? run.text)}
        againLabel="Další text"
      />
    );
  }
  const read = list.filter((t) => best[t.id]).length;
  return (
    <div className="page page--wide">
      <PageHead back="/practice" title="Čtení" sub="Krátké texty s otázkami jako u maturity. Klepnutím na slovo uvidíš překlad." />
      <div className="drill">
        <section className="drill__start sheet" aria-label="Výběr textu">
          <div className="form">
            <FormRow label="Úroveň" wide>
              <Pick label="Úroveň" value={level} onChange={setLevel} options={[{ value: '', label: 'Všechny' }, ...LEVELS.map((l) => ({ value: l.id, label: l.id }))]} />
            </FormRow>
            <FormRow label="Téma" wide>
              <Pick label="Téma" value={topic} onChange={setTopic} options={[{ value: '', label: 'Všechna témata' }, ...TOPICS.map((t) => ({ value: t.id as string, label: t.cs }))]} />
            </FormRow>
          </div>
          <div className="drill__go">
            <button type="button" className="btn btn--go btn--big w-full" disabled={list.length === 0} onClick={() => open(nextToTry(list, best))}>
              {read < list.length ? 'Další nepřečtený' : 'Zopakovat nejslabší'}
            </button>
            <p className="note mt-2">Přečteno {read} z {list.length}</p>
          </div>
        </section>
        <section className="drill__more" aria-label="Texty">
          {list.length === 0 && <p className="sheet sheet--pad note">Na tohle téma v téhle úrovni text není.</p>}
          {LEVELS.map(({ id, name }) => {
            const texts = list.filter((t) => t.level === id);
            return texts.length > 0 && (
              <div key={id} className="group">
                <Label side={<span className="note font-normal">{countLabel(texts.length, 'text', 'texty', 'textů')}</span>}>{name}</Label>
                <ul className="sheet rows rows--two">
                  {texts.map((t) => (
                    <li key={t.id}>
                      <Row onClick={() => open(t)} name={t.title} nameLang="en" desc={`${topicName(t.topic)}, ${countLabel(words(t.text), 'slovo', 'slova', 'slov')}`} meta={<BestMark best={best[t.id]} />} />
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </section>
      </div>
    </div>
  );
}

/** "3 / 4" and a crossed box once the text has been done. */
export function BestMark({ best }: { best?: Best }) {
  if (!best) return <Box state="ghost" />;
  return (
    <span className="flex items-center gap-2">
      {best.correct < best.total && `${best.correct} / ${best.total}`}
      <Box state={best.correct === best.total ? 'right' : 'crossed'} label={`Nejlepší výsledek ${best.correct} z ${best.total}`} />
    </span>
  );
}
