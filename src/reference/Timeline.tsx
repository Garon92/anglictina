import type { Mark } from '../data/tenses';

const W = 168;
const H = 34;
const AXIS = 22;
const x = (at: number) => 6 + (at / 100) * (W - 16);

/** Time axis with "now" and the marks of one tense, drawn with a pen. */
export function Timeline({ marks, label }: { marks: readonly Mark[]; label: string }) {
  return (
    <svg className="timeline" viewBox={`0 0 ${W} ${H + 8}`} role="img" aria-label={label}>
      <path className="timeline__axis" d={`M4 ${AXIS} H${W - 4} m-4 -3 l4 3 l-4 3`} />
      <path className="timeline__now" d={`M${x(60)} ${AXIS - 5} v10`} />
      <text className="timeline__text" x={x(60)} y={H + 6} textAnchor="middle">teď</text>
      {marks.map((m, i) => (
        <MarkShape key={i} m={m} />
      ))}
    </svg>
  );
}

const cross = (cx: number, r = 4.6) => `M${cx - r} ${AXIS - r} l${2 * r} ${2 * r} M${cx + r} ${AXIS - r} l${-2 * r} ${2 * r}`;

function MarkShape({ m }: { m: Mark }) {
  if (m.kind === 'once') return <path className={`timeline__pen${m.faint ? ' timeline__pen--faint' : ''}`} d={cross(x(m.at))} />;
  if (m.kind === 'often') {
    const n = 7;
    return <path className="timeline__pen" d={Array.from({ length: n }, (_, i) => cross(x(m.from + ((m.to - m.from) * i) / (n - 1)), 3.1)).join(' ')} />;
  }
  if (m.kind === 'during') {
    // A wave above the axis: something is going on.
    const from = x(m.from);
    const waves = Math.max(2, Math.round((x(m.to) - from) / 9));
    const step = (x(m.to) - from) / waves;
    return <path className="timeline__pen" d={`M${from} ${AXIS - 8} ${Array.from({ length: waves }, () => `q${step / 4} -5 ${step / 2} 0 t${step / 2} 0`).join(' ')}`} />;
  }
  if (m.kind === 'until') return <path className="timeline__pen" d={`M${x(m.from)} ${AXIS} v-9 H${x(m.to)} m-5 -3.6 l5 3.6 l-5 3.6 M${x(m.to)} ${AXIS - 9} v4`} />;
  return <path className="timeline__pen" d={`M${x(60)} ${AXIS - 6} C${x(66)} 4 ${x(76)} 4 ${x(m.to) - 1} ${AXIS - 7} m-6.4 -1.4 l6.4 1.4 l1 -6.4 ${cross(x(m.to))}`} />;
}
