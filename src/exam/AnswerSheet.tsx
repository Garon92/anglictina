import type { ExamSet } from './types';
import { answeredCount, itemResults, type ExamAnswers } from './scoring';
import { LETTERS, partInfo, type PartNo } from './structure';

/** What is written in the box of one task: a letter, P / N, or a squiggle for a written answer. */
function mark(part: PartNo, i: number, a: ExamAnswers): string {
  const value = (a[`p${part}`] as (number | boolean | string | null)[])[i];
  if (value === null || value === undefined) return '';
  if (typeof value === 'boolean') return value ? 'P' : 'N';
  if (typeof value === 'number') return LETTERS[value];
  return value.trim() ? '~' : '';
}

const WORDS: Record<string, string> = { '': 'bez odpovědi', '~': 'vyplněno' };

/**
 * All answers on one sheet, as on the paper one: the parts in a column, a box for every task.
 * After the test the same sheet shows what was right.
 */
export function AnswerSheet({ parts, source, answers, checked = false, at, onPick }: {
  parts: PartNo[];
  source: (p: PartNo) => ExamSet;
  answers: ExamAnswers;
  checked?: boolean;
  /** Part on the screen. */
  at?: PartNo;
  onPick: (task: number) => void;
}) {
  return (
    <ol className="arch">
      {parts.map((p) => {
        const info = partInfo(p);
        const results = checked ? itemResults(p, source(p), answers) : null;
        const points = results ? results.filter(Boolean).length * info.pointsPerItem : 0;
        return (
          <li key={p} aria-current={p === at ? 'step' : undefined}>
            <button type="button" className="arch__part" onClick={() => onPick(info.firstTask)}>
              <b>{p}</b>
              <span>{info.title}</span>
              <small>{results ? `${points} z ${info.items * info.pointsPerItem} b` : `${answeredCount(p, answers)}/${info.items}`}</small>
            </button>
            <div className="arch__row">
              {Array.from({ length: info.items }, (_, i) => {
                const no = info.firstTask + i;
                const m = mark(p, i, answers);
                const state = results ? (results[i] ? ' is-right' : ' is-wrong') : m ? ' is-full' : '';
                return (
                  <button
                    key={no}
                    type="button"
                    className={`arch__task${state}`}
                    onClick={() => onPick(no)}
                    aria-label={`Úloha ${no}: ${WORDS[m] ?? m}${results ? (results[i] ? ', správně' : ', špatně') : ''}`}
                  >
                    <small aria-hidden="true">{no}</small>
                    {m === '~' ? <svg viewBox="0 0 20 12" aria-hidden="true"><path d="M2 8c2-5 4-5 4-1s2 3 3.5-1S13 3 13 7s2 2 5-1" /></svg> : <span aria-hidden="true">{m}</span>}
                  </button>
                );
              })}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
