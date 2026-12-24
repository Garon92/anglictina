import { useState } from 'react';
import { useSound } from '../hooks/useSound';
import { Icon } from '../ui/icons';
import { Back } from '../ui/ui';
import { SOUND_CHECK, speak } from '../voice';
import { getSet } from './sets';
import { MODE_LABELS, minutesForMode, partMax, partInfo, partsForMode, PASS_RATIO, type ExamMode } from './structure';

/** Title page of the test: what is ahead and what to have ready. The clock starts only from here. */
export function Cover({ mode, setId, onStart }: { mode: Exclude<ExamMode, 'part'>; setId: string; onStart: () => Promise<void> }) {
  const sound = useSound(SOUND_CHECK);
  const [busy, setBusy] = useState(false);
  const parts = partsForMode(mode);
  const tasks = parts.reduce((n, p) => n + partInfo(p).items, 0);
  const points = parts.reduce((n, p) => n + partMax(p), 0);
  const listens = mode !== 'reading';
  const figure = (value: number, label: string) => (
    <div>
      <dd>{value}</dd>
      <dt>{label}</dt>
    </div>
  );
  return (
    <div className="page">
      <Back to="/exam" label="Maturita" />
      <article className="sheet cover">
        <p className="cover__kind">Didaktický test nanečisto</p>
        <h1 className="cover__title">Anglický jazyk</h1>
        <p className="cover__set">{setId === 'mix' ? 'Mix ze všech testů' : getSet(setId)?.title ?? 'Test A'}{mode !== 'full' && `, ${MODE_LABELS[mode].toLowerCase()}`}</p>
        <dl className="cover__figures">
          {figure(tasks, 'úloh')}
          {figure(minutesForMode(mode), 'minut')}
          {figure(points, 'bodů')}
          {figure(Math.ceil(points * PASS_RATIO), 'stačí k úspěchu')}
        </dl>
        <h2 className="cover__sub">Než začneš</h2>
        <ul className="points">
          {listens && (
            <li>
              Začíná se poslechem. Připrav si sluchátka, nebo si pusť zvuk nahlas.{' '}
              {sound === 'yes' && <button type="button" className="linkbtn" onClick={() => void speak(SOUND_CHECK)}>Vyzkoušet zvuk</button>}
              {sound === 'no' && <b>Bez internetu se ale nahrávky nepustí, uvidíš místo nich přepis.</b>}
            </li>
          )}
          {listens && <li>Každou nahrávku si pustíš nejvýš dvakrát, stejně jako u maturity.</li>}
          <li>Za špatnou odpověď se body neodečítají, takže nenechávej nic prázdného.</li>
          <li>Test jde kdykoli přerušit. Odpovědi zůstanou uložené a čas se zastaví.</li>
        </ul>
        <button
          type="button"
          className="btn btn--go btn--big cover__go"
          disabled={busy}
          onClick={() => {
            setBusy(true);
            void onStart().finally(() => setBusy(false));
          }}
        >
          <Icon name="timer" />Začít test
        </button>
      </article>
    </div>
  );
}
