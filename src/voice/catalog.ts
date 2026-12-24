/**
 * Everything the app can read aloud. The recordings in public/audio are made from this list
 * (tools/hlas) and a test compares the two; the app itself never loads it.
 */
import { CHAPTERS } from '../course/chapters';
import { CONDITIONAL_TYPES } from '../data/conditionals';
import { CONFUSABLE_PAIRS } from '../data/confusables';
import { CONVERSATION_TOPICS } from '../data/conversation';
import { CZECH_ERRORS } from '../data/czechErrors';
import { GLOSSARY } from '../data/glossary';
import { GRAMMAR_REFERENCE } from '../data/grammarReference';
import { COLLOCATIONS, IDIOMS } from '../data/idioms';
import { IRREGULAR_VERBS } from '../data/irregularVerbs';
import { LISTENING_EXERCISES } from '../data/listening';
import { PASSIVE_RULES } from '../data/passiveVoice';
import { PHRASAL_VERBS } from '../data/phrases';
import { READING_TEXTS } from '../data/reading';
import { REPORTED_SPEECH_RULES } from '../data/reportedSpeech';
import { TENSES } from '../data/tenses';
import { VOCAB_TOPICS } from '../data/vocabTopics';
import { VOCABULARY } from '../data/vocabulary';
import { WORD_FAMILIES } from '../data/wordFormation';
import { WRITING_TEMPLATES } from '../data/writing';
import { EXAM_SETS } from '../exam/sets';
import { unmarked } from '../reference/Marked';
import { sayForms } from '../tasks/build/irregular';
import { listeningTask } from '../tasks/build/listening';
import { DRILL_MODULES, loadSource } from '../tasks/registry';
import { spoken } from '../tasks/spoken';
import { forms } from '../tasks/text';
import type { Level } from '../tasks/types';
import { lookup } from '../vocab/lookup';
import { words } from '../vocab/tokens';
import { HELLO, keyOf, SOUND_CHECK, speakable } from './text';

export type Group = 'exam' | 'listening' | 'word' | 'example' | 'forms' | 'exercise' | 'rule' | 'talk';

export interface Said {
  key: string;
  group: Group;
  /** As the app asks for it: a sentence, or a script with "M:" / "W:" lines. */
  text: string;
  /** Question read before the recording. */
  intro?: string;
  level?: Level;
  /** Parts of speech, one per word or per item between commas: "use" the verb differs from "use" the noun. */
  pos?: string[];
}

/** Two texts with the same letters sound the same. */
const letters = ({ text, intro = '' }: Pick<Said, 'text' | 'intro'>) => speakable(`${intro} ${text.replace(/^N:/gm, '')}`).replace(/[^\p{L}\d]/gu, '');

/** Everything written in English anywhere in a test. */
function english(part: unknown): string[] {
  if (typeof part === 'string') return [part];
  if (!part || typeof part !== 'object') return [];
  return Object.entries(part).flatMap(([name, x]) => (/Cs$|^(id|title|answer)$/.test(name) ? [] : english(x)));
}

const BANDS = { 1: 'A1', 2: 'A2', 3: 'B1' } as const;

