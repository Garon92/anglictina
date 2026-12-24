import { beforeAll, describe, expect, it } from 'vitest';
import { checkFix, checkGaps, checkOrder, checkText, rightAnswer, toAnswer } from './check';
import { DRILL_MODULES, loadSource, storedTask } from './registry';
import { filterEntries, pickRound } from './round';
import { spoken } from './spoken';
import { countGaps, fillGaps, gapAnswers, mergeGaps, norm, partsFor } from './text';
import type { Source, Task } from './types';
import { getModule } from '../modules';
import type { MistakeItem } from '../types';
import { wordTask } from './build/words';
import { VOCABULARY } from '../data/vocabulary';

const sources: Source[] = [];
const all: { module: string; id: string; task: Task }[] = [];

beforeAll(async () => {
  for (const m of DRILL_MODULES) {
    const source = await loadSource(m);
    sources.push(source);
    for (const e of source.entries) all.push({ module: m, id: e.id, task: e.make() });
  }
});

const where = (x: { module: string; id: string }) => `${x.module}:${x.id}`;

describe('building tasks from the data', () => {
  it('covers every module with exercises', () => {
    expect(all.length).toBeGreaterThan(1500);
    for (const s of sources) {
      expect(s.entries.length, s.module).toBeGreaterThan(20);
      expect(getModule(s.module)?.tracked, s.module).toBe(true);
    }
  });

  it('gives every task a unique id, the right module, an instruction and an explanation or a model', () => {
    for (const s of sources) expect(new Set(s.entries.map((e) => e.id)).size, s.module).toBe(s.entries.length);
    for (const x of all) {
      expect(x.task.id, where(x)).toBe(x.id);
      expect(x.task.module, where(x)).toBe(x.module);
      expect(x.task.ask.trim(), where(x)).not.toBe('');
      expect(x.task.prompt.trim(), where(x)).not.toBe('');
      expect(!!(x.task.explanation || x.task.model), where(x)).toBe(true);
    }
  });

  it('every choice has exactly one right option and no duplicates', () => {
    for (const x of all) {
      if (x.task.kind !== 'choice') continue;
      const { options, right } = x.task;
      expect(options.length, where(x)).toBeGreaterThanOrEqual(2);
      expect(right, where(x)).toBeGreaterThanOrEqual(0);
      expect(options[right], where(x)).toBeTruthy();
      expect(new Set(options.map(norm)).size, where(x)).toBe(options.length);
    }
  });

  it('accepts its own right answer and nothing silly', () => {
    for (const x of all) {
      const t = x.task;
      if (t.kind === 'text') {
        for (const a of t.answer.split('|')) expect(checkText(t, a), `${where(x)} ${a}`).toBe(true);
        if (t.model && t.form === 'sentence') expect(checkText(t, t.model), where(x)).toBe(true);
        expect(checkText(t, 'xyz'), where(x)).toBe(false);
        expect(checkText(t, ' '), where(x)).toBe(false);
      } else if (t.kind === 'gaps') {
        expect(t.variants.length, where(x)).toBeGreaterThan(0);
        for (const v of t.variants) {
          expect(v.length, where(x)).toBe(countGaps(t.prompt));
          expect(checkGaps(t, v), where(x)).toBe(true);
        }
        expect(checkGaps(t, t.variants[0].map(() => 'xyz')), where(x)).toBe(false);
      } else if (t.kind === 'order') {
        const right = t.answer.replace(/[.!?]+$/, '').replace(/,/g, '').split(/\s+/);
        expect([...t.words].map(norm).sort(), where(x)).toEqual(right.map(norm).sort());
        expect(checkOrder(t, right), where(x)).toBe(true);
        expect(checkOrder(t, right.slice(1)), where(x)).toBe(false);
      } else if (t.kind === 'fix') {
        expect(t.span.length, where(x)).toBeGreaterThan(0);
        expect(t.span.some((i) => t.tokens[i].word), where(x)).toBe(true);
        for (const a of t.answer.split('|')) expect(checkFix(t, a), where(x)).toBe(true);
        expect(checkFix(t, t.wrong), where(x)).toBe(false);
      }
    }
  });

  it('a gap task shows exactly the gaps it asks for', () => {
    for (const x of all) {
      const t = x.task;
      if (t.kind === 'text') expect(countGaps(t.prompt), where(x)).toBe(t.form === 'gap' ? 1 : 0);
      if (t.kind === 'choice' && countGaps(t.prompt) > 1) {
        for (const o of t.options) expect(partsFor(o, countGaps(t.prompt)), `${where(x)} ${o}`).not.toBeNull();
      }
    }
  });

  it('model sentences are whole: no gaps, no brackets with hints, normal spacing', () => {
    for (const x of all) {
      if (!x.task.model) continue;
      expect(x.task.model, where(x)).not.toMatch(/_{2,}|\s{2,}|\s[.,!?]/);
      if (x.task.kind === 'text' && x.task.form === 'gap') expect(x.task.model, where(x)).not.toMatch(/[()]/);
      expect(x.task.model[0], where(x)).toBe(x.task.model[0].toUpperCase());
    }
  });

  it('reads all three forms of an irregular verb, whatever was asked', () => {
    const verbs = all.filter((x) => x.module === 'irregular_verbs');
    expect(verbs.length).toBeGreaterThan(0);
    for (const x of verbs) expect(spoken(x.task), where(x)).toMatch(/^[^,]+, [^,]+, [^,]+$/);
  });

  it('every filter value leads to some exercises', () => {
    for (const s of sources) {
      for (const f of s.filters) {
        expect(f.options.length, `${s.module} ${f.id}`).toBeGreaterThan(1);
        for (const o of f.options) expect(filterEntries(s, { [f.id]: o.value }).length, `${s.module} ${f.id}=${o.value}`).toBeGreaterThan(0);
      }
    }
  });
});

