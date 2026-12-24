/**
 * Text-to-speech helpers (Web Speech API).
 * - speak(): a word, a sentence or a longer text; resolves when finished (also when interrupted)
 * - speakScript(): listening scripts with speaker tags "M:" / "W:" / "N:", read by different
 *   voices (or at least at a different pitch) for men and women.
 */

let selectedVoice: SpeechSynthesisVoice | null = null;
let preferredName = '';

export function ttsSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

/* ─── Voices ─────────────────────────────────────────────────────── */

type VoiceInfo = Pick<SpeechSynthesisVoice, 'name' | 'lang' | 'localService'>;

/** macOS/iOS novelty voices (sound effects, singing…) — useless for learning English. */
const NOVELTY = /^(albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|good news|hysterical|jester|junior|organ|pipe organ|superstar|trinoids|whisper|wobble|zarvox|ralph|fred|kathy|grandma|grandpa|rocko|shelley|flo|sandy|eddy|reed)\b/i;

/** The more natural a voice sounds, the higher the number; British English first. */
export function voiceScore({ name, lang, localService }: VoiceInfo, online = true): number {
  let s = 0;
  if (/natural|neural/i.test(name)) s += 40;
  else if (/premium/i.test(name)) s += 36;
  else if (/enhanced/i.test(name)) s += 30;
  else if (/^google/i.test(name)) s += 20;
  else if (/\b(daniel|serena|kate|arthur|martha|samantha|karen|moira)\b/i.test(name)) s += 8;
  if (/compact|espeak/i.test(name)) s -= 20;
  if (/^en[-_]gb/i.test(lang)) s += 12;
  else if (/^en[-_]us/i.test(lang)) s += 6;
  else if (/^en[-_](au|ie|ca|nz)/i.test(lang)) s += 3;
  if (!localService && !online) s -= 100;
  return s;
}

const ACCENTS: Record<string, string> = {
  GB: 'britská', US: 'americká', AU: 'australská', IE: 'irská', CA: 'kanadská', NZ: 'novozélandská', IN: 'indická', ZA: 'jihoafrická',
};

/** "Microsoft Sonia Online (Natural) - English (United Kingdom)" → "Sonia, britská výslovnost" */
export function voiceLabel({ name, lang }: Pick<VoiceInfo, 'name' | 'lang'>): string {
  const accent = ACCENTS[/^en[-_]([a-z]{2})/i.exec(lang)?.[1].toUpperCase() ?? ''];
  const short = name
    .replace(/\s+-\s+English.*$/i, '')
    .replace(/^(Microsoft|Google)\s+/i, '')
    .replace(/\s+Online\b/i, '')
    .replace(/\s*\((Natural|Enhanced|Premium|English[^)]*)\)/gi, '')
    .trim();
  return accent ? `${short}, ${accent} výslovnost` : short;
}

export function getAvailableVoices(): SpeechSynthesisVoice[] {
  if (!ttsSupported()) return [];
  return speechSynthesis
    .getVoices()
    .filter((v) => v.lang.toLowerCase().startsWith('en') && !NOVELTY.test(v.name.replace(/\s*\(.*$/, '')))
    .sort((a, b) => voiceScore(b, navigator.onLine) - voiceScore(a, navigator.onLine) || a.name.localeCompare(b.name));
}

export function initTTS(preferredVoiceName?: string): Promise<SpeechSynthesisVoice[]> {
  preferredName = preferredVoiceName ?? '';
  return new Promise((resolve) => {
    if (!ttsSupported()) {
      resolve([]);
      return;
    }
    const done = () => {
      const voices = getAvailableVoices();
      selectedVoice = choose(voices);
      resolve(voices);
    };
    if (getAvailableVoices().length > 0) {
      done();
      return;
    }
    speechSynthesis.addEventListener?.('voiceschanged', done, { once: true });
    setTimeout(done, 1200);
  });
}

const choose = (voices: SpeechSynthesisVoice[]) => voices.find((v) => v.name === preferredName) ?? voices[0] ?? null;

/** Empty name = pick the best one. */
export function setVoiceByName(name: string) {
  preferredName = name;
  selectedVoice = choose(getAvailableVoices());
}

function currentVoice(): SpeechSynthesisVoice | null {
  // Voices read over the internet are silent without it.
  if (!selectedVoice || (!selectedVoice.localService && !navigator.onLine)) return (selectedVoice = choose(getAvailableVoices()));
  return selectedVoice;
}

/* ─── Reading aloud ──────────────────────────────────────────────── */

/** What is read aloud: no "[name]", no dots of an unfinished sentence, "mark / grade" as two words. */
export function speakable(text: string): string {
  return text
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/…|\.{3,}/g, ' ')
    .replace(/\s+[/×]\s+/g, ', ')
    .replace(/([A-Za-z)])\/(?=[A-Za-z(])/g, '$1 or ')
    .replace(/\s+([,.!?;:])/g, '$1')
    .replace(/([,;:])(\s*[,;:.!?])+/g, '$2')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

const CHUNK = 180;

/** Chrome goes silent in the middle of a long text, so it is read in pieces of a few sentences. */
export function chunks(text: string): string[] {
  if (text.length <= CHUNK) return text ? [text] : [];
  const parts = text.split(/([.!?]["”’)]*)\s+(?=["“‘(]?[A-Z])/);
  const out: string[] = [];
  for (let i = 0; i < parts.length; i += 2) {
    const sentence = parts[i] + (parts[i + 1] ?? '');
    const last = out[out.length - 1];
    if (last && last.length + sentence.length < CHUNK) out[out.length - 1] = `${last} ${sentence}`;
    else out.push(sentence);
  }
  return out;
}

/** Utterances being read; kept so that the browser does not throw them away with their events. */
let queue: SpeechSynthesisUtterance[] = [];
/** Ends the promise of what is being read. */
let settle: (() => void) | null = null;

/** Read one text by one voice; resolves at the end or when something else interrupts it. */
function read(text: string, voice: SpeechSynthesisVoice | null, rate: number, pitch = 1): Promise<void> {
  return new Promise((resolve) => {
    queue = chunks(speakable(text)).map((part) => {
      const u = new SpeechSynthesisUtterance(part);
      if (voice) u.voice = voice;
      u.lang = voice?.lang ?? 'en-GB';
      u.rate = rate;
      u.pitch = pitch;
      return u;
    });
    const last = queue[queue.length - 1];
    if (!last) return resolve();
    const end = () => {
      if (settle === end) settle = null;
      resolve();
    };
    settle = end;
    last.onend = end;
    last.onerror = end;
    for (const u of queue) speechSynthesis.speak(u);
  });
}

function silence() {
  queue = [];
  if (ttsSupported()) speechSynthesis.cancel();
  settle?.();
  settle = null;
}

export function speak(text: string, rate = 0.9): Promise<void> {
  if (!ttsSupported()) return Promise.resolve();
  stopSpeaking();
  return read(text, currentVoice(), rate);
}

export function stopSpeaking() {
  activeScript?.stop();
  silence();
}

/* ─── Scripts with speakers ──────────────────────────────────────── */

type Speaker = 'M' | 'W' | 'N';

interface ScriptLine {
  speaker: Speaker;
  text: string;
}

export function parseScript(script: string): ScriptLine[] {
  return script
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const m = /^([MWN]):\s*(.*)$/.exec(l);
      return m ? { speaker: m[1] as Speaker, text: m[2] } : { speaker: 'N' as Speaker, text: l };
    })
    .filter((l) => l.text);
}

