import { useCallback, useEffect } from 'react';
import { useSettings } from '../App';
import { prepare, speak, stopSpeaking, type Ending } from '../voice';

/** Read English aloud at the learner's speed. `on` = automatic reading is switched on. */
export function useSpeaker() {
  const { settings } = useSettings();
  const { ttsRate, ttsEnabled } = settings;
  useEffect(() => () => stopSpeaking(), []);
  const say = useCallback((text: string, rate = ttsRate): Promise<Ending> => speak(text, { rate }).done, [ttsRate]);
  return { say, on: ttsEnabled };
}

/** Get what a round will read aloud before it is needed; not when automatic reading is off. */
export function useSoundsAhead(texts: readonly (string | undefined)[], always = false) {
  const { settings } = useSettings();
  const wanted = always || settings.ttsEnabled;
  useEffect(() => {
    if (wanted) prepare(texts.map((t) => [t]));
  }, [texts, wanted]);
}
