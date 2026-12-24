import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { CONVERSATION_TOPICS, type ConversationTopic } from '../data/conversation';
import { useKeyboard } from '../hooks/useKeyboard';
import { useRecorder } from '../hooks/useRecorder';
import { useSpeaker } from '../hooks/useSpeaker';
import { countLabel } from '../kit';
import { appStore } from '../lib/appStore';
import { enterFocusMode } from '../lib/activeSession';
import { DictList, Examples } from '../reference/parts';
import { RunBar } from '../tasks/TaskRun';
import { Icon } from '../ui/icons';
import { Lookup } from '../ui/Lookup';
import { Fold, Label, PageHead, Row, Speak } from '../ui/ui';
import { shuffleArray } from '../utils';

const QUESTIONS = 5;
const SECONDS = 60;

export default function Conversation() {
  const [params] = useSearchParams();
  const topic = CONVERSATION_TOPICS.find((t) => t.id === params.get('t'));
  if (topic && params.get('mode') === 'practice') return <Practice key={topic.id} topic={topic} />;
  if (topic) return <Topic key={topic.id} topic={topic} />;
  return (
    <div className="page page--mid">
      <PageHead back="/practice" title="Ústní zkouška" sub={`${CONVERSATION_TOPICS.length} témat, která se u maturity opakují nejčastěji. Ke každému otázky, slova, hotové věty a ukázková odpověď.`} />
      <ul className="sheet rows rows--two">
        {CONVERSATION_TOPICS.map((t, i) => (
          <li key={t.id}>
            <Row to={`/conversation?t=${t.id}`} mark={{ text: String(i + 1) }} name={t.titleCs} desc={<span lang="en">{t.titleEn}</span>} meta={t.level} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function Topic({ topic }: { topic: ConversationTopic }) {
  const navigate = useNavigate();
  const { say } = useSpeaker();
  const words = useMemo(() => topic.keyVocabulary.map((w) => ({ id: `conv_${topic.id}_${w.en}`, en: w.en, cs: w.cs, fav: 'vocab' as const })), [topic]);
  return (
    <div className="page page--mid">
      <PageHead back="/conversation" backLabel="Všechna témata" title={topic.titleCs} sub={<><span lang="en">{topic.titleEn}</span>, {topic.level}</>} />
      <div className="drill">
        <div className="drill__start">
          <section className="sheet" aria-label="Zkouška nanečisto">
            <p className="p-3.5 pb-1">{topic.structureHintCs}</p>
            <div className="drill__go !border-t-0">
              <button type="button" className="btn btn--go btn--big w-full" onClick={() => void navigate(`/conversation?t=${topic.id}&mode=practice`)}>Zkusit odpovídat</button>
              <p className="note mt-2">{QUESTIONS} náhodných otázek, na každou minuta mluvení.</p>
            </div>
          </section>
        </div>
        <section className="drill__more">
          <Label>Na co se ptají</Label>
          <ul className="sheet dict">
            {topic.sampleQuestions.map((q) => (
              <li key={q}>
                <span className="dict__text" lang="en">{q}</span>
                <Speak onClick={() => say(q)} label={`Přehrát: ${q}`} />
              </li>
            ))}
          </ul>
          <Label>Slova k tématu</Label>
          <DictList entries={words} />
          <div className="sheet folds mt-4">
            <Fold title="Hotové věty">
              <Examples items={topic.usefulPhrases} />
            </Fold>
            <Fold title="Ukázková odpověď">
              <SampleAnswer topic={topic} />
              <button type="button" className="btn btn--small mt-3" onClick={() => say(topic.sampleAnswer)}>
                <Icon name="speak" />
                Přečíst nahlas
              </button>
            </Fold>
          </div>
        </section>
      </div>
    </div>
  );
}

function SampleAnswer({ topic }: { topic: ConversationTopic }) {
  return (
    <Lookup className="mt-1">
      <p className="text-[1.0625rem] leading-relaxed" lang="en">{highlight(topic.sampleAnswer, topic)}</p>
      <p className="note mt-2">Nerozumíš slovu? Klepni na něj.</p>
    </Lookup>
  );
}

/** Mark the topic words used in the sample answer. */
function highlight(text: string, topic: ConversationTopic) {
  const words = topic.keyVocabulary.map((w) => w.en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).sort((a, b) => b.length - a.length);
  return text.split(new RegExp(`\\b(${words.join('|')})\\b`, 'gi')).map((t, i) => (i % 2 ? <mark key={i} className="hl">{t}</mark> : t));
}

type Phase = 'think' | 'talk' | 'done';

/** The examiner asks, the learner talks for up to a minute; optionally recorded and played back. */
function Practice({ topic }: { topic: ConversationTopic }) {
  const navigate = useNavigate();
  const { say } = useSpeaker();
  const [questions] = useState(() => shuffleArray([...topic.sampleQuestions]).slice(0, QUESTIONS));
  const [at, setAt] = useState(0);
  const [phase, setPhase] = useState<Phase>('think');
  const [left, setLeft] = useState(SECONDS);
  const [record, setRecord] = useState(appStore.get('drills').conversation?.mode === 'record');
  const mic = useRecorder();
  const finished = at >= questions.length;
  const { stop } = mic;
  const audio = useRef<HTMLAudioElement>(null);

  useEffect(() => enterFocusMode(), []);
  useEffect(() => {
    if (!finished) say(questions[at]);
  }, [at, finished, questions, say]);
  useEffect(() => {
    if (phase !== 'talk') return;
    const end = Date.now() + SECONDS * 1000;
    const id = window.setInterval(() => {
      const rest = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(rest);
      if (rest > 0) return;
      stop();
      setPhase('done');
    }, 200);
    return () => window.clearInterval(id);
  }, [phase, stop]);

  const leave = () => void navigate(`/conversation?t=${topic.id}`, { replace: true });
  async function talk() {
    if (record) await mic.start();
    setLeft(SECONDS);
    setPhase('talk');
  }
  function end() {
    stop();
    setPhase('done');
  }
  function next() {
    mic.drop();
    setPhase('think');
    setAt(at + 1);
  }
  const main = phase === 'think' ? () => void talk() : phase === 'talk' ? end : next;
  useKeyboard({ Escape: leave, Enter: finished ? leave : main }, true, ['Escape']);

  if (finished) {
    return (
      <div className="page">
        <RunBar title={topic.titleCs} total={questions.length} at={questions.length - 1} answers={[]} onExit={leave} />
        <section className="sheet sheet--pad">
          <h1 className="page__title">Hotovo</h1>
          <p className="mt-1">Máš za sebou {countLabel(questions.length, 'odpověď', 'odpovědi', 'odpovědí')}. Teď si projdi ukázkovou odpověď a vypiš si z ní dvě věty, které příště použiješ.</p>
          <SampleAnswer topic={topic} />
          <div className="mt-4 flex gap-2">
            <button type="button" className="btn btn--go" onClick={leave}>Zpět k tématu</button>
          </div>
        </section>
      </div>
    );
  }
  return (
    <div className="page">
      <RunBar title={topic.titleCs} total={questions.length} at={at} answers={[]} onExit={leave} />
      <section className="sheet sheet--bleed task">
        <div className="task__ask">
          <span className="task__no">{at + 1}</span>
          <p>{phase === 'think' ? 'Rozmysli si odpověď.' : phase === 'talk' ? 'Mluv nahlas.' : 'Jak to šlo?'}</p>
        </div>
        <div className="flex items-start gap-1">
          <p className="task__prompt flex-1" lang="en">{questions[at]}</p>
          <Speak onClick={() => say(questions[at])} label="Přehrát otázku" />
        </div>
        {phase === 'talk' && (
          <div className="mt-4">
            <div className="dash__clock"><span style={{ width: `${(left / SECONDS) * 100}%` }} /></div>
            <p className="note mt-1.5 tabular-nums">{mic.denied && record ? 'Mikrofon není povolený, běží jen čas. ' : record ? 'Nahrává se. ' : ''}Zbývá {left} s</p>
          </div>
        )}
        {phase === 'done' && mic.url && <audio ref={audio} className="mt-4 w-full" controls src={mic.url} aria-label="Tvoje odpověď" />}
        {phase === 'done' && !mic.url && <p className="note mt-3">Když ti došla slova, podívej se na věty níž a zkus odpověď ještě jednou.</p>}
        <div className="task__do">
          {phase === 'think' && mic.supported && (
            <label className="check">
              <input
                type="checkbox"
                checked={record}
                onChange={(e) => {
                  setRecord(e.target.checked);
                  appStore.set('drills', { ...appStore.get('drills'), conversation: { mode: e.target.checked ? 'record' : undefined } });
                }}
              />
              Nahrát si to
            </label>
          )}
          {phase === 'done' && <button type="button" className="btn btn--plain" onClick={() => { mic.drop(); void talk(); }}>Ještě jednou</button>}
          <button type="button" className="btn btn--go btn--big" onClick={main}>
            {phase === 'think' ? 'Začít mluvit' : phase === 'talk' ? 'Hotovo' : at + 1 === questions.length ? 'Dokončit' : 'Další otázka'}
          </button>
        </div>
      </section>
      {phase !== 'talk' && (
        <>
          <Label>Tyhle věty můžou pomoct</Label>
          <div className="sheet px-3 py-2">
            <Examples items={topic.usefulPhrases.slice((at * 3) % topic.usefulPhrases.length).concat(topic.usefulPhrases).slice(0, 4)} />
          </div>
        </>
      )}
    </div>
  );
}
