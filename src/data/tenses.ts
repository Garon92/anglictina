/** One sentence in every tense, with a picture of when it happens. */
import type { Level } from '../tasks/types';

/** Marks on the time axis: 0 = far past, 60 = now, 100 = future. */
export type Mark =
  /** Something that happened (or will happen) once. */
  | { kind: 'once'; at: number; faint?: boolean }
  /** Again and again. */
  | { kind: 'often'; from: number; to: number }
  /** Going on for a while. */
  | { kind: 'during'; from: number; to: number; faint?: boolean }
  /** Began in the past and reaches the present. */
  | { kind: 'until'; from: number; to: number }
  /** Intention: an arrow from now to the future. */
  | { kind: 'plan'; to: number };

export interface Tense {
  id: string;
  en: string;
  cs: string;
  level: Level;
  /** When it is used, in one sentence. */
  lead: string;
  /** Model sentences; *…* marks what makes the tense. */
  yes: string[];
  no: string;
  ask: string;
  usage: string[];
  signals: string[];
  examples: { en: string; cs: string }[];
  line: Mark[];
  /** Topic of the grammar exercises and of the rules. */
  topic?: string;
}

export const TENSES: Tense[] = [
  {
    id: 'present_simple',
    en: 'Present simple',
    cs: 'přítomný prostý',
    level: 'A1',
    lead: 'Co platí pořád nebo se pravidelně opakuje.',
    yes: ['I *work* in a café.', 'She *works* in a café.'],
    no: "She *doesn't work* in a café.",
    ask: '*Does* she *work* in a café?',
    usage: ['zvyky a pravidelné děje', 'fakta', 'jízdní řády a rozvrhy'],
    signals: ['always', 'usually', 'often', 'sometimes', 'never', 'every day'],
    examples: [
      { en: 'Water boils at 100 °C.', cs: 'Voda se vaří při 100 °C.' },
      { en: 'The train leaves at 8 a.m.', cs: 'Vlak odjíždí v 8 ráno.' },
    ],
    line: [{ kind: 'often', from: 8, to: 96 }],
    topic: 'present_simple',
  },
  {
    id: 'present_continuous',
    en: 'Present continuous',
    cs: 'přítomný průběhový',
    level: 'A1',
    lead: 'Co se děje právě teď nebo jen teď nějakou dobu.',
    yes: ['I *am working* in a café.', 'She *is working* in a café.'],
    no: "She *isn't working* in a café.",
    ask: '*Is* she *working* in a café?',
    usage: ['právě probíhající děj', 'dočasný stav', 'domluvený plán na nejbližší dobu'],
    signals: ['now', 'right now', 'at the moment', 'today', 'this week'],
    examples: [
      { en: "She's living in Prague this month.", cs: 'Tenhle měsíc bydlí v Praze.' },
      { en: "We're meeting at five tomorrow.", cs: 'Zítra se scházíme v pět.' },
    ],
    line: [{ kind: 'during', from: 48, to: 72 }],
    topic: 'present_continuous',
  },
  {
    id: 'past_simple',
    en: 'Past simple',
    cs: 'minulý prostý',
    level: 'A1',
    lead: 'Co se v minulosti stalo a skončilo.',
    yes: ['I *worked* in a café.', 'She *worked* in a café.'],
    no: "She *didn't work* in a café.",
    ask: '*Did* she *work* in a café?',
    usage: ['ukončený děj v minulosti', 'několik událostí za sebou', 'dřívější zvyky'],
    signals: ['yesterday', 'last week', 'two days ago', 'in 2020', 'when I was little'],
    examples: [
      { en: 'We visited London last summer.', cs: 'Minulé léto jsme navštívili Londýn.' },
      { en: 'She woke up, had breakfast and left.', cs: 'Vstala, nasnídala se a odešla.' },
    ],
    line: [{ kind: 'once', at: 28 }],
    topic: 'past_simple',
  },
  {
    id: 'past_continuous',
    en: 'Past continuous',
    cs: 'minulý průběhový',
    level: 'A2',
    lead: 'Co zrovna probíhalo, když se stalo něco jiného.',
    yes: ['I *was working* in a café.', 'They *were working* in a café.'],
    no: "She *wasn't working* in a café.",
    ask: '*Was* she *working* in a café?',
    usage: ['děj, který v té chvíli probíhal', 'pozadí příběhu', 'dva děje zároveň'],
    signals: ['while', 'when', 'at that time', "at 8 o'clock yesterday", 'all day yesterday'],
    examples: [
      { en: 'We were sleeping when Tom called.', cs: 'Spali jsme, když Tom volal.' },
      { en: 'While she was cooking, he was cleaning.', cs: 'Zatímco ona vařila, on uklízel.' },
    ],
    line: [{ kind: 'during', from: 14, to: 42 }, { kind: 'once', at: 28, faint: true }],
    topic: 'past_continuous',
  },
  {
    id: 'present_perfect',
    en: 'Present perfect',
    cs: 'předpřítomný',
    level: 'A2',
    lead: 'Začalo to v minulosti a týká se to přítomnosti. Kdy přesně, se neříká.',
    yes: ['I *have worked* in a café.', 'She *has worked* in a café.'],
    no: "She *hasn't worked* in a café.",
    ask: '*Has* she *ever worked* in a café?',
    usage: ['zkušenosti: už jsem někdy…', 'děj, který trvá dodnes', 'čerstvá novinka s výsledkem teď'],
    signals: ['ever', 'never', 'already', 'yet', 'just', 'since', 'for'],
    examples: [
      { en: 'She has lived here since 2015.', cs: 'Bydlí tady od roku 2015.' },
      { en: "I've just finished my homework.", cs: 'Zrovna mám hotový úkol.' },
    ],
    line: [{ kind: 'until', from: 20, to: 60 }],
    topic: 'present_perfect',
  },
  {
    id: 'future_will',
    en: 'Future with will',
    cs: 'budoucí s will',
    level: 'A2',
    lead: 'Co se asi stane, co slibuju nebo co mě zrovna napadlo.',
    yes: ['I *will work* in a café.', 'She *will work* in a café.'],
    no: "She *won't work* in a café.",
    ask: '*Will* she *work* in a café?',
    usage: ['předpovědi a domněnky', 'okamžité rozhodnutí', 'nabídky a sliby'],
    signals: ['I think', 'probably', 'maybe', 'tomorrow', 'next week', 'one day'],
    examples: [
      { en: "I'll help you with that.", cs: 'Pomůžu ti s tím.' },
      { en: 'It will probably rain tomorrow.', cs: 'Zítra bude asi pršet.' },
    ],
    line: [{ kind: 'once', at: 84 }],
    topic: 'future',
  },
  {
    id: 'future_going_to',
    en: 'Going to',
    cs: 'budoucí s going to',
    level: 'A2',
    lead: 'Co mám v plánu nebo co už je vidět, že přijde.',
    yes: ['I *am going to work* in a café.', 'She *is going to work* in a café.'],
    no: "She *isn't going to work* in a café.",
    ask: '*Is* she *going to work* in a café?',
    usage: ['plány a záměry', 'předpověď podle toho, co vidím'],
    signals: ['tonight', 'tomorrow', 'next week', 'this summer'],
    examples: [
      { en: "I'm going to study medicine.", cs: 'Chystám se studovat medicínu.' },
      { en: "Look at those clouds! It's going to rain.", cs: 'Podívej na ty mraky! Bude pršet.' },
    ],
    line: [{ kind: 'plan', to: 84 }],
    topic: 'future',
  },
  {
    id: 'present_perfect_cont',
    en: 'Present perfect continuous',
    cs: 'předpřítomný průběhový',
    level: 'B1',
    lead: 'Jak dlouho už něco dělám, bez přerušení až do teď.',
    yes: ['I *have been working* here for a year.', 'She *has been working* here for a year.'],
    no: "She *hasn't been working* here long.",
    ask: 'How long *has* she *been working* here?',
    usage: ['děj, který pořád trvá, s důrazem na délku', 'právě skončil a je to vidět'],
    signals: ['how long', 'for', 'since', 'all day', 'lately'],
    examples: [
      { en: 'I have been waiting for two hours.', cs: 'Čekám už dvě hodiny.' },
      { en: "It's been raining since yesterday.", cs: 'Od včerejška prší.' },
    ],
    line: [{ kind: 'during', from: 20, to: 60 }],
  },
  {
    id: 'past_perfect',
    en: 'Past perfect',
    cs: 'předminulý',
    level: 'B1',
    lead: 'Co se stalo ještě předtím, než se stalo něco jiného v minulosti.',
    yes: ['I *had worked* in a café before.', 'She *had worked* in a café before.'],
    no: "She *hadn't worked* in a café before.",
    ask: '*Had* she *worked* in a café before?',
    usage: ['starší ze dvou minulých dějů', 'nepřímá řeč o minulosti'],
    signals: ['before', 'after', 'by the time', 'already'],
    examples: [
      { en: 'When we arrived, she had already left.', cs: 'Když jsme dorazili, už byla pryč.' },
      { en: 'He said he had finished the work.', cs: 'Řekl, že práci dokončil.' },
    ],
    line: [{ kind: 'once', at: 14 }, { kind: 'once', at: 38, faint: true }],
  },
];
