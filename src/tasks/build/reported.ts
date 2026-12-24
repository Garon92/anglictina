import { REPORTED_SPEECH_EXERCISES, RS_CATEGORIES, type ReportedSpeechExercise } from '../../data/reportedSpeech';
import { answerVariants, primaryAnswer } from '../../lib/answer';
import { modelOf } from '../text';
import type { Source, Task } from '../types';
import { given, levelFilter, promptFor, topicOptions } from './options';

const PRONOUN = '(?:i|you|he|she|it|we|they|her|his|their|my|our|your|its)';
const WITHOUT_THAT = new RegExp(`^(.*?\\b(?:said|told \\w+))\\s+(?!that\\b)(${PRONOUN}\\b.*)$`, 'i');

/** Also right: "that" after said/told, "whether" for "if", and only the part after the lead-in. */
function acceptReported(answer: string, lead: string): string[] {
  const given = answerVariants(answer);
  const full = new Set(given);
  for (const v of given) {
    const m = v.match(WITHOUT_THAT);
    if (m) full.add(`${m[1]} that ${m[2]}`);
  }
  full.forEach((f) => /\basked\b/i.test(f) && /\bif\b/i.test(f) && full.add(f.replace(/\bif\b/i, 'whether')));
  const out = new Set(full);
  if (lead) {
    const start = `${lead.toLowerCase()} `;
    for (const f of full) if (f.toLowerCase().startsWith(start)) out.add(f.slice(lead.length).trim());
  }
  return [...out].filter((x) => !given.includes(x));
}

function make(ex: ReportedSpeechExercise): Task {
  const arrow = ex.prompt.indexOf('→');
  const direct = arrow >= 0 ? ex.prompt.slice(0, arrow).trim() : ex.directSpeech;
  const frame = arrow >= 0 ? ex.prompt.slice(arrow + 1).trim() : ex.prompt;
  const base = {
    id: ex.id,
    module: 'reported_speech',
    category: ex.category,
    level: ex.level,
    lang: 'en' as const,
    explanation: ex.explanationCs,
    saved: { prompt: ex.prompt },
  };
  if (ex.type === 'transform') {
    const lead = frame.replace(/\s*(?:…|\.\.\.)\s*$/, '').trim();
    const accept = acceptReported(ex.answer, lead);
    return {
      ...base,
      kind: 'text',
      form: 'sentence',
      ask: `Převeď do nepřímé řeči. Začni „${lead}“.`,
      prompt: direct,
      answer: ex.answer,
      accept: accept.length ? accept : undefined,
      model: primaryAnswer(ex.answer),
      claim: true,
    };
  }
  if (ex.type === 'mcq' && ex.options) {
    const prompt = promptFor(frame, ex.options);
    return { ...base, kind: 'choice', ask: 'Jak to bude v nepřímé řeči?', source: direct, prompt, ...given(ex.options, ex.answer), optionsLang: 'en', model: modelOf(prompt, ex.answer) };
  }
  return { ...base, kind: 'text', form: 'gap', ask: 'Doplň nepřímou řeč.', source: direct, prompt: frame, answer: ex.answer, model: modelOf(frame, ex.answer) };
}

export const source: Source = {
  module: 'reported_speech',
  entries: REPORTED_SPEECH_EXERCISES.map((ex) => ({ id: ex.id, level: ex.level, topic: ex.category, make: () => make(ex) })),
  filters: [
    { id: 'topic', label: 'Co převádět', all: 'Všechno', options: topicOptions(RS_CATEGORIES, REPORTED_SPEECH_EXERCISES.map((e) => e.category)) },
    levelFilter(REPORTED_SPEECH_EXERCISES.map((e) => e.level)),
  ],
};
