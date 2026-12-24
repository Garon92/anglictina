import { primaryAnswer, displayAnswer } from '../lib/answer';
import { Filled, Sentence } from './Sentence';
import { SHOWN, rightAnswer } from './check';
import { countGaps, partsFor } from './text';
import type { Task } from './types';

/** An answered exercise on one or two lines: what was written, struck out, and what belongs there. */
export function Correction({ task, user, correct = false }: { task: Task; user: string; correct?: boolean }) {
  const gaps = countGaps(task.prompt);
  if (gaps > 0 && (task.kind === 'choice' || task.kind === 'gaps' || (task.kind === 'text' && task.form === 'gap'))) {
    const right = task.kind === 'gaps' ? task.variants[0] : partsFor(task.kind === 'choice' ? task.options[task.right] : primaryAnswer(task.answer), gaps);
    const mine = task.kind === 'gaps' ? user.split(' … ') : partsFor(user, gaps);
    if (right) {
      return (
        <>
          {task.source && <p className="note" lang="en">{task.source}</p>}
          <p className="fixes__q" lang={task.lang}>
            <Sentence text={task.prompt} gap={(i) => <Filled user={correct ? right[i] : (mine?.[i] ?? '')} right={right[i]} />} />
          </p>
        </>
      );
    }
  }
  if (task.kind === 'fix') {
    const [before = '', after = ''] = splitAt(task.prompt, task.wrong);
    return (
      <p className="fixes__q fix" lang="en">
        {before}
        <s>{task.wrong}</s> <ins>{displayAnswer(task.answer, SHOWN)}</ins>
        {after}
      </p>
    );
  }
  const right = task.kind === 'order' ? (task.model ?? rightAnswer(task)) : rightAnswer(task);
  const lang = task.kind === 'choice' ? task.optionsLang : task.kind === 'card' ? task.backLang : 'en';
  return (
    <>
      <p className={task.headword ? 'fixes__q font-semibold' : 'fixes__q'} lang={task.lang}>{task.prompt}</p>
      <p className="fix mt-0.5" style={{ lineHeight: 1.45 }}>
        {!correct && user.trim() && (
          <>
            <s lang={lang}>{user}</s>{' '}
          </>
        )}
        <ins lang={lang}>{right}</ins>
      </p>
    </>
  );
}

function splitAt(s: string, part: string): [string, string] {
  const i = s.indexOf(part);
  return i < 0 ? [`${s} `, ''] : [s.slice(0, i), s.slice(i + part.length)];
}
