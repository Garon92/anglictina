/** Checking answers and turning them into the records kept in the list of mistakes. */
import { displayAnswer, isAnswerCorrect, primaryAnswer } from '../lib/answer';
import type { AnswerInput } from '../progress';
import type { MistakeItem } from '../types';
import type { FixTask, GapsTask, OrderTask, Outcome, Task, TextTask } from './types';

export function checkText(t: TextTask, user: string): boolean {
  if (!user.trim()) return false;
  return t.check ? t.check(user) : isAnswerCorrect(user, t.answer, t.accept);
}

export function checkGaps(t: GapsTask, parts: string[]): boolean {
  return t.variants.some((v) => v.length === parts.length && v.every((p, i) => (t.bank ? p === parts[i] : isAnswerCorrect(parts[i] ?? '', p))));
}

/** How a filled bank or gap reads in a list ("a … the"). */
export function gapsText(parts: string[]): string {
  return parts.map((p) => p.trim()).join(' … ');
}

const plain = (s: string) => s.replace(/,/g, '');

export function checkOrder(t: OrderTask, placed: string[]): boolean {
  return placed.length === t.words.length && isAnswerCorrect(placed.join(' '), plain(t.answer), t.accept.map(plain));
}

export function checkFix(t: FixTask, user: string): boolean {
  return isAnswerCorrect(user, t.answer, t.accept);
}

/** At most this many variants of the right answer are shown (all of them are accepted). */
export const SHOWN = 2;

/** The right answer in words. */
export function rightAnswer(t: Task): string {
  switch (t.kind) {
    case 'choice':
      return t.options[t.right];
    case 'gaps':
      return gapsText(t.variants[0]);
    case 'card':
      return t.back;
    case 'text':
      return t.form === 'sentence' ? (t.model ?? primaryAnswer(t.answer)) : displayAnswer(t.answer, SHOWN);
    default:
      return displayAnswer(t.answer, SHOWN);
  }
}

const MISTAKE_KIND: Record<Task['kind'], MistakeItem['kind']> = {
  choice: 'mcq',
  text: 'text',
  gaps: 'text',
  order: 'text',
  fix: 'text',
  card: 'reveal',
};

/** Record of an answer for statistics and for the list of mistakes. */
export function toAnswer(t: Task, o: Outcome): AnswerInput {
  const base: AnswerInput = {
    module: t.module,
    itemId: t.id,
    category: t.category,
    prompt: t.prompt,
    kind: MISTAKE_KIND[t.kind],
    answer: '',
    explanation: t.explanation,
    userAnswer: o.user,
    correct: o.correct,
  };
  switch (t.kind) {
    case 'choice':
      base.options = t.options;
      base.answer = t.options[t.right];
      break;
    case 'gaps':
      base.answer = t.variants.map((v) => v.join(' ... ')).join('|');
      break;
    case 'card':
      base.answer = t.back;
      break;
    default:
      base.answer = t.answer;
      base.accept = t.accept?.length ? t.accept : undefined;
  }
  return { ...base, ...t.saved };
}
