import { Link } from 'react-router';
import type { ExamSession } from '../types';
import { percentOf } from '../utils';
import { attemptTitle, passedAttempt } from './history';
import { Scale } from './Scale';
import { PASS_RATIO } from './structure';

/** The latest result on the line with the pass mark; leads to its corrected answers. */
export function LastTest({ attempt, goal, nudge }: { attempt: ExamSession; goal: number; nudge?: string }) {
  const share = percentOf(attempt.scoreTotal, attempt.maxScore || 1);
  const passed = passedAttempt(attempt);
  return (
    <Link to={attempt.id !== undefined && attempt.partPoints ? `/exam/history/${attempt.id}` : '/exam'} className="sheet sheet--link">
      <span className="flex items-baseline gap-2">
        <b className="text-xl tabular-nums">{share} %</b>
        <span className={passed ? 'ok' : 'text-muted'}>{passed ? 'to by stačilo' : `k hranici chybí ${PASS_RATIO * 100 - share}`}</span>
        <span className="note ml-auto">{attemptTitle(attempt)}</span>
      </span>
      <Scale value={share} goal={goal} />
      {nudge && <span className="note mt-1 block">{nudge}</span>}
    </Link>
  );
}
