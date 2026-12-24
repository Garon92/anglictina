import { describe, expect, it } from 'vitest';
import { isAnswerCorrect, normalizeAnswer, displayAnswer, canonicalForms, wordCount, isGapAnswerCorrect, gapVariants } from './answer';

describe('normalizeAnswer', () => {
  it('lowercases, trims and collapses spaces', () => {
    expect(normalizeAnswer('  Has   BEEN  ')).toBe('has been');
  });
  it('unifies curly apostrophes and strips final punctuation', () => {
    expect(normalizeAnswer('I don’t know.')).toBe("i don't know");
    expect(normalizeAnswer('“Hello!”')).toBe('hello');
  });
});

describe('isAnswerCorrect', () => {
  it('accepts exact answers regardless of case', () => {
    expect(isAnswerCorrect('The', 'the')).toBe(true);
    expect(isAnswerCorrect('a', 'the')).toBe(false);
  });
  it('accepts contraction variants both ways', () => {
    expect(isAnswerCorrect('do not', "don't")).toBe(true);
    expect(isAnswerCorrect("won't", 'will not')).toBe(true);
    expect(isAnswerCorrect("can't", 'cannot')).toBe(true);
    expect(isAnswerCorrect("I'm going", 'I am going')).toBe(true);
    expect(isAnswerCorrect('she has been', "she's been")).toBe(true);
    expect(isAnswerCorrect('she is tired', "she's tired")).toBe(true);
    expect(isAnswerCorrect('I had gone', "I'd gone")).toBe(true);
  });
  it('supports pipe alternatives and extra accepted answers', () => {
    expect(isAnswerCorrect('burned', 'burnt|burned')).toBe(true);
    expect(isAnswerCorrect('burnt', 'burnt|burned')).toBe(true);
    expect(isAnswerCorrect('twelve', '12', ['twelve'])).toBe(true);
  });
  it('rejects empty input', () => {
    expect(isAnswerCorrect('   ', '')).toBe(false);
    expect(isAnswerCorrect('', 'the')).toBe(false);
  });
  it('does not treat possessive nouns as contractions', () => {
    expect(canonicalForms("John's book")).toEqual(["john's book"]);
    expect(isAnswerCorrect("John's book", "John's book")).toBe(true);
    expect(isAnswerCorrect('John is book', "John's book")).toBe(false);
  });
  it('takes a short form after a noun', () => {
    expect(isAnswerCorrect("The weather's nice today.", 'The weather is nice today.')).toBe(true);
    expect(isAnswerCorrect("My sister's been to Paris.", 'My sister has been to Paris.')).toBe(true);
    expect(isAnswerCorrect("My sister's was in Paris.", 'My sister was in Paris.')).toBe(false);
  });
});

describe('helpers', () => {
  it('displays alternatives', () => {
    expect(displayAnswer('burnt|burned')).toBe('burnt / burned');
  });
  it('counts words', () => {
    expect(wordCount(' in the  morning ')).toBe(3);
    expect(wordCount('')).toBe(0);
  });
});

describe('multi-gap answers', () => {
  it('accepts separators or none in a single box', () => {
    expect(isAnswerCorrect('Does speak', 'Does ... speak')).toBe(true);
    expect(isAnswerCorrect('does ... speak', 'Does ... speak')).toBe(true);
    expect(isAnswerCorrect('does, speak', 'Does ... speak')).toBe(true);
    expect(isAnswerCorrect('do speak', 'Does ... speak')).toBe(false);
  });
  it('checks gap parts separately', () => {
    expect(isGapAnswerCorrect(['has', 'gone'], "has ... gone|'s ... gone")).toBe(true);
    expect(isGapAnswerCorrect(["'s", 'gone'], "has ... gone|'s ... gone")).toBe(true);
    expect(isGapAnswerCorrect(['has'], 'has ... gone')).toBe(false);
    expect(gapVariants('a ... b|c … d')).toEqual([['a', 'b'], ['c', 'd']]);
  });
});

describe('punctuation and numbers inside the answer', () => {
  it('does not punish commas, dashes or exclamation marks', () => {
    expect(isAnswerCorrect('Yesterday, I went to the cinema.', 'Yesterday I went to the cinema.')).toBe(true);
    expect(isAnswerCorrect('If it rains I stay at home.', 'If it rains, I stay at home.')).toBe(true);
    expect(isAnswerCorrect("Look! It's snowing. Let's go out.", "Look, it's snowing! Let's go out.")).toBe(true);
    expect(isAnswerCorrect('Hurry up - we are late', "Hurry up, we're late!")).toBe(true);
    expect(isAnswerCorrect('Mr Brown said hello', 'Mr. Brown said, "Hello."')).toBe(true);
  });
  it('takes digits for number words and back', () => {
    expect(isAnswerCorrect('I get up at 7.', 'I get up at seven.')).toBe(true);
    expect(isAnswerCorrect('She has two cats', 'She has 2 cats.')).toBe(true);
    expect(isAnswerCorrect('in 1990', 'in 1991')).toBe(false);
  });
  it('takes American spelling as well', () => {
    const pairs = [['color', 'colour'], ['My favorite colors', 'My favourite colours'], ['organized', 'organised'], ['theater', 'theatre'], ['traveling', 'travelling'], ['program', 'programme'], ['per cent', 'percent'], ['defense', 'defence'], ['He apologized.', 'He apologised.'], ['He practises every day', 'He practices every day']];
    for (const [us, uk] of pairs) {
      expect(isAnswerCorrect(us, uk), us).toBe(true);
      expect(isAnswerCorrect(uk, us), uk).toBe(true);
    }
    expect(isAnswerCorrect('enter', 'entre')).toBe(false);
    expect(isAnswerCorrect('later', 'latter')).toBe(false);
  });
  it('keeps times and decimals', () => {
    expect(isAnswerCorrect('at 8:30', 'at 8:30.')).toBe(true);
    expect(isAnswerCorrect('at 8:30', 'at 8:20')).toBe(false);
    expect(isAnswerCorrect('3.5 km', '35 km')).toBe(false);
  });
});
