import { primaryAnswer } from '../lib/answer';
import type { Task } from './types';

/** What is read aloud once a task is answered: the headword in English, else the right sentence. */
export function spoken(task: Task): string | undefined {
  if (task.say || task.kind === 'card') return task.say;
  if (task.kind === 'choice' && task.headword) return task.lang === 'en' ? task.prompt : task.options[task.right];
  if (task.kind === 'text' && task.headword) return `${task.lang === 'en' ? `${task.prompt}, ` : ''}${primaryAnswer(task.answer)}`;
  return task.model;
}
