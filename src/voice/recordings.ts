/**
 * Recordings made in advance (tools/hlas) and stored in public/audio: they sound the same to
 * everybody and work where the browser has no English voice. A recording is downloaded when it is
 * needed and then kept in the browser, so it can be played without the internet as well.
 */
import { KEY_LENGTH, keyOf } from './text';

const FOLDER = `${import.meta.env.BASE_URL}audio/`;
const STORE = 'anglictina-nahravky';
/** The speed of speech in the settings at which a recording sounds just as it was made. */
export const NATURAL = 0.9;

/* ─── What is recorded ───────────────────────────────────────────── */

let known: ReadonlySet<string> | null = null;
let loading: Promise<void> | null = null;
let loaded = false;
/** Seconds of the longer ones: tests and listening practice. */
const lengths = new Map<string, number>();
/** Recordings already in the browser. */
const stored = new Set<string>();
let storeName = '';

/** Load the list written by tools/hlas: a version that changes when a recording is made again, the names of all, the lengths of the long ones. */
export function loadRecordings(): Promise<void> {
  loading ??= import('./recorded.txt?raw')
    .then(async ({ default: list }) => {
      const [version, keys, long] = list.trim().split('\n');
      known = new Set(keys?.match(new RegExp(`.{${KEY_LENGTH}}`, 'g')));
      for (const [, key, seconds] of long?.matchAll(/(\w+):([\d.]+)/g) ?? []) lengths.set(key, Number(seconds));
      storeName = `${STORE}-${version}`;
      await rememberStored();
    })
    .catch(() => {
      known = new Set();
    })
    .finally(() => {
      loaded = true;
    });
  return loading;
}

export const recordingsReady = () => loaded;

/** Which recordings does the browser keep? Without the internet only those can be played. */
async function rememberStored() {
  if (!('caches' in window)) return;
  try {
    const store = await caches.open(storeName);
    for (const request of await store.keys()) {
      const key = request.url.slice(-KEY_LENGTH - 4, -4);
      if (known?.has(key)) stored.add(key);
      else void store.delete(request); // nothing reads it any more
    }
    void caches.keys().then((names) => names.filter((name) => name.startsWith(STORE) && name !== storeName).forEach((name) => void caches.delete(name)));
  } catch {
    /* private window */
  }
}

/** The recording of a text; "Apple" at the beginning of a sentence is the same word as "apple". */
export function recordingOf(text: string, intro?: string): string | undefined {
  if (!known?.size) return undefined;
  const key = keyOf(text, intro);
  if (known.has(key)) return key;
  const lower = text.toLowerCase();
  if (intro || /\s/.test(text) || lower === text) return undefined;
  const small = keyOf(lower);
  return known.has(small) ? small : undefined;
}

export const isStored = (key: string) => stored.has(key);
export const secondsOf = (key: string) => lengths.get(key);

/* ─── Getting them ───────────────────────────────────────────────── */

/** `keep` = wait until it is safely in the browser, too. */
async function download(key: string, keep = false): Promise<Blob> {
  const url = `${FOLDER}${key[0]}/${key}.mp3`;
  const store = 'caches' in window ? await caches.open(storeName).catch(() => null) : null;
  const had = await store?.match(url).catch(() => undefined);
  if (had) return had.blob();
  const res = await fetch(url);
  if (!res.ok || !res.headers.get('content-type')?.startsWith('audio')) throw new Error(`recording ${key}: ${res.status}`);
  const kept = store?.put(url, res.clone()).then(() => stored.add(key), () => {});
  const blob = await res.blob();
  if (keep) await kept;
  return blob;
}

/** Sounds ready to be played, the last ones used at the end. */
const ready = new Map<string, Promise<string>>();
const KEPT = 60;

function sound(key: string): Promise<string> {
  const had = ready.get(key);
  ready.delete(key);
  const url = had ?? download(key).then((blob) => URL.createObjectURL(blob));
  ready.set(key, url);
  url.catch(() => ready.delete(key));
  if (ready.size > KEPT) {
    const [oldest, old] = ready.entries().next().value!;
    ready.delete(oldest);
    void old.then((u) => URL.revokeObjectURL(u), () => {});
  }
  return url;
}

