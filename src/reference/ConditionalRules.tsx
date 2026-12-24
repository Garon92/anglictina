import { CONDITIONAL_TYPES } from '../data/conditionals';
import type { MoreProps } from '../pages/drills';
import { Examples, Rule } from './parts';

export default function ConditionalRules({ topic }: MoreProps) {
  return (
    <div className="sheet" key={topic}>
      {CONDITIONAL_TYPES.map((t) => (
        <Rule key={t.id} title={t.nameCs} en={t.formula} open={t.id === `cond_type_${topic}` || t.id === `cond_${topic}`}>
          <p>{t.usageCs}</p>
          <Examples items={t.examples} />
          <p className="note mt-2">
            Často se slovy: <span lang="en">{t.signalWords.join(', ')}</span>
          </p>
        </Rule>
      ))}
    </div>
  );
}
