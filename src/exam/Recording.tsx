import { useEffect, useRef, useState } from 'react';
import { usePlayback } from '../hooks/usePlayback';
import { useSound } from '../hooks/useSound';
import { Player, Unheard } from '../tasks/Player';
import { Icon } from '../ui/icons';
import { holdRecording, NATURAL, prepare } from '../voice';

const PAUSE_BETWEEN = 3500;
/** How many times a recording is heard at the real exam. */
const EXAM_PLAYS = 2;

interface RecordingProps {
  script: string;
  /** Read before the recording: the question in parts 1 and 4. */
  intro?: string;
  used: number;
  onPlay: () => void;
  /** Say why there is a text instead of the sound; once in a part is enough. */
  excuse?: boolean;
}

/**
 * One recording of the test. In the real mode it can be played twice, as at the exam; when
 * practising or checking the answers as many times as needed, slower too, with the transcript.
 */
export function Recording({ limited, transcript, ...props }: RecordingProps & { limited: boolean; transcript: boolean }) {
  if (limited) return <Twice {...props} />;
  return <Player script={props.script} intro={props.intro} size="long" onPlay={props.onPlay} transcript={transcript} excuse={props.excuse} />;
}

function Twice({ script, intro, used, onPlay, excuse }: RecordingProps) {
  const sound = useSound(script, intro);
  const { phase, part, failed, play, stop } = usePlayback(script, intro);
  /** The pause before the second playing. */
  const [between, setBetween] = useState(false);
  const run = useRef(0);
  const left = Math.max(0, EXAM_PLAYS - used);

  useEffect(() => prepare([[script, intro]]), [script, intro]);
  useEffect(
    () => () => {
      run.current++;
    },
    [],
  );

  function halt() {
    run.current++;
    setBetween(false);
    stop();
  }
  async function start(rounds: number) {
    if (left <= 0) return;
    const id = ++run.current;
    for (let round = 0; round < rounds; round++) {
      if (round > 0) {
        setBetween(true);
        await new Promise((r) => window.setTimeout(r, PAUSE_BETWEEN));
        if (run.current !== id) return;
        setBetween(false);
      }
      // A recording that did not load does not count.
      const how = await play(NATURAL, onPlay);
      if (how !== 'done' || run.current !== id) return;
    }
  }

  if (sound === 'no' || failed) return <Unheard script={script} excuse={excuse} onRetry={failed && left > 0 ? () => void start(1) : undefined} />;

  const busy = phase !== 'off' || between;
  const status =
    phase === 'held' ? 'Nahrávka se zastavila'
    : phase === 'on' ? 'Přehrává se'
    : between ? 'Za chvíli zazní podruhé'
    : left === 0 ? 'Nahrávka už zazněla dvakrát'
    : used > 0 ? 'Pustit podruhé'
    : 'Pustit nahrávku';
  return (
    <div className="recording">
      <button
        type="button"
        className="player__play"
        disabled={!busy && (left === 0 || sound === 'pending')}
        onClick={() => (phase === 'held' ? holdRecording(false) : busy ? halt() : void start(1))}
        aria-label={phase === 'held' ? 'Pokračovat' : busy ? 'Zastavit nahrávku' : status}
      >
        <Icon name={busy && phase !== 'held' ? 'stop' : 'play'} fill />
      </button>
      <div className="recording__text" aria-live="polite">
        <b>{status}</b>
        {busy ? (
          <span className="recording__track" aria-hidden="true"><i style={{ width: `${part * 100}%` }} /></span>
        ) : (
          used === 0 && <small>nejvýš dvakrát</small>
        )}
      </div>
      {!busy && left > 1 && (
        <button type="button" className="btn btn--small" onClick={() => void start(2)} disabled={sound === 'pending'}>2× za sebou</button>
      )}
    </div>
  );
}
