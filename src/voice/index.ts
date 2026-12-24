/**
 * Reading English aloud: a recording when there is one, else the voice of the browser. Whoever asks
 * learns how it ended, so a text can be shown when nothing was heard.
 */
import { isStored, loadRecordings, NATURAL, playRecording, prepareRecordings, recordingOf, secondsOf, stopRecording, type Ending, type PlayOptions } from './recordings';
import { currentVoice, getAvailableVoices, initTTS, pickVoices, read, setVoiceByName, silence } from './system';
import { parseScript, type ScriptLine } from './text';

export { goTo, holdRecording, isStored, loadRecordings, NATURAL, prepareRecordings, recordingOf, recordingsReady, setSpeed, type Ending, type Place } from './recordings';
export { HELLO, parseScript, SOUND_CHECK } from './text';

/* ─── Whose voice ────────────────────────────────────────────────── */

/** Name of a voice of the browser the learner prefers; empty = recordings. */
let chosen = '';

export function initVoice(name: string) {
  chosen = name;
  void initTTS(name);
  void loadRecordings();
}

export function chooseVoice(name: string) {
  chosen = name;
  setVoiceByName(name);
}

/** A voice chosen on another device may be missing here. */
const recordingsFirst = () => !chosen || !getAvailableVoices().some((v) => v.name === chosen);

/** Will anything be heard? A voice of the browser, or a recording that can be got. */
export function canHear(script?: string, intro?: string): boolean {
  if (getAvailableVoices().some((v) => v.localService || navigator.onLine)) return true;
  if (script === undefined) return navigator.onLine;
  const key = recordingOf(script, intro);
  return !!key && (navigator.onLine || isStored(key));
}

/** Length of a longer recording in seconds, at its natural speed. */
export function lengthOf(script: string, intro?: string): number | undefined {
  const key = recordingsFirst() ? recordingOf(script, intro) : undefined;
  return key ? secondsOf(key) : undefined;
}

/** A text or a script, with the question read before it. */
export type Recorded = readonly [script: string | undefined, intro?: string];

/** Get the recordings of texts that will be read soon, in the order in which they will be heard. */
export function prepare(soon: Iterable<Recorded>) {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
  if (connection?.saveData) return;
  void loadRecordings().then(() => {
    if (!recordingsFirst()) return;
    const keys = [...soon].map(([script, intro]) => script && recordingOf(script, intro)).filter((k): k is string => !!k);
    return prepareRecordings(keys);
  });
}

/* ─── Reading ────────────────────────────────────────────────────── */

/** `rate` 0.9 is the natural speed of the recordings. Place and pauses are known only with a recording. */
interface Options extends PlayOptions {
  /** Read before the script itself (the question in a test). */
  intro?: string;
  /** The voice of the browser: how much of the script has been read, 0–1. */
  onPart?: (part: number) => void;
}

export interface Playback {
  done: Promise<Ending>;
  stop: () => void;
}

const PAUSE = 350;
let turn = 0;

export function stopSpeaking() {
  turn++;
  stopRecording();
  silence();
}

/** Read a sentence or a script with several speakers; whatever is being read goes silent. */
export function speak(script: string, { intro, onPart, ...options }: Options = {}): Playback {
  stopSpeaking();
  const mine = turn;
  const going = () => mine === turn;
  const start = async (): Promise<Ending> => {
    await loadRecordings();
    if (!going()) return 'stopped';
    const key = recordingsFirst() ? recordingOf(script, intro) : undefined;
    if (key) {
      const how = await playRecording(key, options);
      if (how !== 'failed' || !going()) return how;
    }
    if (!currentVoice()) return 'failed';
    await readByBrowser(script, { rate: options.rate, intro, onPart }, going);
    return going() ? 'done' : 'stopped';
  };
  return { done: start(), stop: () => going() && stopSpeaking() };
}

/** Line by line: men and women by different voices, or at least at a different pitch. */
async function readByBrowser(script: string, { rate = NATURAL, intro, onPart }: Options, going: () => boolean) {
  const lines: ScriptLine[] = [...(intro ? [{ speaker: 'N', text: intro } as const] : []), ...parseScript(script)];
  const { male, female } = pickVoices(getAvailableVoices());
  const narrator = currentVoice() ?? female ?? male;
  for (let i = 0; i < lines.length && going(); i++) {
    const { speaker, text } = lines[i];
    const own = speaker === 'W' ? female : speaker === 'M' ? male : null;
    const pitch = own || speaker === 'N' ? 1 : speaker === 'W' ? 1.2 : 0.78;
    onPart?.(i / lines.length);
    await read(text, own ?? narrator, rate, pitch);
    if (going() && i + 1 < lines.length) await new Promise((r) => window.setTimeout(r, PAUSE));
  }
}
