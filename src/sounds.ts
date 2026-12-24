/**
 * Sounds of the app: short and quiet, made with the shared kit (sound on/off and volume live in the
 * shared g92 settings, toggled from the app bar).
 */
import { getSettings, sfx } from './kit';
import { confetti } from './kit/confetti';

const A4 = 440;
const note = (semitones: number) => A4 * 2 ** (semitones / 12);

function vibrate(pattern: number | number[]) {
  if (!getSettings().sound) return;
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* unsupported */
  }
}

/** Two soft notes up: right. */
export function playCorrect() {
  sfx.tone({ freq: note(7), dur: 0.09, type: 'triangle', gain: 0.42 });
  sfx.tone({ freq: note(14), dur: 0.2, type: 'triangle', gain: 0.42, delay: 0.075, release: 0.14 });
  vibrate(14);
}

/** One low note that sinks a little: not right, nothing dramatic. */
export function playIncorrect() {
  sfx.tone({ freq: note(-10), to: note(-13), dur: 0.24, type: 'triangle', gain: 0.6, release: 0.16 });
  vibrate([22, 40, 22]);
}

/** A wrong try that does not count yet. */
export function playNope() {
  sfx.tone({ freq: note(-7), dur: 0.08, type: 'triangle', gain: 0.35 });
}

export function playTap() {
  sfx.tap();
}

export function playFlip() {
  sfx.flip();
}

/** End of a round; the better the result, the more notes. */
export function playComplete(share = 1) {
  const chord = share >= 0.8 ? [3, 7, 10, 15] : share >= 0.5 ? [3, 7, 10] : [3, 7];
  chord.forEach((n, i) => sfx.tone({ freq: note(n), dur: i === chord.length - 1 ? 0.42 : 0.13, type: 'triangle', gain: 0.45, delay: i * 0.095, release: i === chord.length - 1 ? 0.32 : 0.06 }));
}

/** Rare moments: the daily goal, a passed mock exam. */
export function celebrate() {
  sfx.win();
  confetti({ particleCount: 120 });
}
