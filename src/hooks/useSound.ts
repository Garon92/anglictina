import { useEffect, useState, useSyncExternalStore } from 'react';
import { canHear, loadRecordings, recordingsReady } from '../voice';
import { getAvailableVoices, ttsSupported } from '../voice/system';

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

function subscribeOnline(cb: () => void) {
  window.addEventListener('online', cb);
  window.addEventListener('offline', cb);
  return () => {
    window.removeEventListener('online', cb);
    window.removeEventListener('offline', cb);
  };
}

export const useOnline = () => useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true);

/**
 * Will this text (or English in general) be heard? Without a recording and without an English voice
 * the exercises show the transcript instead; a browser would read English with e.g. a Czech voice.
 */
export function useSound(script?: string, intro?: string): 'yes' | 'no' | 'pending' {
  const { ready } = useVoices();
  const [listed, setListed] = useState(recordingsReady);
  useOnline();
  useEffect(() => {
    if (!listed) void loadRecordings().then(() => setListed(true));
  }, [listed]);
  if (canHear(script, intro)) return 'yes';
  return ready && listed ? 'no' : 'pending';
}
