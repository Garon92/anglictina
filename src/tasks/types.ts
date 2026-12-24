import type { MistakeItem } from '../types';

type Lang = 'en' | 'cs';
export type Level = 'A1' | 'A2' | 'B1';

/**
 * One exercise as it appears on the screen, whatever module it comes from. Builders in ./build turn
 * the data files into tasks; TaskView shows them; the same task is used in drills, quizzes, the daily
 * lesson and when a mistake comes back.
 */
interface TaskBase {
  /** Stable id of the exercise inside its module — together they are the key of a saved mistake. */
  id: string;
  module: string;
  category: string;
  level?: Level;
  /** Short Czech instruction. */
  ask: string;
  /** The sentence, word or question; "___" marks a gap. */
  prompt: string;
  lang: Lang;
  /** The prompt is a single word or phrase (set large). */
  headword?: boolean;
  /** Line above the prompt: the sentence to rewrite, the direct speech… */
  source?: string;
  /** Language of `source` (guessed when missing). */
  sourceLang?: Lang;
  /** Given word that must be used (key word, base word). */
  given?: string;
  /** Recording to listen to: plain text or a script with "M:" / "W:" lines. */
  audio?: string;
  /** Text the question belongs to (when a mistake from reading comes back on its own). */
  passage?: { title: string; text: string };
  /** Help the learner can ask for before answering. */
  hint?: string;
  explanation?: string;
  /** The whole right sentence: shown and read aloud after answering. */
  model?: string;
  modelCs?: string;
  /** Differences in how the task is remembered in the list of mistakes. */
  saved?: Partial<Pick<MistakeItem, 'prompt' | 'context' | 'answer' | 'accept'>>;
}

/** Pick one of the options. */
export interface ChoiceTask extends TaskBase {
  kind: 'choice';
  options: string[];
  right: number;
  optionsLang: Lang;
  /** Offer "Nevím", so nobody has to guess (test of the level). */
  skip?: boolean;
}

/** Type a word into the gap, a word, or a whole sentence. */
export interface TextTask extends TaskBase {
  kind: 'text';
  form: 'gap' | 'word' | 'sentence';
  /** Right answer; alternatives separated by "|". */
  answer: string;
  accept?: string[];
  /** Module-specific check (default: tolerant comparison with answer and accept). */
  check?: (user: string) => boolean;
  /** Free translation: the learner may claim the answer was right as well. */
  claim?: boolean;
  claimLabel?: string;
  /** Meaningful remark on the answer ("You did not use the given word"). */
  remark?: (user: string, correct: boolean) => string | undefined;
}

/** Several gaps in one sentence, typed or filled from a small bank. */
export interface GapsTask extends TaskBase {
  kind: 'gaps';
  /** One accepted combination per variant, one string per gap. */
  variants: string[][];
  /** Fixed choices for every gap (articles). */
  bank?: string[];
}

/** Put the words in order. */
export interface OrderTask extends TaskBase {
  kind: 'order';
  /** Words as displayed, in shuffled order. */
  words: string[];
  /** Final punctuation, added automatically. */
  end: string;
  answer: string;
  accept: string[];
}

export interface FixToken {
  text: string;
  word: boolean;
  spaceBefore: boolean;
}

/** Tap the wrong word, then correct it. */
export interface FixTask extends TaskBase {
  kind: 'fix';
  tokens: FixToken[];
  /** Indices of tokens that belong to the mistake. */
  span: number[];
  /** The wrong part as written. */
  wrong: string;
  answer: string;
  accept: string[];
}

/** Turn the card and say honestly whether you knew it. */
export interface CardTask extends TaskBase {
  kind: 'card';
  /** Main lines of the other side. */
  back: string;
  backLang: Lang;
  backNote?: string;
  /** What to read aloud (default: the English side). */
  say?: string;
}

export type Task = ChoiceTask | TextTask | GapsTask | OrderTask | FixTask | CardTask;

/** What the learner answered. */
export interface Outcome {
  correct: boolean;
  /** The answer in words, for the list of mistakes. */
  user: string;
}

/** An exercise that can be turned into a task (options are shuffled at that moment). */
export interface Entry {
  id: string;
  level?: Level;
  /** Value for the topic filter. */
  topic?: string;
  /** Value for the kind-of-exercise filter. */
  mode?: string;
  make: () => Task;
}

interface FilterDef {
  id: 'level' | 'topic' | 'mode';
  label: string;
  /** Name of the "no filter" choice; missing = one of the options is always selected. */
  all?: string;
  options: { value: string; label: string }[];
}

/** Everything a practice page needs to know about one module. */
export interface Source {
  module: string;
  entries: Entry[];
  filters: FilterDef[];
}
