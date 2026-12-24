import { PHRASAL_VERBS } from '../data/phrases';
import type { MoreProps } from '../pages/drills';
import { DictList } from './parts';

export default function PhrasalList({ topic, level }: MoreProps) {
  const list = PHRASAL_VERBS.filter((p) => (!topic || p.category === topic) && (!level || p.level === level));
  return <DictList entries={list.map((p) => ({ id: p.id, en: p.verb, cs: p.meaningCs, example: p.example, exampleCs: p.exampleCs, fav: 'phrase' as const }))} />;
}