const FEMALE = /\b(female|woman|samantha|karen|serena|kate|moira|fiona|tessa|victoria|susan|zira|hazel|libby|sonia|martha|stephanie|emma|amy|olivia|jenny|aria|natasha|catherine|allison|ava|nicky|michelle|hollie|bella|abbi|maisie|clara|emily)\b/i;
const MALE = /\b(male|man|daniel|alex|arthur|oliver|rishi|george|david|mark|ryan|thomas|guy|james|brian|aaron|gordon|lee|alfie|elliot|ethan|noah|christopher|eric|roger|andrew|william|liam|connor|tom|evan|nathan)\b/i;

interface VoicePair<V = SpeechSynthesisVoice> {
  male: V | null;
  female: V | null;
}

/** The best man and woman with the same accent; without such a pair whoever there is. `voices` go best first. */
export function pickVoices<V extends VoiceInfo>(voices: readonly V[]): VoicePair<V> {
  const pair = (list: readonly V[]): VoicePair<V> => ({
    female: list.find((v) => FEMALE.test(v.name)) ?? null,
    male: list.find((v) => MALE.test(v.name) && !FEMALE.test(v.name)) ?? null,
  });
  const accents = [...new Set(voices.map((v) => v.lang.toLowerCase().replace('_', '-')))];
  const pairs = accents.map((a) => pair(voices.filter((v) => v.lang.toLowerCase().replace('_', '-') === a))).filter((p) => p.male && p.female);
  const worth = (p: VoicePair<V>) => voiceScore(p.male!) + voiceScore(p.female!);
  return pairs.sort((x, y) => worth(y) - worth(x))[0] ?? pair(voices);
}

export interface ScriptPlayback {
  done: Promise<void>;
  stop: () => void;
}

let activeScript: ScriptPlayback | null = null;

/**
 * Read a listening script line by line with speaker-specific voices.
 * `onLine` reports the index of the line being spoken (for transcript highlighting).
 */
export function speakScript(
  script: string,
  { rate = 0.92, pauseMs = 350, onLine, intro }: { rate?: number; pauseMs?: number; onLine?: (i: number) => void; intro?: string } = {},
): ScriptPlayback {
  stopSpeaking();
  const lines = parseScript(script);
  const { male, female } = pickVoices(getAvailableVoices());
  const narrator = currentVoice() ?? female ?? male;
  let stopped = false;
  let wake: (() => void) | undefined;

  const line = ({ speaker, text }: ScriptLine) => {
    const own = speaker === 'W' ? female : speaker === 'M' ? male : null;
    // One voice for everybody: a man and a woman differ at least in pitch.
    const pitch = own || speaker === 'N' ? 1 : speaker === 'W' ? 1.2 : 0.78;
    return read(text, own ?? narrator, rate, pitch);
  };
  const pause = () =>
    new Promise<void>((resolve) => {
      wake = resolve;
      window.setTimeout(resolve, pauseMs);
    });

  const playback: ScriptPlayback = {
    done: Promise.resolve(),
    stop: () => {
      if (activeScript === playback) activeScript = null;
      stopped = true;
      wake?.();
      silence();
      onLine?.(-1);
    },
  };
  activeScript = playback;
  playback.done = (async () => {
    if (!ttsSupported()) return;
    const all: ScriptLine[] = intro ? [{ speaker: 'N', text: intro }, ...lines] : lines;
    for (let i = 0; i < all.length && !stopped; i++) {
      onLine?.(intro ? i - 1 : i);
      await line(all[i]);
      if (!stopped) await pause();
    }
    if (!stopped) onLine?.(-1);
    if (activeScript === playback) activeScript = null;
  })();
  return playback;
}
