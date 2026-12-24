import { useEffect, useState } from 'react';
import { useSettings } from '../App';
import { usePlayback } from '../hooks/usePlayback';
import { useSound } from '../hooks/useSound';
import { goTo, holdRecording, lengthOf, NATURAL, parseScript, prepare, setSpeed } from '../voice';
import { Icon } from '../ui/icons';

/** "Pomaleji" against the speed chosen in the settings. */
const SLOWER = 0.72;
const BACK = 5;

export const slowly = (rate: number) => Math.max(0.5, rate * SLOWER);
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
/** Seconds of a recording on the clock, at the speed at which it is played. */
export const clockAt = (seconds: number, speed: number) => clock((seconds * NATURAL) / speed);

/** A recording the learner can play again and again, slower too; a longer one can be paused and wound back. */
export function Player({ script, intro, lead, auto = false, size = 'small', onPlay, transcript = false, excuse }: {
  script: string;
  /** Read before the recording: the question of a test. */
  intro?: string;
  /** A line above the buttons. */
  lead?: string;
  /** Start by itself when the task appears. */
  auto?: boolean;
  /** small = one sentence, long = with a place in the recording, big = the main thing on the page */
  size?: 'small' | 'long' | 'big';
  onPlay?: () => void;
  /** Offer the written version. */
  transcript?: boolean;
  /** Say why there is a text instead of the sound. */
  excuse?: boolean;
}) {
  const { settings } = useSettings();
  const sound = useSound(script, intro);
  const { phase, place, part, failed, play, stop } = usePlayback(script, intro);
  const [slow, setSlow] = useState(false);
  const long = size !== 'small';
  const rate = settings.ttsRate;
  const speed = slow ? slowly(rate) : rate;
  const length = place?.length ?? lengthOf(script, intro);

  useEffect(() => prepare([[script, intro]]), [script, intro]);

  function start(slower: boolean) {
    setSlow(slower);
    void play(slower ? slowly(rate) : rate, onPlay);
  }
  useEffect(() => {
    if (!auto || sound !== 'yes') return;
    const t = window.setTimeout(() => start(false), 250);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sound]);

  if (sound === 'no' || failed) return <Unheard script={script} excuse={excuse} onRetry={failed ? () => start(false) : undefined} />;

  const on = phase === 'on';
  const canHold = long && !!place;
  /** Short sentences are played again from the beginning, a long recording only changes its speed. */
  function toggleSlow() {
    if (canHold) {
      setSlow(!slow);
      setSpeed(slow ? rate : slowly(rate));
    } else if (on && slow) stop();
    else start(true);
  }
  function main() {
    if (canHold) holdRecording(on);
    else if (on && !(slow && !long)) stop();
    else start(long && slow);
  }
  const mainIcon = on && (long || !slow) ? (canHold ? 'pause' : 'stop') : 'play';
  return (
    <>
      {lead && <p className="note mb-2">{lead}</p>}
      <div className={`player player--${size}`}>
        <button type="button" className="player__play" disabled={sound === 'pending'} onClick={main} aria-label={mainIcon === 'pause' ? 'Pozastavit' : mainIcon === 'stop' ? 'Zastavit' : phase === 'held' ? 'Pokračovat' : 'Přehrát nahrávku'}>
          <Icon name={mainIcon} fill={mainIcon !== 'pause'} />
        </button>
        {long && (
          <div className="player__track">
            <input
              type="range"
              aria-label="Místo v nahrávce"
              aria-valuetext={place && length ? `${clock(place.at)} z ${clock(length)}` : undefined}
              min={0}
              max={1}
              step={0.001}
              value={part}
              disabled={!place}
              onChange={(e) => place && goTo(Number(e.target.value) * place.length)}
              style={{ '--part': `${part * 100}%` } as React.CSSProperties}
            />
            {length !== undefined && <span className="player__time">{clockAt(place?.at ?? 0, speed)} / {clockAt(length, speed)}</span>}
          </div>
        )}
        <div className="player__more">
          {long && length !== undefined && (
            <button type="button" className="btn" disabled={!place} aria-label={`${BACK} vteřin zpět`} onClick={() => place && goTo(place.at - BACK)}>
              <Icon name="undo" />
              {BACK} s zpět
            </button>
          )}
          <button type="button" className="btn" aria-pressed={long ? slow : undefined} disabled={sound === 'pending'} onClick={toggleSlow}>
            <Icon name={!long && on && slow ? 'stop' : 'slow'} />
            Pomaleji
          </button>
        </div>
        {transcript && (
          <details className="player__text">
            <summary>Přepis nahrávky</summary>
            <Transcript script={script} />
          </details>
        )}
      </div>
    </>
  );
}

/** What is shown instead of a recording: its transcript, or an offer to try again when it only did not load. */
export function Unheard({ script, excuse = true, onRetry }: { script: string; excuse?: boolean; onRetry?: () => void }) {
  return (
    <div className="unheard">
      {onRetry ? (
        <>
          <p>Nahrávka se nenačetla. <button type="button" className="linkbtn" onClick={onRetry}>Zkusit znovu</button></p>
          <details>
            <summary>Přepis nahrávky</summary>
            <Transcript script={script} />
          </details>
        </>
      ) : (
        <>
          {excuse && <p className="note">Bez internetu se nahrávka nepustí, takže je tu její přepis.</p>}
          <Transcript script={script} />
        </>
      )}
    </div>
  );
}

export function Transcript({ script }: { script: string }) {
  const lines = parseScript(script);
  return (
    <div className="transcript" lang="en">
      {lines.map((l, i) => (
        <p key={i}>
          {l.speaker !== 'N' && <b lang="cs">{l.speaker === 'M' ? 'Muž' : 'Žena'}: </b>}
          {l.text}
        </p>
      ))}
    </div>
  );
}
