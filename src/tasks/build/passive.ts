import { PASSIVE_EXERCISES, PASSIVE_TENSES, type PassiveExercise } from '../../data/passiveVoice';
import { primaryAnswer } from '../../lib/answer';
import { modelOf } from '../text';
import type { Source, Task } from '../types';
import { given, levelFilter, promptFor, topicOptions } from './options';

function make(ex: PassiveExercise): Task {
  const base = {
    id: ex.id,
    module: 'passive_voice',
    category: ex.tense,
    level: ex.level,
    lang: 'en' as const,
    explanation: ex.explanationCs,
  };
  if (ex.type === 'transform') {
    return {
      ...base,
      kind: 'text',
      form: 'sentence',
      ask: 'Přepiš větu do trpného rodu.',
      prompt: ex.activeSentence ?? ex.prompt.replace(/^[^:]*:\s*/, ''),
      answer: ex.answer,
      model: primaryAnswer(ex.answer),
      claim: true,
      saved: { prompt: ex.prompt },
    };
  }
  if (ex.type === 'mcq' && ex.options) {
    const prompt = promptFor(ex.prompt, ex.options);
    return { ...base, kind: 'choice', ask: 'Co patří do mezery?', prompt, ...given(ex.options, ex.answer), optionsLang: 'en', model: modelOf(prompt, ex.answer) };
  }
  return { ...base, kind: 'text', form: 'gap', ask: 'Doplň sloveso v trpném rodě.', prompt: ex.prompt, answer: ex.answer, model: modelOf(ex.prompt, ex.answer) };
}

export const source: Source = {
  module: 'passive_voice',
  entries: PASSIVE_EXERCISES.map((ex) => ({ id: ex.id, level: ex.level, topic: ex.tense, mode: ex.type, make: () => make(ex) })),
  filters: [
    { id: 'topic', label: 'Čas', all: 'Všechny časy', options: topicOptions(PASSIVE_TENSES, PASSIVE_EXERCISES.map((e) => e.tense)) },
    levelFilter(PASSIVE_EXERCISES.map((e) => e.level)),
  ],
};
