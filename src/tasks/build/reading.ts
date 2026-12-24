import { READING_TEXTS } from '../../data/reading';
import type { ReadingQuestion, ReadingText } from '../../types';
import type { ChoiceTask, Task } from '../types';

/** One question about a text. The order of the options stays as written (true / false / not stated). */
export function readingTask(text: ReadingText, q: ReadingQuestion): ChoiceTask {
  return {
    kind: 'choice',
    id: q.id,
    module: 'reading',
    category: text.topic,
    level: text.level,
    ask: q.type === 'mcq' ? 'Vyber odpověď podle textu.' : 'Je to podle textu pravda?',
    prompt: q.question,
    lang: 'en',
    options: q.options,
    right: q.answerIndex,
    optionsLang: 'en',
    saved: { context: `Otázka k textu „${text.title}“ (${text.level})` },
  };
}

/** A question that comes back among the mistakes brings its text along. */
export function readingTaskById(id: string): Task | undefined {
  for (const text of READING_TEXTS) {
    const q = text.questions.find((x) => x.id === id);
    if (q) return { ...readingTask(text, q), passage: { title: text.title, text: text.text } };
  }
}
