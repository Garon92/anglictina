import { describe, expect, it } from 'vitest';
import { getModule, moduleStats, MODULES } from './modules';
import type { DrillSession } from './types';

describe('modules', () => {
  it('have unique ids and paths', () => {
    expect(new Set(MODULES.map((m) => m.id)).size).toBe(MODULES.length);
    expect(new Set(MODULES.map((m) => m.path)).size).toBe(MODULES.length);
  });

  it('keeps the ids used in stored sessions and mistakes', () => {
    for (const id of ['vocab', 'grammar', 'articles', 'prepositions', 'irregular_verbs', 'passive_voice', 'mixed', 'speed', 'matching', 'favorites_quiz']) {
      expect(getModule(id), id).toBeDefined();
    }
  });

  it('sums up practice, sessions of the first version by their tags', () => {
    const old = { date: '2026-01-01', type: 'grammar', startedAt: 1, totalItems: 5, correctItems: 5, tags: ['articles'] } as DrillSession;
    const now: DrillSession = { date: '2026-01-02', type: 'articles', module: 'articles', startedAt: 1, endedAt: 2, totalItems: 5, correctItems: 1, tags: ['articles'] };
    expect(moduleStats([old, now]).articles).toEqual({ sessions: 2, total: 10, correct: 6, lastDay: '2026-01-02' });
  });
});
