import { useCallback, useEffect, useRef, useState } from 'react';

/** Record the learner's voice and play it back; the recording never leaves the page. */
export function useRecorder() {
  const [url, setUrl] = useState<string>();
  const [denied, setDenied] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const last = useRef<string>(undefined);

  const drop = useCallback(() => {
    if (last.current) URL.revokeObjectURL(last.current);
    last.current = undefined;
    setUrl(undefined);
  }, []);

  const stop = useCallback(() => {
    if (recorder.current?.state === 'recording') recorder.current.stop();
  }, []);

  /** Resolves to true when the microphone is on. */
  const start = useCallback(async (): Promise<boolean> => {
    drop();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const parts: Blob[] = [];
      rec.ondataavailable = (e) => parts.push(e.data);
      rec.onstop = () => {
        for (const t of stream.getTracks()) t.stop();
        last.current = URL.createObjectURL(new Blob(parts, { type: rec.mimeType }));
        setUrl(last.current);
      };
      recorder.current = rec;
      rec.start();
      setDenied(false);
      return true;
    } catch {
      setDenied(true);
      return false;
    }
  }, [drop]);

  useEffect(
    () => () => {
      stop();
      if (last.current) URL.revokeObjectURL(last.current);
    },
    [stop],
  );

  return { url, denied, start, stop, drop, supported: typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices };
}
