import { ARTICLE_EXERCISES, ARTICLE_RULES, type ArticleExercise } from '../../data/articles';
import { countGaps, fillGaps } from '../text';
import type { Source, Task } from '../types';
import { levelFilter, topicOptions } from './options';

/** "–" stands for no article. */
export const ARTICLES = ['a', 'an', 'the', '–'];

function make(ex: ArticleExercise): Task {
  const answer = ex.gaps.slice(0, countGaps(ex.sentence)).map((g) => (g.answer === '-' ? '–' : g.answer));
  const base = {
    id: ex.id,
    module: 'articles',
    category: ex.rule,
    level: ex.level,
    prompt: ex.sentence,
    lang: 'en' as const,
    explanation: ex.explanationCs,
    model: capitalise(fillGaps(ex.sentence, answer)),
  };
  if (answer.length === 1) {
    return { ...base, kind: 'choice', ask: 'Který člen sem patří? „–“ znamená žádný.', options: ARTICLES, right: ARTICLES.indexOf(answer[0]), optionsLang: 'en' };
  }
  return { ...base, kind: 'gaps', ask: 'Doplň členy. „–“ znamená žádný.', variants: [answer], bank: ARTICLES };
}

/** Sentences may start with the gap: "the film…" → "The film…". */
function capitalise(s: string): string {
  return s.replace(/(^|[.!?]\s+)([a-z])/g, (_, before: string, c: string) => before + c.toUpperCase());
}

const RULE_NAMES = Object.fromEntries(Object.entries(ARTICLE_RULES).map(([id, r]) => [id, r.titleCs]));

export const source: Source = {
  module: 'articles',
  entries: ARTICLE_EXERCISES.map((ex) => ({ id: ex.id, level: ex.level, topic: ex.rule, make: () => make(ex) })),
  filters: [
    { id: 'topic', label: 'Pravidlo', all: 'Všechna pravidla', options: topicOptions(RULE_NAMES, ARTICLE_EXERCISES.map((e) => e.rule)) },
    levelFilter(ARTICLE_EXERCISES.map((e) => e.level)),
  ],
};
