/** Best result of each reading text and recording. */
import { useCallback, useEffect, useState } from 'react';
import { kvGet, kvSet } from '../db';

export interface Best {
  correct: number;
  total: number;
}
export type BestMap = Record<string, Best>;

export const getBest = async (key: string): Promise<BestMap> => {
  const map = await kvGet<BestMap>(key).catch(() => undefined);
  return map && typeof map === 'object' ? map : {};
};

/** Remember the result when it is better than the last one. */
export async function saveBest(key: string, id: string, result: Best): Promise<void> {
  if (result.total === 0) return;
  const map = await getBest(key);
  const prev = map[id];
  if (prev && prev.correct / prev.total >= result.correct / result.total) return;
  await kvSet(key, { ...map, [id]: result }).catch(() => {});
}

export function useBest(key: string) {
  const [best, setBest] = useState<BestMap>({});
  const refresh = useCallback(() => void getBest(key).then(setBest), [key]);
  useEffect(refresh, [refresh]);
  return { best, refresh };
}

/** What to offer next: something not tried yet, otherwise the weakest result. */
export function nextToTry<T extends { id: string }>(items: readonly T[], best: BestMap): T | undefined {
  const share = (x: T) => (best[x.id] ? best[x.id].correct / best[x.id].total : -1);
  return [...items].sort((a, b) => share(a) - share(b))[0];
}
