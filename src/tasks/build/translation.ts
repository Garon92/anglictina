import { GRAMMAR_FOCUS_LABELS, TRANSLATION_EXERCISES, type TranslationExercise } from '../../data/translations';
import { canonicalForms } from '../../lib/answer';
import type { Source, Task } from '../types';
import { levelFilter, topicOptions } from './options';

/** Whole words only, contractions written out, padded with spaces for searching. */
function wordForms(s: string): string[] {
  return canonicalForms(s).map((f) => ` ${f.replace(/[^\p{L}\p{N}' ]+/gu, ' ').replace(/\s+/g, ' ').trim()} `);
}

/** Key words of the model answer that are missing in the learner's sentence ("go" is not found in "ago"). */
function missingWords(user: string, keyWords: readonly string[]): string[] {
  const written = wordForms(user);
  return keyWords.filter((k) => {
    const key = wordForms(k)[0];
    return key.trim() !== '' && !written.some((f) => f.includes(key));
  });
}

function make(ex: TranslationExercise): Task {
  return {
    kind: 'text',
    form: 'sentence',
    id: ex.id,
    module: 'translation',
    category: ex.grammarFocus,
    level: ex.level,
    ask: 'Přelož do angličtiny.',
    prompt: ex.czech,
    lang: 'cs',
    answer: ex.english,
    accept: ex.alternatives,
    claim: true,
    hint: ex.hint,
    explanation: ex.hint,
    model: ex.english,
    remark: (user, correct) => {
      if (correct || !ex.keyWords.length) return undefined;
      const missing = missingWords(user, ex.keyWords);
      return missing.length === 0 ? 'Hlavní slova máš, liší se jen jejich pořadí nebo tvar.' : undefined;
    },
  };
}

export const source: Source = {
  module: 'translation',
  entries: TRANSLATION_EXERCISES.map((ex) => ({ id: ex.id, level: ex.level, topic: ex.grammarFocus, make: () => make(ex) })),
  filters: [
    { id: 'topic', label: 'Gramatika', all: 'Všechna', options: topicOptions(GRAMMAR_FOCUS_LABELS, TRANSLATION_EXERCISES.map((e) => e.grammarFocus)) },
    levelFilter(TRANSLATION_EXERCISES.map((e) => e.level)),
  ],
};
