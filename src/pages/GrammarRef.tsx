import { Link, useSearchParams } from 'react-router';
import { GRAMMAR_REFERENCE } from '../data/grammarReference';
import { TENSES } from '../data/tenses';
import { cz } from '../lib/cz';
import { Examples, Points } from '../reference/parts';
import { Label, PageHead, Row } from '../ui/ui';
import type { GrammarTopic } from '../types';

const LEVELS: { id: GrammarTopic['level']; name: string }[] = [
  { id: 'A1', name: 'A1, základy' },
  { id: 'A2', name: 'A2' },
  { id: 'B1', name: 'B1, jako u maturity' },
];

/** Topics that have a page of exercises of their own. */
const PRACTICE: Record<string, string> = { articles: '/articles', prepositions: '/prepositions', conditionals: '/conditionals', passive: '/passive' };

export default function GrammarRef() {
  const [params] = useSearchParams();
  const topic = GRAMMAR_REFERENCE.find((t) => t.id === params.get('t'));
  if (topic) return <Topic key={topic.id} topic={topic} />;
  return (
    <div className="page page--mid">
      <PageHead back="/practice" title="Pravidla" sub="Gramatika česky a stručně. Příklady si můžeš poslechnout." />
      {LEVELS.map(({ id, name }) => (
        <section key={id} className="group">
          <Label>{name}</Label>
          <ul className="sheet rows rows--two">
            {GRAMMAR_REFERENCE.filter((t) => t.level === id).map((t) => (
              <li key={t.id}>
                <Row to={`/grammar-ref?t=${t.id}`} name={t.titleCs} desc={<span lang="en">{t.titleEn}</span>} />
              </li>
            ))}
          </ul>
        </section>
      ))}
      <Label>Rychlý přehled</Label>
      <ul className="sheet rows rows--two">
        <li><Row to="/tenses" mark={{ icon: 'clock' }} name="Přehled časů" desc="jedna věta ve všech časech" /></li>
        <li><Row to="/cheatsheet" mark={{ icon: 'sheet' }} name="Tahák" desc="jedna stránka k vytištění" /></li>
      </ul>
    </div>
  );
}

function Topic({ topic }: { topic: GrammarTopic }) {
  const at = GRAMMAR_REFERENCE.indexOf(topic);
  const around = [GRAMMAR_REFERENCE[at - 1], GRAMMAR_REFERENCE[at + 1]];
  const tense = TENSES.find((t) => t.topic === topic.id);
  return (
    <div className="page page--mid">
      <PageHead back="/grammar-ref" backLabel="Všechna pravidla" title={topic.titleCs} sub={<><span lang="en">{topic.titleEn}</span>, {topic.level}</>}>
        <Link to={PRACTICE[topic.id] ?? `/grammar?t=${topic.id}`} className="btn btn--go">Procvičit</Link>
      </PageHead>
      <div className="write">
        <div>
          <Label>To hlavní</Label>
          <div className="sheet sheet--pad"><Points items={topic.keyRules} /></div>
          <Label>Příklady</Label>
          <div className="sheet px-3 py-2"><Examples items={topic.examples} /></div>
        </div>
        <div>
          <Label>Podrobněji</Label>
          <div className="sheet sheet--pad prose">
            {topic.explanationCs.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean).map((p) => (
              <p key={p.slice(0, 40)} className="whitespace-pre-line">{cz(p)}</p>
            ))}
            {tense && <p><Link to={`/tenses?t=${tense.id}`}>Obrázek a porovnání s ostatními časy</Link></p>}
          </div>
        </div>
      </div>
      <nav className="mt-4 flex flex-wrap justify-between gap-2" aria-label="Další témata">
        {around.map((t, i) => t ? (
          <Link key={t.id} to={`/grammar-ref?t=${t.id}`} className="btn btn--plain">
            {i === 0 && '‹ '}
            {t.titleCs}
            {i === 1 && ' ›'}
          </Link>
        ) : <span key={i} />)}
      </nav>
    </div>
  );
}
