import { WORD_ORDER_EXERCISES, type WordOrderExercise } from '../../data/wordOrder';
import { isAnswerCorrect } from '../../lib/answer';
import { shuffleArray } from '../../utils';
import type { Source, Task } from '../types';
import { levelFilter, topicOptions } from './options';

export const ORDER_TOPICS: Record<string, string> = {
  basic_svo: 'Základní pořadí slov',
  questions: 'Otázky',
  negatives: 'Zápory',
  adverbs: 'Kam patří often',
  time_place: 'Místo a čas',
  adjective_order: 'Pořadí přídavných jmen',
  complex: 'Souvětí',
  indirect: 'Nepřímé otázky',
};

/** The rule behind the sentence, shown after answering. */
export const ORDER_RULES: Record<string, string> = {
  basic_svo: 'Základní pořadí: podmět – sloveso – předmět, potom místo a čas.',
  questions: 'Otázka: (tázací slovo) – pomocné sloveso – podmět – sloveso. V nepřímé otázce („Could you tell me where … is?“) je pořadí jako ve větě oznamovací.',
  negatives: 'Zápor: podmět – pomocné sloveso + not – sloveso. „Never“ stojí před významovým slovesem.',
  adverbs: 'Příslovce četnosti (always, often, never…) stojí před významovým slovesem, ale za „be“ a za prvním pomocným slovesem.',
  time_place: 'Nejdřív místo, potom čas (… to school every day). Čas může stát i na začátku věty.',
  adjective_order: 'Pořadí přídavných jmen: názor – velikost – stáří – barva – původ – materiál (a beautiful old wooden house).',
  complex: 'Ve vedlejší větě zůstává pořadí podmět – sloveso.',
  indirect: 'V nepřímé řeči a nepřímé otázce se pořadí neobrací: She asked me where I lived.',
};

const tokens = (s: string) => s.replace(/[.!?]+$/, '').replace(/,/g, '').split(/\s+/).filter(Boolean);

const DAY = '(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)';
const UNIT = `(?:day|week|month|year|morning|afternoon|evening|night|weekend|summer|winter|spring|autumn|${DAY})`;
const TIME = new RegExp(
  `^(?:${[
    `(?:every|each|last|next) ${UNIT}(?: (?:morning|afternoon|evening|night))?`,
    `on ${DAY}(?: (?:morning|afternoon|evening))?`,
    '(?:a|an|one|two|three|four|five|six|seven|eight|nine|ten|\\d+|a few|many) (?:days?|weeks?|months?|years?) ago',
    'yesterday|today|tomorrow|tonight|now',
    'at the weekend|in the (?:morning|afternoon|evening)',
  ].join('|')})$`,
);
/** Sentences with a subordinate clause keep their order: moving the time could change the meaning. */
const CLAUSE = /\b(?:that|who|which|where|when|if|whether|because|since|so|but|and|or|what|how|why|while|until)\b/i;

/** "I go to school every day." is right also as "Every day I go to school." — and the other way round. */
function orderVariants(answer: string): string[] {
  if (!answer.trim().endsWith('.') || answer.includes(',') || CLAUSE.test(answer)) return [];
  const t = tokens(answer);
  const longest = Math.min(4, t.length - 2);
  const out: string[] = [];
  for (let k = longest; k >= 1; k--) {
    const tail = t.slice(-k).join(' ');
    if (!TIME.test(tail.toLowerCase())) continue;
    out.push([tail, ...t.slice(0, -k)].join(' '));
    break;
  }
  for (let k = longest; k >= 1; k--) {
    const head = t.slice(0, k).join(' ');
    if (!TIME.test(head.toLowerCase())) continue;
    out.push([...t.slice(k), head].join(' '));
    break;
  }
  return out;
}

/** Spelling of each word taken from the answer ("i" → "I", "london" → "London"). */
function display(ex: WordOrderExercise): string[] {
  const map = new Map<string, string>();
  tokens(ex.answer).forEach((tok, i) => {
    const lower = tok.toLowerCase();
    const shown = i === 0 && tok !== 'I' && !tok.startsWith("I'") ? lower : tok;
    if (!map.has(lower) || i > 0) map.set(lower, shown);
  });
  return ex.words.map((w) => map.get(w.toLowerCase()) ?? w);
}

function make(ex: WordOrderExercise): Task {
  const accept = orderVariants(ex.answer);
  const solved = (list: string[]) => isAnswerCorrect(list.join(' '), ex.answer.replace(/,/g, ''), accept);
  let words = shuffleArray(display(ex));
  for (let guard = 0; guard < 6 && words.length > 2 && solved(words); guard++) words = shuffleArray(words);
  return {
    kind: 'order',
    id: ex.id,
    module: 'word_order',
    category: ex.category,
    level: ex.level,
    ask: 'Slož větu.',
    prompt: ex.hintCs,
    lang: 'cs',
    words,
    end: /[.!?]$/.exec(ex.answer.trim())?.[0] ?? '.',
    answer: ex.answer,
    accept,
    explanation: ORDER_RULES[ex.category],
    model: ex.answer,
    saved: { prompt: ex.words.join(' / '), context: ex.hintCs },
  };
}

export const source: Source = {
  module: 'word_order',
  entries: WORD_ORDER_EXERCISES.map((ex) => ({ id: ex.id, level: ex.level, topic: ex.category, make: () => make(ex) })),
  filters: [
    { id: 'topic', label: 'Druh věty', all: 'Všechny', options: topicOptions(ORDER_TOPICS, WORD_ORDER_EXERCISES.map((e) => e.category)) },
    levelFilter(WORD_ORDER_EXERCISES.map((e) => e.level)),
  ],
};
