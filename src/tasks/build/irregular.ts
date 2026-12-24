import { IRREGULAR_VERBS, type IrregularVerb } from '../../data/irregularVerbs';
import { isAnswerCorrect } from '../../lib/answer';
import { forms, norm, senses } from '../text';
import type { Entry, Source, Task } from '../types';
import { levelFilter } from './options';

export const showForm = (form: string) => forms(form).join(' / ');
export const threeForms = (v: IrregularVerb) => `${v.base} – ${showForm(v.past)} – ${showForm(v.pastParticiple)}`;
/** "burn, burnt or burned, burnt or burned" */
export const sayForms = (v: IrregularVerb) => [v.base, v.past, v.pastParticiple].map((f) => forms(f).join(' or ')).join(', ');

/**
 * Other verbs that answer the Czech prompt just as well: the same meaning, or a verb whose sense
 * matches a sense without a note ("udeřit, trefit" → hit, but also strike; "říct (něco)" is only say).
 */
function synonyms(v: IrregularVerb): string[] {
  const free = v.meaningCs.split(/[,;]/).map(norm).filter((s) => s && !s.includes('('));
  return IRREGULAR_VERBS.filter(
    (w) => w.id !== v.id && (norm(w.meaningCs) === norm(v.meaningCs) || senses(w.meaningCs).some((s) => free.includes(s))),
  ).map((w) => w.base);
}

type Ask = 'base_to_past' | 'base_to_pp' | 'cs_to_base';

function write(v: IrregularVerb, ask: Ask): Task {
  const back = ask === 'cs_to_base';
  const form = ask === 'base_to_past' ? v.past : v.pastParticiple;
  const answer = back ? v.base : forms(form).join('|');
  // Several variants written together ("burnt/burned", "burnt or burned") are fine as well.
  const accept = back ? synonyms(v) : form.includes('/') ? [form] : [];
  return {
    kind: 'text',
    form: 'word',
    id: `${v.id}:${ask}`,
    module: 'irregular_verbs',
    category: ask,
    level: v.level,
    ask: back ? 'Napiš anglicky (základní tvar).' : ask === 'base_to_past' ? 'Napiš minulý čas (2. tvar).' : 'Napiš příčestí minulé (3. tvar).',
    prompt: back ? v.meaningCs : v.base,
    lang: back ? 'cs' : 'en',
    headword: true,
    source: back ? undefined : v.meaningCs,
    answer,
    accept,
    check: (user) => {
      const parts = user
        .trim()
        .replace(back ? /^to\s+/i : /^$/, '')
        .split(/\s*(?:\/|\||,|\bor\b)\s*/i)
        .filter(Boolean);
      return parts.length > 0 && parts.every((p) => isAnswerCorrect(p, answer, accept));
    },
    explanation: `${threeForms(v)} (${v.meaningCs})`,
    model: v.example,
    say: sayForms(v),
    saved: { prompt: back ? `${v.meaningCs} → základní tvar` : `${v.base} → ${ask === 'base_to_past' ? 'minulý čas' : 'příčestí minulé'}` },
  };
}

function card(v: IrregularVerb): Task {
  return {
    kind: 'card',
    id: v.id,
    module: 'irregular_verbs',
    category: v.level,
    level: v.level,
    ask: 'Řekni si všechny tři tvary a otoč.',
    prompt: v.base,
    lang: 'en',
    headword: true,
    source: v.meaningCs,
    back: threeForms(v),
    backLang: 'en',
    backNote: v.example,
    say: sayForms(v),
    explanation: v.example,
    saved: { prompt: `Tvary slovesa ${v.base} (${v.meaningCs})` },
  };
}

const ASKS: Ask[] = ['base_to_past', 'base_to_pp', 'cs_to_base'];

const entries: Entry[] = IRREGULAR_VERBS.flatMap((v) => [
  { id: v.id, level: v.level, mode: 'cards', make: () => card(v) },
  ...ASKS.map((ask) => ({ id: `${v.id}:${ask}`, level: v.level, mode: ask, make: () => write(v, ask) })),
]);

export const source: Source = {
  module: 'irregular_verbs',
  entries,
  filters: [
    {
      id: 'mode',
      label: 'Jak',
      options: [
        { value: 'cards', label: 'Kartičky' },
        { value: 'base_to_past', label: 'Psaní: minulý čas' },
        { value: 'base_to_pp', label: 'Psaní: příčestí' },
        { value: 'cs_to_base', label: 'Psaní: z češtiny' },
      ],
    },
    levelFilter(IRREGULAR_VERBS.map((v) => v.level)),
  ],
};
