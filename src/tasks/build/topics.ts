import { VOCAB_TOPICS, type TopicVocab } from '../../data/vocabTopics';
import { norm, shareSense } from '../text';
import type { Entry, Source, Task } from '../types';
import { distract } from './options';

type Word = TopicVocab['words'][number];

/** Id under which a topic word is kept among favourites (unchanged since the first version). */
export const topicWordId = (topic: TopicVocab, w: Word) => `topic_${topic.id}_${w.en}`;

function make(topic: TopicVocab, w: Word, toCzech: boolean): Task {
  const text = (x: Word) => (toCzech ? x.cs : x.en);
  const pool = topic.words.filter((x) => norm(x.en) !== norm(w.en) && !shareSense(x.cs, w.cs)).map(text);
  return {
    kind: 'choice',
    id: `${topicWordId(topic, w)}:${toCzech ? 'en-cs' : 'cs-en'}`,
    module: 'vocab_topics',
    category: topic.id,
    ask: toCzech ? 'Co znamená' : 'Jak se anglicky řekne',
    prompt: toCzech ? w.en : w.cs,
    lang: toCzech ? 'en' : 'cs',
    headword: true,
    ...distract(text(w), pool),
    optionsLang: toCzech ? 'cs' : 'en',
    explanation: `${w.en} = ${w.cs}`,
    model: w.example,
  };
}

const entries: Entry[] = VOCAB_TOPICS.flatMap((topic) =>
  topic.words.flatMap((w) => [
    { id: `${topicWordId(topic, w)}:en-cs`, topic: topic.id, mode: 'en-cs', make: () => make(topic, w, true) },
    { id: `${topicWordId(topic, w)}:cs-en`, topic: topic.id, mode: 'cs-en', make: () => make(topic, w, false) },
  ]),
);

export const source: Source = {
  module: 'vocab_topics',
  entries,
  filters: [
    { id: 'topic', label: 'Téma', all: 'Všechna témata', options: VOCAB_TOPICS.map((t) => ({ value: t.id, label: t.topicCs })) },
    {
      id: 'mode',
      label: 'Směr',
      options: [
        { value: 'en-cs', label: 'Do češtiny' },
        { value: 'cs-en', label: 'Do angličtiny' },
      ],
    },
  ],
};
