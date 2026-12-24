import { REPORTED_SPEECH_RULES } from '../data/reportedSpeech';
import { cz } from '../lib/cz';
import { Examples, Rule } from './parts';

export default function ReportedRules() {
  return (
    <div className="sheet">
      {REPORTED_SPEECH_RULES.map((r) => (
        <Rule key={r.id} title={r.titleCs}>
          <p>{cz(r.explanationCs)}</p>
          <Examples items={[{ en: r.directExample, label: 'přímá řeč' }, { en: r.reportedExample, label: 'nepřímá řeč' }]} />
        </Rule>
      ))}
    </div>
  );
}
