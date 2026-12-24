import { useSyncExternalStore } from 'react';
import { getPlayerName, subscribeSettings } from '../kit';

const subscribe = (fn: () => void) => subscribeSettings(() => fn());

/** Name to greet with: the one set for this app, else the one shared by all garon.cz apps. */
export function useGreetingName(): string {
  return useSyncExternalStore(subscribe, () => getPlayerName('anglictina'), () => '');
}
