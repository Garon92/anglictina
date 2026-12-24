import { useCallback, useEffect, useRef, useState } from 'react';
import { speak, type Ending, type Place, type Playback } from '../voice';

/** State smaller than this is not worth drawing again. */
const STEP = 0.1;

/**
 * A script being read under the learner's control. A recording can be paused and has a place in
 * seconds; with the voice of the browser only the part that has been read is known.
 */
export function usePlayback(script: string, intro?: string) {
  const [phase, setPhase] = useState<'off' | 'on' | 'held'>('off');
  const [place, setPlace] = useState<Place | null>(null);
  const [part, setPart] = useState(0);
  const [failed, setFailed] = useState(false);
  const playback = useRef<Playback | null>(null);
  const run = useRef(0);

  const silence = useCallback(() => {
    run.current++;
    playback.current?.stop();
    playback.current = null;
  }, []);
  useEffect(() => silence, [silence, script]);

  const stop = useCallback(() => {
    silence();
    setPhase('off');
    setPlace(null);
    setPart(0);
  }, [silence]);

  const play = useCallback(
    async (rate: number, onStart?: () => void): Promise<Ending> => {
      const id = ++run.current;
      const mine = () => run.current === id;
      let started = false;
      const begin = () => {
        if (!started) onStart?.();
        started = true;
      };
      setPhase('on');
      setPlace(null);
      setPart(0);
      setFailed(false);
      playback.current = speak(script, {
        rate,
        intro,
        onPlace: (now) => {
          if (!mine()) return;
          begin();
          setPlace((was) => (was && was.length === now.length && Math.abs(was.at - now.at) < STEP ? was : now));
        },
        onPart: (now) => {
          if (!mine()) return;
          begin();
          setPart(now);
        },
        onHold: (held) => mine() && setPhase(held ? 'held' : 'on'),
      });
      const how = await playback.current.done;
      if (mine()) {
        setPhase('off');
        setPlace(null);
        setPart(0);
        setFailed(how === 'failed');
      }
      return how;
    },
    [script, intro],
  );

  return { phase, place, part: place ? place.at / place.length : part, failed, play, stop };
}
