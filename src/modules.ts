/**
 * Registry of all parts of the app — the single source of names, marks and descriptions for
 * navigation, the practice list, statistics and mistakes.
 */
import type { DrillSession } from './types';
import type { Mark } from './ui/ui';

export type ModuleGroup = 'vocab' | 'grammar' | 'skills' | 'games' | 'reference';

export interface ModuleDef {
  /** Stable id used in drill sessions and mistakes. */
  id: string;
  path: string;
  title: string;
  /** Name outside the practice list, where the group is not visible. */
  short?: string;
  desc: string;
  mark: Mark;
  group: ModuleGroup;
  /** Which subtest of the didaktický test this mainly trains. */
  examSkill?: 'listening' | 'reading' | 'language';
  /** Does this module record practice sessions? */
  tracked?: boolean;
  /** Not in the practice list (reached from elsewhere). */
  hidden?: boolean;
  /** Search keywords, without diacritics. */
  keywords?: string;
}

export const GROUPS: { id: ModuleGroup; title: string }[] = [
  { id: 'vocab', title: 'Slovíčka' },
  { id: 'grammar', title: 'Gramatika' },
  { id: 'skills', title: 'Čtení, poslech, psaní, mluvení' },
  { id: 'games', title: 'Hry a kvízy' },
  { id: 'reference', title: 'Příručka' },
];

const icon = (name: Extract<Mark, { icon: unknown }>['icon']): Mark => ({ icon: name });
const text = (t: string): Mark => ({ text: t });

