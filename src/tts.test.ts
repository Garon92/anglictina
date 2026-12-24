import { describe, expect, it } from 'vitest';
import { chunks, pickVoices, speakable, voiceLabel, voiceScore } from './tts';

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
