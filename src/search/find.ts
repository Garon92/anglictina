/** Search in everything that has a name: words, phrases, rules and pages of the app. */
import { CONFUSABLE_PAIRS } from '../data/confusables';
import { GLOSSARY } from '../data/glossary';
import { GRAMMAR_REFERENCE } from '../data/grammarReference';
import { COLLOCATIONS, IDIOMS } from '../data/idioms';
import { IRREGULAR_VERBS } from '../data/irregularVerbs';
import { PHRASAL_VERBS } from '../data/phrases';
import { TENSES } from '../data/tenses';
import { VOCAB_TOPICS } from '../data/vocabTopics';
import { VOCABULARY } from '../data/vocabulary';
import type { FavoriteItem } from '../favorites';
import { fold } from '../lib/fold';
import { MODULES } from '../modules';
import { lookup } from '../vocab/lookup';
import { getOwnWords } from '../vocab/ownWords';

export type Kind = 'own' | 'word' | 'confusable' | 'irregular' | 'phrasal' | 'idiom' | 'collocation' | 'rule' | 'page';

/** Groups of results in the order used when nothing matches better than the rest. */
export const KINDS: { kind: Kind; title: string }[] = [
  { kind: 'own', title: 'Vlastní slovíčka' },
  { kind: 'word', title: 'Slova' },
  { kind: 'rule', title: 'Pravidla' },
  { kind: 'page', title: 'Cvičení' },
  { kind: 'irregular', title: 'Nepravidelná slovesa' },
  { kind: 'confusable', title: 'Pozor na záměnu' },
  { kind: 'phrasal', title: 'Frázová slovesa' },
  { kind: 'collocation', title: 'Ustálená spojení' },
  { kind: 'idiom', title: 'Idiomy' },
];

export interface Hit {
  kind: Kind;
  id: string;
  en: string;
  cs: string;
  example?: string;
  exampleCs?: string;
  /** What to read aloud (default: `en`). */
  say?: string;
  fav?: { id: string; type: FavoriteItem['type'] };
  /** Page to open instead of showing a dictionary entry. */
  to?: string;
}

interface Item extends Hit {
  /** Names that count as an exact hit, folded. */
  names: string[];
  /** Everything searchable, folded, with a space in front. */
  hay: string;
  /** Common words first. */
  rank: number;
}

/** "jít, chodit (pěšky)" → "jit", "chodit" */
const meanings = (cs: string) => cs.replace(/\(.*?\)/g, '').split(/[,;/]|\s–\s/);

function item(hit: Hit, more: string[] = [], rank = 0): Item {
  const names = [hit.en, ...meanings(hit.cs), ...more].map(fold).filter(Boolean);
  return { ...hit, names, hay: ` ${fold([hit.en, hit.cs, ...more].join(' '))}`, rank };
}

let fixed: Item[] | null = null;

