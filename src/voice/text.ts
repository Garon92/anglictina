/** English text on its way to the ear: what is read, who says it and what its recording is called. */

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

/* ─── Scripts with speakers ──────────────────────────────────────── */

export type Speaker = 'M' | 'W' | 'N';

export interface ScriptLine {
  speaker: Speaker;
  text: string;
}

/** "M:" a man, "W:" a woman, "N:" or nothing the narrator; one line = one turn. */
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

/* ─── Names of recordings ────────────────────────────────────────── */

/** cyrb53: a short and even hash, the same in the browser and in the tool that makes the recordings. */
function hash(s: string): number {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return 4294967296 * (2097151 & b) + (a >>> 0);
}

export const KEY_LENGTH = 6;

/** Name of the recording of a text; it depends on the words alone, so a changed sentence never plays an old sound. */
export function keyOf(script: string, intro?: string): string {
  const lines = parseScript(script);
  const plain = !intro && lines.every((l) => l.speaker === 'N');
  const said = plain
    ? speakable(lines.map((l) => l.text).join(' '))
    : [...(intro ? [`N: ${speakable(intro)}`] : []), ...lines.map((l) => `${l.speaker}: ${speakable(l.text)}`)].join('\n');
  return hash(said).toString(36).padStart(KEY_LENGTH, '0').slice(-KEY_LENGTH);
}

/* ─── Sentences of the app itself ────────────────────────────────── */

export const SOUND_CHECK = 'Hello. This is a sound check. Can you hear me well?';
export const HELLO = 'Hello! How are you today?';