describe('mistakes', () => {
  it('a stored mistake can be asked again even without the original data', () => {
    for (const x of all) {
      const a = toAnswer(x.task, { correct: false, user: 'x' });
      const m: MistakeItem = {
        key: `${x.module}:${x.id}`, module: x.module, category: a.category ?? '', prompt: a.prompt, kind: a.kind!, options: a.options,
        answer: a.answer, accept: a.accept, explanation: a.explanation, context: a.context,
        lastWrong: 'x', wrongCount: 1, rightStreak: 0, createdAt: 0, updatedAt: 0, dueAt: 0,
      };
      const t = storedTask(m);
      expect(rightAnswer(t), where(x)).toBeTruthy();
      if (t.kind === 'choice') expect(t.options[t.right], where(x)).toBe(a.answer);
      if (t.kind === 'text') expect(checkText(t, a.answer.split('|')[0]), where(x)).toBe(true);
      if (t.kind === 'gaps') expect(checkGaps(t, t.variants[0]), where(x)).toBe(true);
    }
  });
});

describe('gaps', () => {
  it('splits answers by gaps', () => {
    expect(partsFor('has ... gone', 2)).toEqual(['has', 'gone']);
    expect(partsFor('- / the / the', 3)).toEqual(['-', 'the', 'the']);
    expect(partsFor('is shining ... are singing', 4)).toEqual(['is', 'shining', 'are', 'singing']);
    expect(partsFor('goes', 1)).toEqual(['goes']);
    expect(partsFor('a b c', 2)).toBeNull();
  });
  it('fills gaps and drops hints', () => {
    expect(fillGaps('She ___ (go) to school every day.', ['goes'])).toBe('She goes to school every day.');
    expect(fillGaps('My bike ___ yesterday. (STEAL)', ['was stolen'])).toBe('My bike was stolen yesterday.');
    expect(fillGaps('I love ___ chocolate.', ['–'])).toBe('I love chocolate.');
    expect(mergeGaps('I ___ ___ this film ___ times.')).toBe('I ___ this film ___ times.');
    expect(gapAnswers('___ she ___ (speak) French?', 'Does ... speak|Does she speak')).toEqual([['Does', 'speak']]);
  });
});

describe('rounds', () => {
  const entries = Array.from({ length: 30 }, (_, i) => ({ id: `e${i}`, level: (['B1', 'A1', 'A2'] as const)[i % 3], make: () => all[0].task }));
  it('prefers exercises that were not seen yet, then the oldest', () => {
    const seen = Object.fromEntries(entries.slice(0, 20).map((e, i) => [e.id, 100 + i]));
    const round = pickRound(entries, 12, seen).map((e) => e.id);
    for (const e of entries.slice(20)) expect(round).toContain(e.id);
    expect(round).toContain('e0');
    expect(round).toContain('e1');
  });
  it('starts with the easier ones', () => {
    const levels = pickRound(entries, 30).map((e) => e.level);
    expect(levels).toEqual([...levels].sort());
  });
});

describe('questions from the main deck', () => {
  it('never offers a synonym as a wrong option', () => {
    for (const w of VOCABULARY.filter((_, i) => i % 37 === 0)) {
      for (const dir of ['en', 'cs'] as const) {
        const t = wordTask(w, dir);
        if (t.kind !== 'choice') throw new Error('kind');
        expect(t.options.length, w.id).toBe(4);
        expect(t.options[t.right], w.id).toBe(dir === 'en' ? w.cs : w.en);
      }
    }
  });
});
