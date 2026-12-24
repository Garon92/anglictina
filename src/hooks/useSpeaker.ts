import { useCallback, useEffect } from 'react';
import { useSettings } from '../App';
import { speak, stopSpeaking } from '../tts';

/** Read English aloud at the learner's speed. `on` = automatic reading is switched on. */
export function useSpeaker() {
  const { settings } = useSettings();
  const { ttsRate, ttsEnabled } = settings;
  useEffect(() => () => stopSpeaking(), []);
  const say = useCallback((text: string, rate = ttsRate) => void speak(text, rate), [ttsRate]);
  return { say, on: ttsEnabled };
}
