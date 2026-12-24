import { useCallback, useEffect, useRef, useState } from 'react';
import { useSettings } from '../App';
import { useEnglishVoice } from '../hooks/useEnglishVoice';
import { parseScript, speak, speakScript, stopSpeaking } from '../tts';
import { Icon } from '../ui/icons';

const hasSpeakers = (script: string) => /^\s*[MW]:/m.test(script);

/** Plays a recording made by the browser voice; dialogues are read by two voices. */
export function Player({ script, lead, auto = false, big = false, transcript = false }: {
  script: string;
  /** A line above the buttons. */
  lead?: string;
  /** Start by itself when the task appears. */
  auto?: boolean;
  big?: boolean;
  /** Offer the written version. */
  transcript?: boolean;
}) {
  const { settings } = useSettings();
  const voice = useEnglishVoice();
  const [playing, setPlaying] = useState<'no' | 'normal' | 'slow'>('no');
  const run = useRef(0);

  const stop = useCallback(() => {
    run.current++;
    stopSpeaking();
    setPlaying('no');
  }, []);

  const play = useCallback(
    (slow: boolean) => {
      const id = ++run.current;
      const rate = slow ? Math.max(0.5, settings.ttsRate * 0.72) : settings.ttsRate;
      setPlaying(slow ? 'slow' : 'normal');
      const done = hasSpeakers(script) ? speakScript(script, { rate }).done : speak(script, rate);
      void done.then(() => {
        if (run.current === id) setPlaying('no');
      });
    },
    [script, settings.ttsRate],
  );

  useEffect(() => {
    if (!auto || voice !== 'yes') return;
    const t = window.setTimeout(() => play(false), 250);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voice]);
  useEffect(() => stop, [stop]);

  if (voice === 'no') {
    return (
      <div className="player player--text">
        <p className="note">Tenhle prohlížeč nemá anglický hlas, takže místo poslechu je tu přepis.</p>
        <Transcript script={script} />
      </div>
    );
  }
  return (
    <>
      {lead && <p className="note mb-2">{lead}</p>}
      <div className={`player${big ? ' player--big' : ''}`}>
        <button type="button" className="player__play" onClick={() => (playing === 'normal' ? stop() : play(false))} aria-label={playing === 'normal' ? 'Zastavit' : 'Přehrát nahrávku'}>
          <Icon name={playing === 'normal' ? 'stop' : 'play'} fill />
        </button>
        <button type="button" className="btn" onClick={() => (playing === 'slow' ? stop() : play(true))}>
          <Icon name={playing === 'slow' ? 'stop' : 'slow'} />
          Pomaleji
        </button>
        {transcript && (
          <details className="player__text">
            <summary>Přepis</summary>
            <Transcript script={script} />
          </details>
        )}
      </div>
    </>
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
