import { ARTICLE_RULES } from '../data/articles';
import { cz } from '../lib/cz';
import type { MoreProps } from '../pages/drills';
import { Examples, Rule } from './parts';

export default function ArticleRules({ topic }: MoreProps) {
  return (
    <div className="sheet" key={topic}>
      {Object.entries(ARTICLE_RULES).map(([id, r]) => (
        <Rule key={id} title={r.titleCs} open={id === topic}>
          <p>{cz(r.explanationCs)}</p>
          <Examples items={r.examples.map((en) => ({ en }))} />
        </Rule>
      ))}
    </div>
  );
}