export const MODULES: ModuleDef[] = [
  // Slovíčka
  { id: 'vocab', path: '/vocab', title: 'Kartičky', desc: '2 800 nejčastějších slov, opakují se samy', mark: icon('cards'), group: 'vocab', examSkill: 'language', tracked: true, keywords: 'srs karticky ngsl slovicka opakovani' },
  { id: 'vocab_topics', path: '/vocab-topics', title: 'Slovíčka podle témat', desc: 'rodina, bydlení, cestování…', mark: icon('topics'), group: 'vocab', tracked: true, keywords: 'temata rodina cestovani' },
  { id: 'custom_words', path: '/custom-words', title: 'Vlastní slovíčka', desc: 'co si zapíšeš z hodiny nebo ze seriálu', mark: icon('own'), group: 'vocab', tracked: true, keywords: 'vlastni slovnicek pridat' },
  { id: 'favorites', path: '/favorites', title: 'Oblíbené', desc: 'slova a fráze s hvězdičkou', mark: icon('star'), group: 'vocab', keywords: 'oblibene ulozene hvezdicka' },
  { id: 'irregular_verbs', path: '/irregular-verbs', title: 'Nepravidelná slovesa', desc: 'go, went, gone', mark: text('got'), group: 'vocab', examSkill: 'language', tracked: true, keywords: 'irregular verbs past participle tabulka' },
  { id: 'phrasal_verbs', path: '/phrasal-verbs', title: 'Frázová slovesa', desc: 'get up, look after, give up', mark: text('up'), group: 'vocab', examSkill: 'language', tracked: true, keywords: 'phrasal verbs' },
  { id: 'idioms', path: '/idioms', title: 'Idiomy a kolokace', desc: 'make a mistake, a piece of cake', mark: text('do'), group: 'vocab', examSkill: 'language', tracked: true, keywords: 'idioms collocations make do ustalena spojeni' },
  { id: 'confusables', path: '/confusables', title: 'Záměnná slova', desc: 'say × tell, actual × current', mark: text('≠'), group: 'vocab', examSkill: 'language', tracked: true, keywords: 'false friends confusables zradna slova' },
  { id: 'word_formation', path: '/word-formation', title: 'Tvoření slov', desc: 'care, careful, carefully', mark: text('-ly'), group: 'vocab', examSkill: 'language', tracked: true, keywords: 'word formation prefix suffix predpony pripony' },

  // Gramatika
  { id: 'course', path: '/course', title: 'Krok za krokem', desc: '36 kapitol od základů po maturitu', mark: icon('sheet'), group: 'grammar', keywords: 'kurz kapitoly gramatika od zacatku' },
  { id: 'grammar', path: '/grammar', title: 'Všechna gramatika', short: 'Gramatika', desc: 'časy, modální slovesa, stupňování, otázky', mark: text('Aa'), group: 'grammar', examSkill: 'language', tracked: true, keywords: 'grammar mix casy tenses' },
  { id: 'articles', path: '/articles', title: 'Členy', desc: 'a, an, the, nebo nic', mark: text('the'), group: 'grammar', examSkill: 'language', tracked: true, keywords: 'articles a an the' },
  { id: 'prepositions', path: '/prepositions', title: 'Předložky', desc: 'in, on, at a další', mark: text('in'), group: 'grammar', examSkill: 'language', tracked: true, keywords: 'prepositions in on at' },
  { id: 'conditionals', path: '/conditionals', title: 'Podmínkové věty', desc: 'If I were you…', mark: text('if'), group: 'grammar', examSkill: 'language', tracked: true, keywords: 'conditionals if kondicional' },
  { id: 'passive_voice', path: '/passive', title: 'Trpný rod', desc: 'is made, was built', mark: text('by'), group: 'grammar', examSkill: 'language', tracked: true, keywords: 'passive voice trpny rod' },
  { id: 'reported_speech', path: '/reported-speech', title: 'Nepřímá řeč', desc: 'She said she was tired', mark: text('“ ”'), group: 'grammar', examSkill: 'language', tracked: true, keywords: 'reported speech neprima rec' },
  { id: 'word_order', path: '/word-order', title: 'Slovosled', desc: 'poskládej větu', mark: icon('order'), group: 'grammar', examSkill: 'language', tracked: true, keywords: 'word order slovosled poradi' },
  { id: 'error_correction', path: '/error-correction', title: 'Najdi chybu', desc: 'a oprav ji', mark: icon('wrong'), group: 'grammar', examSkill: 'language', tracked: true, keywords: 'error correction oprav chybu' },
  { id: 'sentence_transform', path: '/sentence-transform', title: 'Řekni to jinak', desc: 'stejný význam, jiná stavba věty', mark: text('='), group: 'grammar', examSkill: 'language', tracked: true, keywords: 'transformation key word preformulace' },
  { id: 'czech_errors', path: '/czech-errors', title: 'Typicky české chyby', desc: 'na co nás navádí čeština', mark: text('ř'), group: 'grammar', examSkill: 'language', tracked: true, keywords: 'czech errors chyby cechu' },
  { id: 'translation', path: '/translation', title: 'Překlad vět', desc: 'z češtiny do angličtiny', mark: icon('swap'), group: 'grammar', tracked: true, keywords: 'translation preklad' },

  // Čtení, poslech, psaní, mluvení
  { id: 'reading', path: '/reading', title: 'Čtení', desc: '50 krátkých textů s otázkami', mark: icon('book'), group: 'skills', examSkill: 'reading', tracked: true, keywords: 'reading cteni texty porozumeni' },
  { id: 'listening', path: '/listening', title: 'Poslech', desc: 'porozumění, doplňování, diktáty', mark: icon('ears'), group: 'skills', examSkill: 'listening', tracked: true, keywords: 'listening poslech diktat' },
  { id: 'writing', path: '/writing', title: 'Písemná práce', desc: 'e-mail, dopis, vypravování: stavba a fráze', mark: icon('letter'), group: 'skills', keywords: 'writing psani email dopis slohovka' },
  { id: 'conversation', path: '/conversation', title: 'Ústní zkouška', desc: 'témata, otázky a vzorové odpovědi', mark: icon('talk'), group: 'skills', keywords: 'conversation ustni temata mluveni' },

  // Hry a kvízy
  { id: 'mixed', path: '/mixed-quiz', title: 'Mix ze všeho', desc: 'slovíčka i gramatika dohromady', mark: icon('mix'), group: 'games', tracked: true, keywords: 'mix quiz kviz' },
  { id: 'speed', path: '/speed', title: 'Rychlovka', desc: 'kolik slov poznáš za minutu', mark: icon('timer'), group: 'games', tracked: true, keywords: 'speed rychlovka cas' },
  { id: 'matching', path: '/matching', title: 'Dvojice', desc: 'spoj slovo s překladem', mark: icon('pairs'), group: 'games', tracked: true, keywords: 'hra pexeso matching spojovani' },

  // Příručka
  { id: 'grammar_ref', path: '/grammar-ref', title: 'Pravidla', desc: 'gramatika česky, s příklady', mark: icon('rules'), group: 'reference', keywords: 'grammar reference pravidla prehled' },
  { id: 'tenses', path: '/tenses', title: 'Přehled časů', desc: 'časová osa a tvoření', mark: icon('clock'), group: 'reference', keywords: 'tenses casy present past' },
  { id: 'cheatsheet', path: '/cheatsheet', title: 'Tahák', desc: 'jedna stránka k vytištění', mark: icon('sheet'), group: 'reference', keywords: 'tahak cheatsheet tisk' },

  // Mimo seznam
  { id: 'favorites_quiz', path: '/favorites-quiz', title: 'Kvíz z oblíbených', desc: 'uložená slova a fráze', mark: icon('star'), group: 'vocab', tracked: true, hidden: true },
  { id: 'diagnostic', path: '/diagnostic', title: 'Test úrovně', desc: 'zjisti, jestli jsi na A1, A2, nebo B1', mark: icon('gauge'), group: 'games', tracked: true, hidden: true, keywords: 'diagnostika uroven test' },
  { id: 'search', path: '/search', title: 'Hledání', desc: 'slovník a pravidla', mark: icon('search'), group: 'reference', hidden: true, keywords: 'hledani slovnik search' },
];

