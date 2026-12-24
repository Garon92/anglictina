import { Box } from '../ui/marks';
import { stepResult, type Lesson } from './lesson';
import type { Step, StepKind } from './plan';

/** Steps of the lesson as a form: one box each, crossed when done. */
export function LessonSheet({ lesson, drawn, onPick }: {
  lesson: Lesson;
  /** Step finished just now: its cross is being drawn. */
  drawn?: StepKind;
  onPick?: (step: Step) => void;
}) {
  const next = lesson.steps.find((s) => !s.done);
  return (
    <ol className="rows">
      {lesson.steps.map((s, i) => {
        const inner = (
          <>
            <span className="row__mark">
              <Box state={s.done ? 'crossed' : s === next ? 'now' : 'empty'} draw={drawn === s.kind} seed={i} label={s.done ? 'hotovo' : undefined} />
            </span>
            <span className="row__text">
              <span className="row__name">
                {s.name}
                {s.en && <>: <span lang="en">{s.en}</span></>}
              </span>
              <span className="row__desc">{stepResult(s) ?? s.note}</span>
            </span>
            {!s.done && <span className="row__meta">{s.minutes} min</span>}
          </>
        );
        return (
          <li key={s.kind}>
            {onPick && !s.done ? <button type="button" className="row" onClick={() => onPick(s)}>{inner}</button> : <div className="row">{inner}</div>}
          </li>
        );
      })}
    </ol>
  );
}
