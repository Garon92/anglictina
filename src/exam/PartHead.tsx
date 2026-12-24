import type { ReactNode } from 'react';
import { countLabel } from '../kit';
import { cz } from '../lib/cz';
import { instructions } from './PartViews';
import { partInfo, partMax, type PartNo } from './structure';
import type { ExamSet } from './types';

/** Head of a part as printed in the test: number, tasks, points, instructions. */
export function PartHead({ part, set, points, children }: { part: PartNo; set: ExamSet; points?: number; children?: ReactNode }) {
  const info = partInfo(part);
  const max = partMax(part);
  return (
    <header className="parthead">
      <h1>
        <span>{part}. část</span> úlohy {info.firstTask}–{info.firstTask + info.items - 1}
      </h1>
      <p className="parthead__points">
        {points === undefined ? `${countLabel(max, 'bod', 'body', 'bodů')}, ${info.pointsPerItem} za úlohu` : <b>{points} z {max} b</b>}
      </p>
      <p className="parthead__what">{children ?? cz(instructions(part, set))}</p>
    </header>
  );
}