/** Get recordings before they are needed: a few at a time, in the order in which they will be heard. */
export async function prepareRecordings(keys: Iterable<string>, { parallel = 3, onEach }: { parallel?: number; onEach?: (ok: boolean) => boolean | void } = {}): Promise<void> {
  const queue = [...new Set(keys)].filter((k) => !stored.has(k));
  const worker = async () => {
    for (let key = queue.shift(); key; key = queue.shift()) {
      const name = key;
      const ok = await download(name, true).then(() => stored.has(name), () => false);
      if (onEach?.(ok) === false) queue.length = 0;
      // Without the internet there is no point in trying the rest.
      if (!ok && !navigator.onLine) queue.length = 0;
    }
  };
  await Promise.all(Array.from({ length: parallel }, worker));
}

/* ─── Playing ────────────────────────────────────────────────────── */

/** done = played to the end, stopped = something interrupted it, failed = it could not be got or played */
export type Ending = 'done' | 'stopped' | 'failed';

/** Seconds, as if played at the natural speed. */
export interface Place {
  at: number;
  length: number;
}

export interface PlayOptions {
  rate?: number;
  onPlace?: (place: Place) => void;
  /** Can be paused: a pause from outside (a call, headphones pulled out) then does not end it. */
  onHold?: (held: boolean) => void;
}

let audio: HTMLAudioElement | null = null;
let current: { end: (how: Ending) => void; onHold?: (held: boolean) => void } | null = null;
let turn = 0;

/** A few samples of silence. */
const SILENCE = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQQAAAAAAAAA';

function element(): HTMLAudioElement {
  if (!audio) {
    const a = new Audio();
    a.preload = 'auto';
    a.addEventListener('pause', () => {
      // The event of our own pause may come when the next recording is already playing.
      if (!a.paused || a.ended || !current) return;
      if (current.onHold) current.onHold(true);
      else current.end('stopped');
    });
    a.addEventListener('playing', () => current?.onHold?.(false));
    a.addEventListener('ended', () => current?.end('done'));
    a.addEventListener('error', () => current?.end('failed'));
    audio = a;
  }
  return audio;
}

/** An iPhone plays by itself only through an element that was started by a touch once. */
function unlock() {
  const a = element();
  if (a.src) return;
  a.src = SILENCE;
  a.play().catch(() => {});
}
if (typeof window !== 'undefined') for (const type of ['touchend', 'click', 'keydown']) window.addEventListener(type, unlock, { once: true, capture: true });

export async function playRecording(key: string, { rate = NATURAL, onPlace, onHold }: PlayOptions = {}): Promise<Ending> {
  stopRecording();
  const mine = turn;
  let url: string;
  try {
    url = await sound(key);
  } catch {
    return mine === turn ? 'failed' : 'stopped';
  }
  if (mine !== turn) return 'stopped';
  const a = element();
  return new Promise<Ending>((resolve) => {
    let frame = 0;
    const end = (how: Ending) => {
      current = null;
      cancelAnimationFrame(frame);
      resolve(how);
    };
    current = { end, onHold };
    a.src = url;
    a.preservesPitch = true;
    setSpeed(rate);
    a.play().catch((e: DOMException) => {
      // Blocked until the first touch of the page: silence, but nothing is wrong with the recording.
      if (mine === turn && current?.end === end) end(e.name === 'NotAllowedError' || e.name === 'AbortError' ? 'stopped' : 'failed');
    });
    if (onPlace) {
      const watch = () => {
        if (a.duration > 0) onPlace({ at: a.currentTime, length: a.duration });
        frame = requestAnimationFrame(watch);
      };
      watch();
    }
  });
}

export function stopRecording() {
  turn++;
  const was = current;
  current = null;
  if (audio && !audio.paused) audio.pause();
  was?.end('stopped');
}

/* Controls of the recording that is playing */

export function setSpeed(rate: number) {
  if (!audio) return;
  audio.defaultPlaybackRate = rate / NATURAL;
  audio.playbackRate = rate / NATURAL;
}

export function holdRecording(on: boolean) {
  if (!audio || !current) return;
  if (on) audio.pause();
  else void audio.play().catch(() => {});
}

export function goTo(at: number) {
  if (audio && current && audio.duration > 0) audio.currentTime = Math.max(0, Math.min(audio.duration - 0.05, at));
}
