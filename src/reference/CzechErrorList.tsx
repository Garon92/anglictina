import { CZECH_ERRORS } from '../data/czechErrors';
import { useSpeaker } from '../hooks/useSpeaker';
import { cz } from '../lib/cz';
import type { MoreProps } from '../pages/drills';
import { Speak } from '../ui/ui';

/** Wrong sentence struck out, the right one under it. */
export default function CzechErrorList({ topic }: MoreProps) {
  const { say } = useSpeaker();
  return (
    <div className="sheet">
      <ul className="dict">
        {CZECH_ERRORS.filter((e) => !topic || e.category === topic).map((e) => (
          <li key={e.id}>
            <p className="dict__text py-1">
              <s className="block text-[1.0625rem] text-muted" lang="en">{e.wrongEn}</s>
              <span className="block text-[1.0625rem] font-semibold" lang="en">{e.correctEn}</span>
              <span className="note block">{cz(e.explanationCs)}</span>
              <span className="dict__ex block"><span lang="en">{e.example}</span> <span className="note">{cz(e.exampleCs)}</span></span>
            </p>
            <Speak onClick={() => say(e.correctEn)} label={`Přehrát: ${e.correctEn}`} />
          </li>
        ))}
      </ul>
    </div>
  );
}