/** Session modules without an entry of their own. */
const SPECIAL: Record<string, { title: string; mark: Mark }> = {
  mistakes: { title: 'Opakování chyb', mark: icon('repeat') },
  exam: { title: 'Maturita nanečisto', mark: icon('exam') },
  daily: { title: 'Dnešní lekce', mark: icon('today') },
  other: { title: 'Ostatní', mark: icon('practice') },
};

const BY_ID = new Map(MODULES.map((m) => [m.id, m]));
const BY_PATH = new Map(MODULES.map((m) => [m.path, m]));

export function getModule(id: string): ModuleDef | undefined {
  return BY_ID.get(id);
}

export function getModuleByPath(path: string): ModuleDef | undefined {
  return BY_PATH.get(path);
}

export function moduleTitle(id: string): string {
  const own = BY_ID.get(id);
  return own?.short ?? own?.title ?? SPECIAL[id]?.title ?? (id === 'mistake_drill' ? SPECIAL.mistakes.title : id);
}

export function moduleMark(id: string): Mark {
  return BY_ID.get(id)?.mark ?? SPECIAL[id]?.mark ?? SPECIAL.other.mark;
}

/** Map legacy tag values (older sessions) to module ids. */
const TAG_TO_MODULE: Record<string, string> = {
  articles: 'articles',
  confusables: 'confusables',
  idioms: 'idioms',
  irregular_verbs: 'irregular_verbs',
  prepositions: 'prepositions',
  translation: 'translation',
  word_order: 'word_order',
  favorites_quiz: 'favorites_quiz',
  matching_game: 'matching',
  mistake_drill: 'mistakes',
  mixed_quiz: 'mixed',
  speed_challenge: 'speed',
  czech_errors: 'czech_errors',
  conditionals: 'conditionals',
  passive: 'passive_voice',
  passive_voice: 'passive_voice',
  reported_speech: 'reported_speech',
  sentence_transform: 'sentence_transform',
  error_correction: 'error_correction',
  listening: 'listening',
  reading: 'reading',
  srs: 'vocab',
  exam: 'exam',
};

/** Module id of a drill session (explicit in v2, inferred from type/tags for older records). */
export function sessionModule(s: { type: string; module?: string; tags?: string[] }): string {
  if (s.module) return s.module;
  for (const t of s.tags ?? []) {
    if (TAG_TO_MODULE[t]) return TAG_TO_MODULE[t];
  }
  if (s.type === 'exam') return 'exam';
  if (BY_ID.has(s.type)) return s.type;
  return s.type || 'other';
}

export interface ModuleStat {
  sessions: number;
  total: number;
  correct: number;
  lastDay: string;
}

/** Practice so far, module by module. */
export function moduleStats(sessions: DrillSession[]): Record<string, ModuleStat> {
  const out: Record<string, ModuleStat> = {};
  for (const s of sessions) {
    const st = (out[sessionModule(s)] ??= { sessions: 0, total: 0, correct: 0, lastDay: '' });
    st.sessions += 1;
    st.total += s.totalItems;
    st.correct += s.correctItems;
    if (s.date > st.lastDay) st.lastDay = s.date;
  }
  return out;
}
