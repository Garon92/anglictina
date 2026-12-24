import { LISTENING_EXERCISES } from '../../data/listening';
import { VOCABULARY } from '../../data/vocabulary';
import type { ListeningExercise, ListeningQuestion, VocabWord } from '../../types';
import type { Entry, Task } from '../types';

/** One question about a recording; `audio` is attached only when the question stands on its own. */
export function listeningTask(ex: ListeningExercise, q: ListeningQuestion, alone = true): Task {
  const base = {
    id: q.id,
    module: 'listening',
    category: ex.topic,
    level: ex.level,
    lang: 'en' as const,
    audio: alone ? ex.script : undefined,
  };
  if (q.type === 'fill') {
    return { ...base, kind: 'text', form: 'gap', ask: 'Doplň slovo, které slyšíš.', prompt: q.question, answer: q.answer ?? '', model: alone ? ex.script : undefined };
  }
  const dictation = ex.type === 'dictation';
  return {
    ...base,
    kind: 'choice',
    ask: dictation ? 'Poslouchej.' : 'Vyber odpověď podle nahrávky.',
    prompt: dictation ? 'Kterou větu slyšíš?' : q.question,
    lang: dictation ? 'cs' : 'en',
    options: q.options ?? [],
    right: q.answerIndex ?? 0,
    optionsLang: 'en',
    model: q.quote,
    saved: { context: dictation ? 'Kterou větu slyšíš?' : 'Otázka k nahrávce' },
  };
}

export function listeningTaskById(id: string): Task | undefined {
  if (id.startsWith('dict:')) {
    const word = VOCABULARY.find((w) => w.id === id.slice(5));
    return word && dictationTask(word);
  }
  for (const ex of LISTENING_EXERCISES) {
    const q = ex.questions.find((x) => x.id === id);
    if (q) return listeningTask(ex, q);
  }
}

/** Longer recordings with several questions, from the easiest. */
export const RECORDINGS = LISTENING_EXERCISES.filter((e) => e.type === 'comprehension').sort((a, b) => a.level.localeCompare(b.level));

/** Single sentences: recognise the sentence, fill in the word. */
export const SENTENCES: Entry[] = LISTENING_EXERCISES.filter((e) => e.type !== 'comprehension').flatMap((ex) =>
  ex.questions.map((q) => ({ id: q.id, level: ex.level, topic: ex.topic, mode: ex.type, make: () => listeningTask(ex, q) })),
);

/** Write down a sentence from the dictionary by ear. */
function dictationTask(word: VocabWord): Task {
  return {
    kind: 'text',
    form: 'sentence',
    id: `dict:${word.id}`,
    module: 'listening',
    category: 'dictation',
    ask: 'Napiš, co slyšíš.',
    prompt: '',
    lang: 'en',
    audio: word.example,
    answer: word.example,
    model: word.example,
    modelCs: word.exampleCs,
    claim: true,
    claimLabel: 'To byl jen překlep',
    saved: { prompt: `Diktát: ${word.exampleCs}` },
  };
}

const LEVELS = { 1: 'A1', 2: 'A2', 3: 'B1' } as const;

/** Short sentences only: what one can keep in mind. */
export const DICTATIONS: Entry[] = VOCABULARY.filter((w) => {
  const n = w.example.split(/\s+/).length;
  return n >= 4 && n <= 9 && !/[A-Z][a-z]+ [A-Z]|\d/.test(w.example);
}).map((w) => ({ id: `dict:${w.id}`, level: LEVELS[w.band], mode: 'write', make: () => dictationTask(w) }));
