import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { VOCAB_TOPICS, type TopicVocab } from '../data/vocabTopics';
import { countLabel } from '../kit';
import { appStore } from '../lib/appStore';
import { DictList, Examples } from '../reference/parts';
import { topicWordId } from '../tasks/build/topics';
import { loadSource } from '../tasks/registry';
import { filterEntries, getSeen, pickRound, type Seen } from '../tasks/round';
import { TaskRun } from '../tasks/TaskRun';
import type { Entry } from '../tasks/types';
import { FormRow, Label, PageHead, Pick, Row } from '../ui/ui';

const COUNTS = [10, 20];

export default function VocabTopics() {
  const [params] = useSearchParams();
  const topic = VOCAB_TOPICS.find((t) => t.id === params.get('t'));
  const [seen, setSeen] = useState<Seen>({});
  const refresh = useCallback(() => void getSeen('vocab_topics').then(setSeen), []);
  useEffect(refresh, [refresh]);

  if (topic) return <Topic key={topic.id} topic={topic} seen={seen} refresh={refresh} />;
  return (
    <div className="page page--mid">
      <PageHead back="/practice" title="Slovíčka podle témat" sub="Dvacet témat k maturitě. V každém jsou slova s příklady, hotové věty a krátký kvíz." />
      <ul className="sheet rows rows--two">
        {VOCAB_TOPICS.map((t, i) => (
          <li key={t.id}>
            <Row to={`/vocab-topics?t=${t.id}`} mark={{ text: String(i + 1) }} name={t.topicCs} desc={<span lang="en">{t.topic}</span>} meta={progress(t, seen)} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Words tried at least once, in either direction. */
function progress(t: TopicVocab, seen: Seen): string {
  const done = t.words.filter((w) => seen[`${topicWordId(t, w)}:en-cs`] || seen[`${topicWordId(t, w)}:cs-en`]).length;
  return done ? `${done} / ${t.words.length}` : String(t.words.length);
}

function Topic({ topic, seen, refresh }: { topic: TopicVocab; seen: Seen; refresh: () => void }) {
  const last = appStore.get('drills').vocab_topics ?? {};
  const [mode, setMode] = useState(last.mode ?? 'en-cs');
  const [count, setCount] = useState(last.count ?? 10);
  const [run, setRun] = useState<{ no: number; entries: Entry[] } | null>(null);
  const entries = useMemo(
    () => topic.words.map((w) => ({ id: topicWordId(topic, w), en: w.en, cs: w.cs, example: w.example, fav: 'vocab' as const })),
    [topic],
  );

  function remember(m: string, n: number) {
    setMode(m);
    setCount(n);
    appStore.set('drills', { ...appStore.get('drills'), vocab_topics: { mode: m, count: n } });
  }
  async function start() {
    const source = await loadSource('vocab_topics');
    setRun({ no: (run?.no ?? 0) + 1, entries: pickRound(filterEntries(source, { topic: topic.id, mode }), count, await getSeen('vocab_topics')) });
    window.scrollTo({ top: 0 });
  }

  if (run) {
    return (
      <TaskRun
        key={run.no}
        entries={run.entries}
        module="vocab_topics"
        title={topic.topicCs}
        session={{ tags: [topic.id] }}
        onExit={() => { setRun(null); refresh(); }}
        onAgain={() => void start()}
      />
    );
  }
  const done = topic.words.filter((w) => seen[`${topicWordId(topic, w)}:${mode}`]).length;
  return (
    <div className="page page--mid">
      <PageHead back="/vocab-topics" backLabel="Všechna témata" title={topic.topicCs} sub={<span lang="en">{topic.topic}</span>} />
      <div className="drill">
        <section className="drill__start sheet" aria-label="Kvíz">
          <div className="form">
            <FormRow label="Směr" wide>
              <Pick label="Směr" value={mode} options={[{ value: 'en-cs', label: 'Do češtiny' }, { value: 'cs-en', label: 'Do angličtiny' }]} onChange={(m) => remember(m, count)} />
            </FormRow>
            <FormRow label="Počet slov" wide>
              <Pick label="Počet slov" value={String(count)} options={COUNTS.map((n) => ({ value: String(n), label: String(n) }))} onChange={(n) => remember(mode, Number(n))} />
            </FormRow>
          </div>
          <div className="drill__go">
            <button type="button" className="btn btn--go btn--big w-full" onClick={() => void start()}>Začít</button>
            <p className="note mt-2">{done ? `Zkoušeno ${done} z ${topic.words.length}` : countLabel(topic.words.length, 'slovo', 'slova', 'slov')}</p>
          </div>
        </section>
        <section className="drill__more">
          <Label>Slova</Label>
          <DictList entries={entries} />
          <Label>Hotové věty k ústní zkoušce</Label>
          <div className="sheet px-3 py-2">
            <Examples items={topic.usefulPhrases} />
          </div>
        </section>
      </div>
    </div>
  );
}
