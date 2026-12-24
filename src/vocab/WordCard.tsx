import { useEffect, useRef } from 'react';
import { useSpeaker } from '../hooks/useSpeaker';
import { cz } from '../lib/cz';
import { askedMeaning } from '../tasks/text';
import { Star } from '../ui/Star';
import { Speak } from '../ui/ui';
import { POS_CS, type Side } from './ask';
import type { Card } from './deck';
import { findWord } from './form';
import { useDrag } from './useDrag';

/** One dictionary entry: the asked side first, the rest after turning. */
export function WordCard({ card, side, turned, onTurn, left, right, onLeft, onRight }: {
  card: Card;
  side: Exclude<Side, 'write'>;
  turned: boolean;
  onTurn: () => void;
  /** What a swipe to that side means. */
  left: string;
  right: string;
  onLeft: () => void;
  onRight: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { say, on } = useSpeaker();
  const { word, isNew, fails } = card;
  useDrag(ref, turned, { onLeft, onRight });

  // The word is heard with the English side: at once when it is asked in English, else after turning.
  const heardFirst = side !== 'cs-en';
  useEffect(() => {
    if (!on && side !== 'listen') return;
    if (turned === heardFirst) return;
    const t = window.setTimeout(() => say(word.en), 180);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turned]);

  const showEn = turned || side === 'en-cs';
  const showCs = turned || side === 'cs-en';
  const found = findWord(word);
  return (
    <div ref={ref} className={`wcard sheet${turned ? ' is-turned' : ''}`} onClick={() => !turned && onTurn()}>
      <span className="wcard__stamp wcard__stamp--left" aria-hidden="true">{left}</span>
      <span className="wcard__stamp wcard__stamp--right" aria-hidden="true">{right}</span>
      <div className="wcard__top">
        <span>{isNew ? <b className="text-accent-text">Nové slovo</b> : fails > 0 ? 'Ještě jednou' : card.srs.intervalDays < 1 ? 'Pamatuješ si?' : 'Opakování'}</span>
        <span onClick={(e) => e.stopPropagation()}>
          <Star item={{ id: `vocab_${word.id}`, type: 'vocab', text: word.en, translation: word.cs }} />
        </span>
      </div>
      <div className="wcard__body" aria-live="polite">
        {showEn ? (
          <div className="wcard__head">
            <span className="wcard__word" lang="en">{word.en}</span>
            <span onClick={(e) => e.stopPropagation()}>
              <Speak onClick={() => say(word.en)} label={`Přehrát: ${word.en}`} />
            </span>
          </div>
        ) : side === 'listen' ? (
          <div className="wcard__ear" onClick={(e) => e.stopPropagation()}>
            <Speak onClick={() => say(word.en)} label="Přehrát znovu" />
            <Speak slow onClick={() => say(word.en, 0.6)} label="Přehrát pomalu" />
          </div>
        ) : null}
        {showEn && <p className="note">{POS_CS[word.partOfSpeech]}</p>}
        {showCs && <p className={turned ? 'wcard__cs' : 'wcard__cs wcard__cs--ask'}>{turned ? word.cs : askedMeaning(word.cs, word.en)}</p>}
        {!turned && side === 'cs-en' && <p className="note mt-1">Jak se to řekne anglicky?</p>}
        {!turned && side === 'listen' && <p className="note mt-2">Co to znamená?</p>}
        {turned && (
          <div className="wcard__ex">
            <span onClick={(e) => e.stopPropagation()}>
              <Speak onClick={() => say(word.example)} label="Přehrát větu" />
            </span>
            <p>
              <span lang="en" className="text-[1.125rem]">
                {found ? (
                  <>
                    {found.before}
                    <b>{found.form}</b>
                    {found.after}
                  </>
                ) : (
                  word.example
                )}
              </span>
              <span className="note mt-0.5 block">{cz(word.exampleCs)}</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
