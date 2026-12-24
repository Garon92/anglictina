/** Structure of the CERMAT didaktický test (anglický jazyk) since spring 2024. */

export type PartNo = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
export type Subtest = 'listening' | 'reading' | 'language';

interface PartInfo {
  no: PartNo;
  subtest: Subtest;
  /** First task number in the booklet (1–64). */
  firstTask: number;
  items: number;
  pointsPerItem: number;
  title: string;
  /** Short Czech description of the task type, lower case. */
  kind: string;
  /** Rough time guidance in minutes. */
  minutes: number;
}

export const PARTS: PartInfo[] = [
  { no: 1, subtest: 'listening', firstTask: 1, items: 4, pointsPerItem: 2, title: 'Obrázky', kind: 'krátké nahrávky, vyber správný obrázek', minutes: 8 },
  { no: 2, subtest: 'listening', firstTask: 5, items: 8, pointsPerItem: 1, title: 'Rozhovor', kind: 'pravda, nebo nepravda', minutes: 8 },
  { no: 3, subtest: 'listening', firstTask: 13, items: 8, pointsPerItem: 2, title: 'Monolog', kind: 'odpověz nejvýš třemi slovy', minutes: 12 },
  { no: 4, subtest: 'listening', firstTask: 21, items: 4, pointsPerItem: 2, title: 'Krátké nahrávky', kind: 'vyber odpověď A–D', minutes: 8 },
  { no: 5, subtest: 'reading', firstTask: 25, items: 5, pointsPerItem: 2, title: 'Krátké texty', kind: 'vyber odpověď A–D', minutes: 10 },
  { no: 6, subtest: 'reading', firstTask: 30, items: 10, pointsPerItem: 1, title: 'Informační text', kind: 'pravda, nebo nepravda', minutes: 12 },
  { no: 7, subtest: 'reading', firstTask: 40, items: 5, pointsPerItem: 2, title: 'Článek', kind: 'vyber odpověď A–D', minutes: 13 },
  { no: 8, subtest: 'reading', firstTask: 45, items: 5, pointsPerItem: 2, title: 'Přiřazování', kind: 'najdi lidem nabídku A–G', minutes: 13 },
  { no: 9, subtest: 'language', firstTask: 50, items: 10, pointsPerItem: 1, title: 'Výběr do mezer', kind: 'vyber možnost A–C', minutes: 12 },
  { no: 10, subtest: 'language', firstTask: 60, items: 5, pointsPerItem: 2, title: 'Slova do mezer', kind: 'doplň jedno slovo', minutes: 10 },
];

export const SUBTESTS: Record<Subtest, { title: string; parts: PartNo[] }> = {
  listening: { title: 'Poslech', parts: [1, 2, 3, 4] },
  reading: { title: 'Čtení', parts: [5, 6, 7, 8] },
  language: { title: 'Jazyková kompetence', parts: [9, 10] },
};

export const PASS_RATIO = 0.44;
export const FULL_MINUTES = 110;
export const LISTENING_MINUTES = 40;
export const READING_MINUTES = 70;

export function partInfo(no: number): PartInfo {
  return PARTS[no - 1];
}

/** Part with the given task (1–64). */
export function partOfTask(n: number): PartNo {
  return PARTS.find((p) => n < p.firstTask + p.items)?.no ?? 10;
}

export function partMax(no: number): number {
  const p = partInfo(no);
  return p.items * p.pointsPerItem;
}

export type ExamMode = 'full' | 'listening' | 'reading' | 'part';

export function partsForMode(mode: ExamMode, part?: number): PartNo[] {
  if (mode === 'full') return PARTS.map((p) => p.no);
  if (mode === 'listening') return SUBTESTS.listening.parts;
  if (mode === 'reading') return [...SUBTESTS.reading.parts, ...SUBTESTS.language.parts];
  return part ? [part as PartNo] : [1];
}

export function minutesForMode(mode: ExamMode, part?: number): number {
  if (mode === 'full') return FULL_MINUTES;
  if (mode === 'listening') return LISTENING_MINUTES;
  if (mode === 'reading') return READING_MINUTES;
  return part ? partInfo(part).minutes : 10;
}

export const MODE_LABELS: Record<ExamMode, string> = {
  full: 'Celý didaktický test',
  listening: 'Poslech',
  reading: 'Čtení a jazyk',
  part: 'Trénink jedné části',
};

export const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
