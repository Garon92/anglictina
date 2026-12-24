import { daysBetween } from '../lib/dates';

/** How many days may pass between whole mock exams, by the time left to the real one. */
function rhythm(left: number): number {
  if (left <= 21) return 4;
  if (left <= 90) return 8;
  if (left <= 240) return 21;
  return 45;
}

/** Is it time for another whole mock exam? Says why, or nothing. */
export function testNudge({ today, left, lastWhole }: { today: string; left: number; lastWhole?: string }): string | undefined {
  if (left < 1 || !lastWhole) return undefined;
  const since = daysBetween(lastWhole, today);
  if (since < rhythm(left)) return undefined;
  const ago = since < 14 ? `před ${since} dny` : since < 60 ? `před ${Math.round(since / 7)} týdny` : `před ${Math.round(since / 30)} měsíci`;
  return `Poslední celý test byl ${ago}, je čas na další.`;
}
