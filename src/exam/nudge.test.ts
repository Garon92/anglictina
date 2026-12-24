import { describe, expect, it } from 'vitest';
import { testNudge } from './nudge';

const at = (left: number, lastWhole?: string) => testNudge({ today: '2028-03-31', left, lastWhole });

describe('time for another mock exam', () => {
  it('comes more often as the exam gets closer', () => {
    expect(at(300, '2028-03-01')).toBeUndefined();
    expect(at(200, '2028-03-01')).toBe('Poslední celý test byl před 4 týdny, je čas na další.');
    expect(at(80, '2028-03-25')).toBeUndefined();
    expect(at(80, '2028-03-21')).toBe('Poslední celý test byl před 10 dny, je čas na další.');
    expect(at(10, '2028-03-27')).toContain('před 4 dny');
    expect(at(200, '2028-01-01')).toContain('před 3 měsíci');
  });

  it('says nothing before the first test and after the exam', () => {
    expect(at(100)).toBeUndefined();
    expect(at(0, '2028-01-01')).toBeUndefined();
    expect(at(-5, '2028-01-01')).toBeUndefined();
  });
});
