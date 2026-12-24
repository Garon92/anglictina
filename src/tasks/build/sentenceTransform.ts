import { SENTENCE_TRANSFORMS, TRANSFORM_CATEGORIES, type SentenceTransformExercise } from '../../data/sentenceTransform';
import { canonicalForms, isAnswerCorrect, normalizeAnswer, primaryAnswer } from '../../lib/answer';
import { fillGaps, splitGaps } from '../text';
import type { Source, Task } from '../types';
import { levelFilter, topicOptions } from './options';

/** `alternatives` in the data are gap texts or whole sentences; a whole sentence keeps the text around the gap. */
function acceptTransform(ex: SentenceTransformExercise): { gaps: string[]; whole: string[] } {
  const [before = '', after = ''] = splitGaps(ex.prompt).map(normalizeAnswer);
  const isWhole = (alt: string) => {
    const n = normalizeAnswer(alt);
    return before ? n.startsWith(`${before} `) : after ? n.endsWith(` ${after}`) : false;
  };
  const alts = ex.alternatives ?? [];
  const gaps = alts.filter((a) => !isWhole(a));
  const whole = [...alts.filter(isWhole), ...[ex.gapAnswer, ...gaps].map((g) => fillGaps(ex.prompt, [g]))];
  return { gaps, whole: [...new Set(whole)].filter((w) => w !== ex.answer) };
}

/** "won't" counts as used in "will not" too. */
function usesWord(user: string, word: string): boolean {
  const words = (s: string) => ` ${s.replace(/[^a-z0-9']+/g, ' ')} `;
  const forms = [normalizeAnswer(user), ...canonicalForms(user)].map(words);
  return [normalizeAnswer(word), ...canonicalForms(word)].some((w) => forms.some((f) => f.includes(words(w))));
}

function make(ex: SentenceTransformExercise): Task {
  const { gaps, whole } = acceptTransform(ex);
  return {
    kind: 'text',
    form: 'gap',
    id: ex.id,
    module: 'sentence_transform',
    category: ex.category,
    level: ex.level,
    ask: 'Řekni totéž jinak. Použij slovo',
    given: ex.keyWord,
    source: ex.original,
    prompt: ex.prompt,
    lang: 'en',
    answer: ex.gapAnswer,
    accept: [...gaps, ex.answer, ...whole],
    check: (user) =>
      isAnswerCorrect(user, ex.gapAnswer, gaps) || isAnswerCorrect(user, ex.answer, whole) || isAnswerCorrect(fillGaps(ex.prompt, [user]), ex.answer, whole),
    remark: (user) => (usesWord(user, ex.keyWord) ? undefined : `Chybí v tom zadané slovo ${ex.keyWord}.`),
    hint: ex.hintCs,
    explanation: ex.hintCs,
    model: primaryAnswer(ex.answer),
    saved: { prompt: `${ex.original} → ${ex.prompt} (${ex.keyWord})` },
  };
}

export const source: Source = {
  module: 'sentence_transform',
  entries: SENTENCE_TRANSFORMS.map((ex) => ({ id: ex.id, level: ex.level, topic: ex.category, make: () => make(ex) })),
  filters: [
    { id: 'topic', label: 'Gramatika', all: 'Všechna', options: topicOptions(TRANSFORM_CATEGORIES, SENTENCE_TRANSFORMS.map((e) => e.category)) },
    levelFilter(SENTENCE_TRANSFORMS.map((e) => e.level)),
  ],
};
