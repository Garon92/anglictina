/** Words the learner writes down. The storage key and format are shared with backups and old versions. */
import { useSyncExternalStore } from 'react';

const STORAGE_KEY = 'anglictina_custom_words';
const EVENT = 'anglictina:own-words';

export interface OwnWord {
  id: string;
  en: string;
  cs: string;
  addedAt: number;
}

let cache: OwnWord[] | null = null;

function read(): OwnWord[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((w): w is OwnWord => !!w && typeof w === 'object' && typeof (w as OwnWord).en === 'string' && typeof (w as OwnWord).cs === 'string')
      .map((w, i) => ({ ...w, id: String(w.id ?? `cw_legacy_${i}`), addedAt: Number(w.addedAt) || 0 }))
      .sort((a, b) => b.addedAt - a.addedAt);
  } catch {
    return [];
  }
}

/** Newest first. */
export const getOwnWords = (): OwnWord[] => (cache ??= read());

/** False when the browser refused to store the list. */
export function saveOwnWords(words: OwnWord[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(words));
  } catch {
    return false;
  }
  cache = null;
  window.dispatchEvent(new Event(EVENT));
  return true;
}

function subscribe(cb: () => void) {
  const other = (e: StorageEvent) => {
    if (e.key !== STORAGE_KEY && e.key !== null) return;
    cache = null;
    cb();
  };
  window.addEventListener(EVENT, cb);
  window.addEventListener('storage', other);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener('storage', other);
  };
}

export const useOwnWords = () => useSyncExternalStore(subscribe, getOwnWords);

const norm = (s: string) => s.trim().toLowerCase();
const keyOf = (w: { en: string; cs: string }) => `${norm(w.en)}|${norm(w.cs)}`;

/** Add words that are not in the list yet; returns how many were new (null = could not be saved). */
export function addOwnWords(words: readonly { en: string; cs: string }[]): number | null {
  const list = getOwnWords();
  const known = new Set(list.map(keyOf));
  const now = Date.now();
  const added: OwnWord[] = [];
  for (const w of words) {
    const word = { en: w.en.trim(), cs: w.cs.trim() };
    if (!word.en || !word.cs || known.has(keyOf(word))) continue;
    known.add(keyOf(word));
    // One millisecond apart keeps the pasted order in a list sorted from the newest.
    added.push({ ...word, id: `cw_${now.toString(36)}_${Math.random().toString(36).slice(2, 7)}`, addedAt: now - added.length });
  }
  if (added.length === 0) return 0;
  return saveOwnWords([...added, ...list]) ? added.length : null;
}

const HEADER_EN = new Set(['english', 'anglicky', 'angličtina', 'en']);
const HEADER_CS = new Set(['czech', 'česky', 'cesky', 'čeština', 'cs', 'cz']);
const strip = (s: string) => s.trim().replace(/^"(.*)"$/, '$1').trim();

/** Pasted lines "dog - pes"; a tab, semicolon, equals sign or a single comma work as well. */
export function parseWordList(raw: string): { en: string; cs: string }[] {
  const out: { en: string; cs: string }[] = [];
  for (const line of raw.split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const parts =
      /^(.+?)\t+(.+)$/.exec(t) ?? /^([^;]+);(.+)$/.exec(t) ?? /^(.+?)\s+[-–—=]\s+(.+)$/.exec(t) ?? /^([^=]+)=(.+)$/.exec(t) ?? /^([^,]+),([^,]+)$/.exec(t);
    if (!parts) continue;
    const en = strip(parts[1]);
    const cs = strip(parts[2].replace(/[;\t]+$/, ''));
    if (!en || !cs || (out.length === 0 && HEADER_EN.has(norm(en)) && HEADER_CS.has(norm(cs)))) continue;
    out.push({ en, cs });
  }
  return out;
}
