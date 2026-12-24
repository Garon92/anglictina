import { PASSIVE_RULES } from '../data/passiveVoice';
import { cz } from '../lib/cz';
import { Examples, Rule } from './parts';

export default function PassiveRules() {
  return (
    <div className="sheet">
      {PASSIVE_RULES.map((r) => (
        <Rule key={r.id} title={r.tenseCs} en={r.passiveFormula}>
          <p>{cz(r.explanationCs)}</p>
          <Examples items={[{ en: r.activeExample, label: 'činný rod' }, { en: r.passiveExample, label: 'trpný rod' }]} />
        </Rule>
      ))}
    </div>
  );
}
