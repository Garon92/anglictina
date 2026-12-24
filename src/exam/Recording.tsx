import { useEffect, useRef, useState } from 'react';
import { useSettings } from '../App';
import { useEnglishVoice } from '../hooks/useEnglishVoice';
import { Transcript } from '../tasks/Player';
import { parseScript, speakScript, type ScriptPlayback } from '../tts';
import { Icon } from '../ui/icons';

/** Speed of the recordings in the test itself. */
const EXAM_RATE = 0.92;
const PAUSE_BETWEEN = 3500;
/** How many times a recording is heard at the real exam. */
const EXAM_PLAYS = 2;

/**
 * One recording of the test. In the real mode it can be played twice, as at the exam; when
 * practising or checking the answers as many times as needed, slower too, with the transcript.
 */
export function Recording({ script, intro, used, limited, onPlay, transcript, excuse = true }: {
  script: string;
  /** Read before the recording: the question in parts 1 and 4. */
  intro?: string;
  used: number;
  /** Two plays only, as at the exam. */
  limited: boolean;
  onPlay: () => void;
  transcript: boolean;
  /** Say why there is a text instead of the sound; once in a part is enough. */
  excuse?: boolean;
}) {
  const { settings } = useSettings();
  const voice = useEnglishVoice();
  const [playing, setPlaying] = useState<'no' | 'normal' | 'slow'>('no');
  const [line, setLine] = useState(-1);
  const run = useRef(0);
  const playback = useRef<ScriptPlayback | null>(null);
  const total = parseScript(script).length;
  const left = limited ? Math.max(0, EXAM_PLAYS - used) : Infinity;

  function stop() {
    run.current++;
    playback.current?.stop();
    setPlaying('no');
    setLine(-1);
  }
  useEffect(
    () => () => {
      run.current++;
      playback.current?.stop();
    },
    [],
  );

  async function play({ twice = false, slow = false } = {}) {
    if (left <= 0 || voice !== 'yes') return;
    const id = ++run.current;
    const rate = slow ? Math.max(0.5, settings.ttsRate * 0.72) : limited ? EXAM_RATE : settings.ttsRate;
    setPlaying(slow ? 'slow' : 'normal');
    for (let round = 0; round < (twice ? 2 : 1); round++) {
      if (round > 0) await new Promise((r) => window.setTimeout(r, PAUSE_BETWEEN));
      if (run.current !== id) return;
      onPlay();
      playback.current = speakScript(script, { rate, intro, onLine: (i) => run.current === id && setLine(i) });
      await playback.current.done;
      if (run.current !== id) return;
    }
    setPlaying('no');
    setLine(-1);
  }

  if (voice === 'no') {
    return (
      <div className="recording recording--text">
        {excuse && <p className="note">Tenhle prohlížeč nemá anglický hlas, takže místo nahrávky je tu její přepis.</p>}
        <Transcript script={script} />
      </div>
    );
  }

  const status =
    playing !== 'no' ? 'Přehrává se'
    : left === 0 ? 'Nahrávka už zazněla dvakrát'
    : limited && used > 0 ? 'Pustit podruhé'
    : 'Pustit nahrávku';
  return (
    <div className="recording">
      <button
        type="button"
        className="player__play"
        disabled={playing === 'no' && (left === 0 || voice === 'pending')}
        onClick={() => (playing === 'no' ? void play() : stop())}
        aria-label={playing === 'no' ? status : 'Zastavit nahrávku'}
      >
        <Icon name={playing === 'no' ? 'play' : 'stop'} fill />
      </button>
      <div className="recording__text" aria-live="polite">
        <b>{status}</b>
        {playing !== 'no' ? (
          <span className="recording__track" aria-hidden="true"><i style={{ width: `${((line + 1) / total) * 100}%` }} /></span>
        ) : (
          limited && used === 0 && <small>nejvýš dvakrát, jako u maturity</small>
        )}
      </div>
      {playing === 'no' && limited && left > 1 && (
        <button type="button" className="btn btn--small" onClick={() => void play({ twice: true })} disabled={voice === 'pending'}>2× za sebou</button>
      )}
      {playing === 'no' && !limited && (
        <button type="button" className="btn btn--small" onClick={() => void play({ slow: true })} disabled={voice === 'pending'}><Icon name="slow" />Pomaleji</button>
      )}
      {transcript && (
        <details className="player__text">
          <summary>Přepis nahrávky</summary>
          <Transcript script={script} />
        </details>
      )}
    </div>
  );
}
