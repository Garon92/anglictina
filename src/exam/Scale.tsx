import { PASS_RATIO } from './structure';

/** Result on a line from 0 to 100 with the pass mark; the result itself is a pen cross. */
export function Scale({ value, goal }: { value: number; goal?: number }) {
  const pass = PASS_RATIO * 100;
  const at = Math.max(0, Math.min(100, value));
  return (
    <div className="scale" role="img" aria-label={`Výsledek ${Math.round(value)}, hranice úspěchu ${pass}`}>
      <span className="scale__fail" style={{ width: `${pass}%` }} />
      <span className="scale__mark" style={{ left: `${pass}%` }}><small>{pass}</small></span>
      {goal !== undefined && goal > pass && <span className="scale__mark scale__mark--goal" style={{ left: `${goal}%` }}><small>cíl {goal}</small></span>}
      <svg className="scale__cross" style={{ left: `${at}%` }} viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4.2 3.6C8.6 8.4 13 13.4 19.8 20.2M20.3 4.4C14.6 9.2 9.4 14 3.8 19.6" />
      </svg>
    </div>
  );
}
