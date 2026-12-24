import type { ExamSession } from '../types';
import { formatDateShort, percentOf } from '../utils';
import { attemptTitle } from './history';
import { PASS_RATIO } from './structure';

const MAX = 12;

/** Results of whole tests in time, each as a pen cross, with the pass mark (and own goal) across. */
export function Trend({ tests, goal }: { tests: readonly ExamSession[]; goal: number }) {
  const list = [...tests].sort((a, b) => a.startedAt - b.startedAt).slice(-MAX);
  const pass = PASS_RATIO * 100;
  const points = list.map((e, i) => ({ e, x: ((i + 0.5) / list.length) * 100, y: percentOf(e.scoreTotal, e.maxScore || 1) }));
  const marked = new Set([points.length - 1, points.reduce((b, p, i) => (p.y > points[b].y ? i : b), 0)]);
  return (
    <figure className="trend" role="img" aria-label={`Výsledky celých testů: ${points.map((p) => p.y).join(', ')} bodů ze 100`}>
      <div className="trend__plot">
        <span className="trend__line" style={{ bottom: `${pass}%` }}><small>{pass}</small></span>
        {goal > pass && <span className="trend__line trend__line--goal" style={{ bottom: `${goal}%` }}>{goal > pass + 10 && <small>cíl {goal}</small>}</span>}
        <svg className="trend__path" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <polyline points={points.map((p) => `${p.x},${100 - p.y}`).join(' ')} vectorEffect="non-scaling-stroke" />
        </svg>
        {points.map(({ e, x, y }, i) => (
          <span key={e.id ?? i} className="trend__point" style={{ left: `${x}%`, bottom: `${y}%` }} title={`${attemptTitle(e)}, ${formatDateShort(new Date(e.startedAt))}: ${y} bodů`}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.2 3.6C8.6 8.4 13 13.4 19.8 20.2M20.3 4.4C14.6 9.2 9.4 14 3.8 19.6" /></svg>
            {marked.has(i) && <b>{y}</b>}
          </span>
        ))}
      </div>
      <figcaption>
        <span>{formatDateShort(new Date(list[0].startedAt))}</span>
        {list.length > 1 && <span>{formatDateShort(new Date(list[list.length - 1].startedAt))}</span>}
      </figcaption>
    </figure>
  );
}
