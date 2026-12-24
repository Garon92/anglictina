import { beforeAll, describe, expect, it } from 'vitest';
import { everythingSaid, type Said } from './catalog';
import list from './recorded.txt?raw';
import { KEY_LENGTH } from './text';

/** Recordings are made on one computer (tools/hlas), so a new sentence may wait for its own; the browser reads it until then. */
const MAY_WAIT = 0.02;

const files = Object.keys(import.meta.glob('/public/audio/*/*.mp3')).map((path) => path.slice('/public/audio/'.length));
const [version, names = '', long = ''] = list.trim().split('\n');
const recorded = new Set(names.match(new RegExp(`.{${KEY_LENGTH}}`, 'g')));

describe('recordings', () => {
  let said: Said[];
  let missing: Said[];
  beforeAll(async () => {
    said = await everythingSaid(); // throws when two texts share a name
    missing = said.filter((s) => !recorded.has(s.key));
  }, 60_000);

  it('exist for every test and every listening exercise, with their length', () => {
    const listening = (s: Said) => s.group === 'exam' || s.group === 'listening';
    expect(missing.filter(listening).map((s) => s.text)).toEqual([]);
    const seconds = new Map([...long.matchAll(/(\w+):([\d.]+)/g)].map((m) => [m[1], Number(m[2])]));
    for (const s of said.filter(listening)) expect(seconds.get(s.key), s.text).toBeGreaterThan(1);
  });

  it('exist for almost everything else', () => {
    expect(missing.length / said.length, `run tools/hlas: ${missing.slice(0, 20).map((s) => s.text).join(' | ')}`).toBeLessThan(MAY_WAIT);
  });

  it('are the files in public/audio, nothing more and nothing less', () => {
    expect(version).toMatch(/^[0-9a-f]{8}$/);
    expect(files.sort()).toEqual([...recorded].map((key) => `${key[0]}/${key}.mp3`).sort());
  });
});