export async function everythingSaid(): Promise<Said[]> {
  const all = new Map<string, Said>();
  const add = (group: Group, text: string | undefined, more: Pick<Said, 'intro' | 'level' | 'pos'> = {}) => {
    if (!text || !speakable(text)) return;
    const key = keyOf(text, more.intro);
    const had = all.get(key);
    if (!had) all.set(key, { key, group, text, ...more });
    else if (letters(had) !== letters({ text, ...more })) throw new Error(`Two texts share the name ${key}: "${had.text}" and "${text}"`);
  };

  // Recordings of the tests and of the listening practice
  for (const set of EXAM_SETS) {
    for (const i of [...set.part1.items, ...set.part4.items]) add('exam', i.script, { intro: i.question, level: 'B1' });
    for (const p of [set.part2, set.part3]) add('exam', p.script, { level: 'B1' });
  }
  add('exam', SOUND_CHECK);
  add('exam', HELLO);
  for (const ex of LISTENING_EXERCISES) add('listening', ex.script, { level: ex.level });

  // Dictionary
  for (const w of VOCABULARY) add('word', w.en, { level: BANDS[w.band], pos: [w.partOfSpeech] });
  for (const w of VOCABULARY) add('example', w.example, { level: BANDS[w.band] });
  for (const t of VOCAB_TOPICS) for (const w of t.words) add('word', w.en);
  for (const t of CONVERSATION_TOPICS) for (const w of t.keyVocabulary) add('word', w.en);
  for (const p of PHRASAL_VERBS) add('word', p.verb, { level: p.level, pos: ['verb'] });
  for (const c of COLLOCATIONS) add('word', c.full, { level: c.level, pos: ['verb'] });
  for (const i of IDIOMS) add('word', i.idiom);
  for (const v of IRREGULAR_VERBS) add('forms', sayForms(v), { pos: [v.base, v.past, v.pastParticiple].flatMap((f, i) => forms(f).map(() => ['VB', 'VBD', 'VBN'][i])) });
  for (const f of WORD_FAMILIES) add('forms', f.forms.map((w) => w.word).join(', '), { pos: f.forms.map((w) => w.pos) });
  for (const c of CONFUSABLE_PAIRS) add('forms', `${c.wordA}, ${c.wordB}`);

  // The right sentence after an exercise
  for (const ex of LISTENING_EXERCISES) for (const q of ex.questions) add('exercise', listeningTask(ex, q, false).model, { level: ex.level });
  for (const module of DRILL_MODULES) {
    for (const entry of (await loadSource(module)).entries) {
      const task = entry.make();
      for (const text of [spoken(task), task.model, task.kind === 'card' ? task.backNote : undefined]) add('exercise', text, { level: entry.level });
    }
  }

  // Lessons and rules
  for (const c of CHAPTERS) for (const [en] of c.examples) add('rule', unmarked(en).replace(' → ', '. '), { level: c.level });
  for (const t of TENSES) for (const en of [...t.yes, t.no, t.ask, ...t.examples.map((e) => e.en)]) add('rule', unmarked(en), { level: t.level });
  for (const t of GRAMMAR_REFERENCE) for (const e of t.examples) add('rule', e.en, { level: t.level });
  for (const t of CONDITIONAL_TYPES) for (const e of t.examples) add('rule', e.en);
  for (const r of PASSIVE_RULES) for (const en of [r.activeExample, r.passiveExample]) add('rule', en);
  for (const r of REPORTED_SPEECH_RULES) for (const en of [r.directExample, r.reportedExample]) add('rule', en);
  for (const c of CONFUSABLE_PAIRS) for (const en of [c.exampleA, c.exampleB]) add('rule', en, { level: c.level });
  for (const e of CZECH_ERRORS) add('rule', e.correctEn);

  // Speaking and writing
  for (const t of CONVERSATION_TOPICS) {
    for (const q of t.sampleQuestions) add('talk', q);
    for (const p of t.usefulPhrases) add('talk', p.en);
    add('talk', t.sampleAnswer);
  }
  for (const t of VOCAB_TOPICS) for (const p of t.usefulPhrases) add('talk', p.en);
  for (const t of WRITING_TEMPLATES) {
    for (const p of t.usefulPhrases) add('talk', p.en);
    add('talk', t.example);
  }

  // Words as they stand in the texts, for a tap on them
  for (const [en] of GLOSSARY) add('word', en);
  for (const text of [
    ...READING_TEXTS.map((t) => t.text),
    ...LISTENING_EXERCISES.map((x) => x.script),
    ...EXAM_SETS.flatMap((s) => english(s)),
    ...CONVERSATION_TOPICS.map((t) => t.sampleAnswer),
    ...WRITING_TEMPLATES.map((t) => t.example),
  ]) {
    for (const w of words(text)) if (lookup(w) && !all.has(keyOf(w.toLowerCase()))) add('word', /^\p{Lu}\p{Ll}/u.test(w) ? w.toLowerCase() : w);
  }
  return [...all.values()];
}