function build(): Item[] {
  const out: Item[] = [];
  const known = new Set<string>();
  for (const w of VOCABULARY) {
    known.add(w.en.toLowerCase());
    out.push(item({ kind: 'word', id: `vocab_${w.id}`, en: w.en, cs: w.cs, example: w.example, exampleCs: w.exampleCs, fav: { id: `vocab_${w.id}`, type: 'vocab' } }, [], w.band));
  }
  for (const t of VOCAB_TOPICS) {
    for (const w of t.words) {
      if (known.has(w.en.toLowerCase())) continue;
      known.add(w.en.toLowerCase());
      const id = `topic_${t.id}_${w.en}`;
      out.push(item({ kind: 'word', id, en: w.en, cs: w.cs, example: w.example, fav: { id, type: 'vocab' } }, [], 4));
    }
  }
  for (const [en, cs] of GLOSSARY) {
    if (known.has(en.toLowerCase())) continue;
    out.push(item({ kind: 'word', id: `glossary_${en}`, en, cs, fav: { id: `glossary_${en}`, type: 'vocab' } }, [], 5));
  }
  for (const v of IRREGULAR_VERBS) {
    const forms = [v.base, v.past, v.pastParticiple];
    out.push(item({ kind: 'irregular', id: `irregular_${v.id}`, en: forms.join(', '), cs: v.meaningCs, example: v.example, fav: { id: `irregular_${v.id}`, type: 'irregular' } }, forms.flatMap((f) => f.split(/\s*[/|]\s*/))));
  }
  for (const c of CONFUSABLE_PAIRS) {
    out.push(item({ kind: 'confusable', id: `confusable_${c.id}`, en: `${c.wordA} × ${c.wordB}`, cs: c.explanationCs, say: `${c.wordA}, ${c.wordB}` }, [c.wordA, c.wordB]));
  }
  for (const p of PHRASAL_VERBS) {
    out.push(item({ kind: 'phrasal', id: `phrase_${p.id}`, en: p.verb, cs: p.meaningCs, example: p.example, exampleCs: p.exampleCs, fav: { id: `phrase_${p.id}`, type: 'phrase' } }));
  }
  for (const c of COLLOCATIONS) {
    out.push(item({ kind: 'collocation', id: `collocation_${c.id}`, en: c.full, cs: c.meaningCs, example: c.example, fav: { id: `collocation_${c.id}`, type: 'collocation' } }));
  }
  for (const i of IDIOMS) {
    out.push(item({ kind: 'idiom', id: `idiom_${i.id}`, en: i.idiom, cs: i.meaningCs, example: i.example, exampleCs: i.exampleCs, fav: { id: `idiom_${i.id}`, type: 'idiom' } }, i.czechEquivalent ? [i.czechEquivalent] : []));
  }
  for (const g of GRAMMAR_REFERENCE) {
    out.push(item({ kind: 'rule', id: `rule_${g.id}`, en: g.titleEn, cs: g.titleCs, to: `/grammar-ref?t=${g.id}` }));
  }
  for (const t of TENSES) {
    if (GRAMMAR_REFERENCE.some((g) => g.id === t.id)) continue;
    out.push(item({ kind: 'rule', id: `tense_${t.id}`, en: t.en, cs: t.cs, to: `/tenses?t=${t.id}` }));
  }
  for (const m of MODULES) {
    if (m.hidden) continue;
    out.push(item({ kind: 'page', id: `page_${m.id}`, en: m.desc, cs: m.title, to: m.path }, [m.keywords ?? '']));
  }
  return out;
}

/** 0 = the whole name, 1 = beginning of a name, 2 = beginning of a word, 3 = anywhere; -1 = no. */
function score(e: Item, q: string): number {
  if (e.names.includes(q)) return 0;
  if (e.names.some((a) => a.startsWith(q))) return 1;
  if (e.hay.includes(` ${q}`)) return 2;
  return q.length > 2 && e.hay.includes(q) ? 3 : -1;
}

export interface Found {
  groups: { kind: Kind; title: string; hits: Hit[] }[];
  total: number;
  /** The query is a form of another word: "went" → go. */
  formOf?: { en: string; cs: string };
}

export function find(query: string): Found {
  const q = fold(query);
  if (q.length < 2) return { groups: [], total: 0 };
  fixed ??= build();
  const own = getOwnWords().map((w) => item({ kind: 'own', id: w.id, en: w.en, cs: w.cs }));
  const base = /^[a-z' -]+$/.test(q) ? lookup(q) : null;
  const formOf = base && fold(base.en) !== q && !fixed.some((e) => e.kind === 'word' && fold(e.en) === q) ? base : undefined;

  const byKind = new Map<Kind, { e: Item; s: number }[]>();
  for (const e of [...own, ...fixed]) {
    const s = formOf && e.kind === 'word' && e.en === formOf.en ? 0 : score(e, q);
    if (s < 0) continue;
    const list = byKind.get(e.kind);
    if (list) list.push({ e, s });
    else byKind.set(e.kind, [{ e, s }]);
  }
  const groups = KINDS.flatMap(({ kind, title }) => {
    const list = byKind.get(kind);
    if (!list) return [];
    list.sort((a, b) => a.s - b.s || a.e.rank - b.e.rank || a.e.en.length - b.e.en.length);
    return [{ kind, title, best: list[0].s, hits: list.map((x) => x.e as Hit) }];
  });
  // Exact hits come first, otherwise the order of KINDS stays.
  groups.sort((a, b) => Number(a.best > 0) - Number(b.best > 0));
  return { groups, total: groups.reduce((n, g) => n + g.hits.length, 0), formOf: formOf && { en: formOf.en, cs: formOf.cs } };
}
