import { useEffect, useState } from 'react';
import { getAvailableVoices, ttsSupported } from '../tts';

/** How long to wait for the first voice before saying that there is none. */
const PATIENCE = 3000;

/** English voices of this device. Browsers offer them only a while after the page loads. */
export function useVoices(): { voices: SpeechSynthesisVoice[]; ready: boolean } {
  const [voices, setVoices] = useState(getAvailableVoices);
  const [waited, setWaited] = useState(() => !ttsSupported());
  const found = voices.length > 0;
  useEffect(() => {
    if (found || !ttsSupported()) return;
    const look = () => {
      const now = getAvailableVoices();
      if (now.length > 0) setVoices(now);
    };
    const poll = window.setInterval(look, 300);
    const stop = window.setTimeout(() => {
      window.clearInterval(poll);
      setWaited(true);
    }, PATIENCE);
    // A voice may still come later, e.g. when it is being downloaded.
    window.speechSynthesis.addEventListener?.('voiceschanged', look);
    return () => {
      window.clearInterval(poll);
      window.clearTimeout(stop);
      window.speechSynthesis.removeEventListener?.('voiceschanged', look);
    };
  }, [found]);
  return { voices, ready: found || waited };
}

/**
 * Is there an English voice? Without one, listening falls back to the transcript
 * (the browser would otherwise read English with e.g. a Czech voice).
 */
export function useEnglishVoice(): 'yes' | 'no' | 'pending' {
  const { voices, ready } = useVoices();
  return voices.length > 0 ? 'yes' : ready ? 'no' : 'pending';
}
