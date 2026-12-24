import type { ExamSession } from '../types';
import { SET_NAMES } from './names';
import { PARTS, PASS_RATIO, type ExamMode, type Subtest } from './structure';

/** Max points of a subtest in a stored attempt (0 = not part of the attempt, null = legacy record). */
function subtestMax(e: ExamSession, sub: Subtest): number | null {
  if (!e.partMax) return null;
  return PARTS.filter((p) => p.subtest === sub).reduce((s, p) => s + (e.partMax?.[p.no - 1] ?? 0), 0);
}

/** "poslech 55, čtení 50, jazyk 40 %" for attempts with more than one subtest. */
export function skillsText(e: ExamSession): string {
  const names: Record<Subtest, string> = { listening: 'poslech', reading: 'čtení', language: 'jazyk' };
  const parts = (Object.keys(names) as Subtest[]).filter((k) => subtestMax(e, k)).map((k) => `${names[k]} ${Math.round(e.scoreBySkill[k])}`);
  return parts.length > 1 ? `${parts.join(', ')} %` : '';
}

function attemptLabel(e: ExamSession): string {
  if (e.mode === 'full') return 'Celý test';
  if (e.mode === 'listening') return 'Poslech';
  if (e.mode === 'reading') return 'Čtení a jazyk';
  if (e.mode === 'part') return 'Trénink části';
  if (e.notes === 'mini-test' || e.mode === 'mini') return 'Mini-test';
  return 'Simulace (starší verze)';
}

/** "Test A", "3. část, Test B", "Poslech, mix". */
export function attemptTitle(e: ExamSession): string {
  const set = e.setId === 'mix' ? 'mix' : SET_NAMES[e.setId ?? ''];
  if (e.mode === 'full' && set) return set === 'mix' ? 'Mix' : set;
  const what = e.mode === 'part' && e.parts?.length === 1 ? `${e.parts[0]}. část` : attemptLabel(e);
  return set ? `${what}, ${set}` : what;
}

/** Score as points for full tests, percentage otherwise. */
export function scoreText(e: ExamSession): string {
  if (e.mode === 'full') return `${Math.round(e.scoreTotal)} b`;
  return `${e.maxScore ? Math.round((e.scoreTotal / e.maxScore) * 100) : 0} %`;
}

export function passedAttempt(e: ExamSession): boolean {
  return e.maxScore > 0 && e.scoreTotal / e.maxScore >= PASS_RATIO - 1e-9;
}

/** Best attempt of the given range for every test. */
export function bestAttempts(all: readonly ExamSession[], mode: ExamMode): Map<string, { attempt: ExamSession; passed: boolean }> {
  const best = new Map<string, { attempt: ExamSession; passed: boolean }>();
  for (const attempt of all) {
    if (attempt.mode !== mode || !attempt.setId || !attempt.maxScore) continue;
    const old = best.get(attempt.setId)?.attempt;
    if (!old || attempt.scoreTotal / attempt.maxScore > old.scoreTotal / old.maxScore) best.set(attempt.setId, { attempt, passed: passedAttempt(attempt) });
  }
  return best;
}
