import { describe, expect, it } from 'vitest';
import { pickVoices, voiceLabel, voiceScore } from './system';
import { chunks, keyOf, KEY_LENGTH, parseScript, speakable } from './text';

const voice = (name: string, lang: string, localService = true) => ({ name, lang, localService });

describe('what is read aloud', () => {
  it('leaves out what is not meant to be said', () => {
    expect(speakable('Dear [name],')).toBe('Dear,');
    expect(speakable("I'm writing to …")).toBe("I'm writing to");
    expect(speakable('mark / grade')).toBe('mark, grade');
    expect(speakable('he/she')).toBe('he or she');
    expect(speakable('say × tell')).toBe('say, tell');
  });
  it('cuts long texts between sentences only', () => {
    expect(chunks('')).toEqual([]);
    expect(chunks('Short one.')).toEqual(['Short one.']);
    const text = Array.from({ length: 12 }, (_, i) => `Mr Brown opens the shop at 9 a.m. and closes it at ${i} p.m. every day.`).join(' ');
    const parts = chunks(text);
    expect(parts.length).toBeGreaterThan(3);
    expect(parts.join(' ')).toBe(text);
    for (const p of parts) expect(p).toMatch(/^Mr Brown.*every day\.$/);
  });
});

describe('voices', () => {
  const daniel = voice('Daniel', 'en-GB');
  const samantha = voice('Samantha', 'en-US');
  const sonia = voice('Microsoft Sonia Online (Natural) - English (United Kingdom)', 'en-GB', false);
  const ryan = voice('Microsoft Ryan Online (Natural) - English (United Kingdom)', 'en-GB', false);
  it('prefers natural voices, but not without the internet', () => {
    expect(voiceScore(sonia)).toBeGreaterThan(voiceScore(daniel));
    expect(voiceScore(sonia, false)).toBeLessThan(voiceScore(daniel, false));
  });
  it('gives a dialogue a man and a woman with the same accent', () => {
    expect(pickVoices([sonia, daniel, ryan, samantha])).toEqual({ female: sonia, male: daniel });
    expect(pickVoices([samantha, daniel])).toEqual({ female: samantha, male: daniel });
    expect(pickVoices([voice('Google UK English Female', 'en-GB'), voice('Google UK English Male', 'en-GB')]).male?.name).toBe('Google UK English Male');
    expect(pickVoices([])).toEqual({ female: null, male: null });
  });
  it('names voices in a readable way', () => {
    expect(voiceLabel(sonia)).toBe('Sonia, britská výslovnost');
    expect(voiceLabel(voice('Google US English', 'en-US'))).toBe('US English, americká výslovnost');
    expect(voiceLabel(samantha)).toBe('Samantha, americká výslovnost');
  });
});

describe('names of recordings', () => {
  it('depend on what is said, not on how it is written', () => {
    expect(keyOf('I like tea.')).toMatch(new RegExp(`^[0-9a-z]{${KEY_LENGTH}}$`));
    expect(keyOf('I  like tea. ')).toBe(keyOf('I like tea.'));
    expect(keyOf('First line.\nSecond line.')).toBe(keyOf('First line. Second line.'));
    expect(keyOf('N: I like tea.')).toBe(keyOf('I like tea.'));
    expect(keyOf('I like coffee.')).not.toBe(keyOf('I like tea.'));
  });
  it('depend on who says it and on the question before it', () => {
    expect(keyOf('M: Hello.\nW: Hi.')).not.toBe(keyOf('W: Hello.\nM: Hi.'));
    expect(keyOf('M: Hello.', 'Who is it?')).not.toBe(keyOf('M: Hello.'));
  });
  it('knows the speakers', () => {
    expect(parseScript('W: Hi, Tom.\n\nM: Hello.\nThe end.')).toEqual([
      { speaker: 'W', text: 'Hi, Tom.' },
      { speaker: 'M', text: 'Hello.' },
      { speaker: 'N', text: 'The end.' },
    ]);
  });
});
