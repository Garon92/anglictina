import { WORD_FAMILIES } from '../data/wordFormation';
import { useSpeaker } from '../hooks/useSpeaker';
import { Speak } from '../ui/ui';

/** Words of one family with their part of speech. */
export default function FamilyList() {
  const { say } = useSpeaker();
  return (
    <div className="sheet">
      <ul className="dict">
        {WORD_FAMILIES.map((f) => (
          <li key={f.base}>
            <p className="dict__text py-1">
              {f.forms.map((w, i) => (
                <span key={w.word}>
                  {i > 0 && ', '}
                  <span className={i === 0 ? 'dict__head' : 'text-[1.0625rem]'} lang="en">{w.word}</span> <span className="note">{w.posCs}</span>
                </span>
              ))}
            </p>
            <Speak onClick={() => say(f.forms.map((w) => w.word).join(', '))} label={`Přehrát: ${f.base} a příbuzná slova`} />
          </li>
        ))}
      </ul>
    </div>
  );
}
