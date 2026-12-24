import { Link } from 'react-router';
import { GRAMMAR_REFERENCE } from '../data/grammarReference';
import type { MoreProps } from '../pages/drills';
import { Examples, Points, Rule } from './parts';

/** Topics whose names differ between the exercises and the rules. */
const SAME: Record<string, string> = { comparisons: 'comparatives', tenses: 'present_simple' };

/** Short rules; the one that belongs to the chosen topic is open and comes first. */
export default function GrammarRules({ topic, ids }: MoreProps & { ids?: string[] }) {
  const open = topic ? (SAME[topic] ?? topic) : undefined;
  const list = GRAMMAR_REFERENCE.filter((t) => !ids || ids.includes(t.id)).sort((a, b) => Number(b.id === open) - Number(a.id === open));
  return (
    <div className="sheet" key={open}>
      {list.map((t) => (
        <Rule key={t.id} title={t.titleCs} en={t.titleEn} open={t.id === open}>
          <Points items={t.keyRules} />
          <Examples items={t.examples.slice(0, 4)} />
          <p className="mt-2"><Link to={`/grammar-ref?t=${t.id}`}>Podrobněji</Link></p>
        </Rule>
      ))}
    </div>
  );
}
