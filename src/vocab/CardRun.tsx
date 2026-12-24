import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useKeyboard } from '../hooks/useKeyboard';
import { useSound } from '../hooks/useSound';
import { useSoundsAhead, useSpeaker } from '../hooks/useSpeaker';
import { countLabel } from '../kit';
import { confirmLeave, enterFocusMode } from '../lib/activeSession';
import { playComplete, playFlip } from '../sounds';
import { intervalLabel, nextIntervalDays } from '../srs';
import { TaskView } from '../tasks/TaskView';
import type { Outcome } from '../tasks/types';
import type { VocabWord } from '../types';
import { Icon } from '../ui/icons';
import { Back, Kbd, Label, Meter, Speak } from '../ui/ui';
import { sideOf, writeTask, type VocabMode } from './ask';
import type { Card, Deal } from './deck';
import { useCards, type Reply, type Tally } from './useCards';
import { WordCard } from './WordCard';

/** A session with word cards from the first one to the summary. */
export function CardRun({ deal, mode, title = 'Kartičky', onExit, more, onDone }: {
  deal: Deal;
  mode: VocabMode;
  title?: string;
  onExit: () => void;
  /** Button in the summary that offers further words. */
  more?: ReactNode;
  /** Take over after the last card instead of showing the summary (daily lesson). */
  onDone?: (tally: Tally) => void;
}) {
  const cards = useCards(deal);
  const { card, at, tally, done } = cards;
  const sound = useSound(card?.word.en) !== 'no';
  const texts = useMemo(() => deal.cards.flatMap((c) => [c.word.en, c.word.example]), [deal]);
  useSoundsAhead(texts, mode === 'listen');

  useEffect(() => (done ? undefined : enterFocusMode()), [done]);
  useEffect(() => {
    if (!done) return;
    window.scrollTo({ top: 0 });
    if (onDone) onDone(tally);
    else if (tally.answered > 0) playComplete(tally.right / tally.answered);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  async function exit() {
    if (await confirmLeave()) onExit();
  }
  useKeyboard({ Escape: () => (done ? onExit() : void exit()) }, true, ['Escape']);

  if (done) return onDone ? null : <Summary tally={tally} title={title} onExit={onExit} more={more} />;
  if (!card) return null;
  const side = sideOf(mode, card, sound);
  return (
    <div className="page cards">
      <div className="xbar">
        <button type="button" className="xbar__exit" onClick={() => void exit()} aria-label="Ukončit" title="Ukončit (Esc)">
          <Icon name="close" />
        </button>
        <span className="xbar__title">{title}</span>
        <div className="xbar__track" aria-hidden="true">
          <div className="w-full">
            <Meter value={cards.finished} max={cards.total} />
          </div>
        </div>
        <span className="xbar__count">
          <span className="sr-only">Hotovo </span>
          {cards.finished} / {cards.total}
        </span>
        <button type="button" className="xbar__exit !mr-[-0.625rem] !ml-0" disabled={!cards.canUndo} onClick={() => void cards.back()} aria-label="Vrátit poslední odpověď" title="Vrátit poslední odpověď">
          <Icon name="undo" size={20} />
        </button>
      </div>
      {side === 'write' ? (
        <Written key={`${at}:${card.word.id}`} card={card} onReply={cards.reply} onClaim={cards.back} onNext={() => void cards.next()} />
      ) : (
        <Turned key={`${at}:${card.word.id}`} card={card} side={side} onReply={async (r) => { await cards.reply(r); await cards.next(); }} />
      )}
    </div>
  );
}

/* ─── Turning a card ──────────────────────────────────────────────── */

function Turned({ card, side, onReply }: { card: Card; side: 'en-cs' | 'cs-en' | 'listen'; onReply: (r: Reply) => Promise<void> }) {
  const [turned, setTurned] = useState(false);
  const turn = () => {
    setTurned(true);
    playFlip();
  };
  const reply = (r: Reply) => void onReply(r);
  const [left, right]: [Reply, Reply] = card.isNew ? ['learn', 'known'] : ['again', 'good'];

  useKeyboard(
    !turned
      ? { ' ': turn, Enter: turn }
      : card.isNew
        ? { '1': () => reply('known'), '2': () => reply('learn'), ' ': () => reply('learn'), Enter: () => reply('learn') }
        : { '1': () => reply('again'), '2': () => reply('hard'), '3': () => reply('good'), ' ': () => reply('good'), Enter: () => reply('good') },
  );

  const when = (grade: number) => intervalLabel(nextIntervalDays(card.srs, grade));
  return (
    <>
      <WordCard
        card={card}
        side={side}
        turned={turned}
        onTurn={turn}
        left={card.isNew ? 'Učit se' : 'Nevím'}
        right={card.isNew ? 'Už znám' : 'Vím'}
        onLeft={() => reply(left)}
        onRight={() => reply(right)}
      />
      <div className="wdo">
        {!turned ? (
          <button type="button" className="btn btn--go btn--big flex-1" onClick={turn}>
            {side === 'cs-en' ? 'Ukázat anglicky' : 'Ukázat překlad'}
          </button>
        ) : card.isNew ? (
          <>
            <button type="button" className="btn btn--big flex-1" onClick={() => reply('known')}>Už znám <Kbd>1</Kbd></button>
            <button type="button" className="btn btn--go btn--big flex-1" onClick={() => reply('learn')}>Učit se <Kbd>2</Kbd></button>
          </>
        ) : (
          <>
            <button type="button" className="grade grade--no" onClick={() => reply('again')}>
              <span>Nevím <Kbd>1</Kbd></span>
              <small>za chvíli znovu</small>
            </button>
            <button type="button" className="grade" onClick={() => reply('hard')}>
              <span>S námahou <Kbd>2</Kbd></span>
              <small>{when(2)}</small>
            </button>
            <button type="button" className="grade grade--yes" onClick={() => reply('good')}>
              <span>Vím <Kbd>3</Kbd></span>
              <small>{when(3)}</small>
            </button>
          </>
        )}
      </div>
    </>
  );
}

/* ─── Typing ──────────────────────────────────────────────────────── */

function Written({ card, onReply, onClaim, onNext }: { card: Card; onReply: (r: Reply) => Promise<void>; onClaim: () => Promise<void>; onNext: () => void }) {
  const task = useMemo(() => ({ ...writeTask(card.word), claim: true, claimLabel: 'To byl jen překlep' }), [card.word]);
  const [saving, setSaving] = useState<Promise<void>>(() => Promise.resolve());
  const answer = (o: Outcome) => setSaving(onReply(o.correct ? 'good' : 'again'));
  return (
    <div className="sheet sheet--bleed">
      <TaskView
        task={task}
        onAnswer={answer}
        onClaim={() => setSaving(saving.then(onClaim).then(() => onReply('good')))}
        onNext={() => void saving.then(onNext)}
      />
    </div>
  );
}

/* ─── Summary ─────────────────────────────────────────────────────── */

function Summary({ tally, title, onExit, more }: { tally: Tally; title: string; onExit: () => void; more?: ReactNode }) {
  const { answered, right, learned, hard, known } = tally;
  const parts = [
    answered > 0 && `${countLabel(answered, 'odpověď', 'odpovědi', 'odpovědí')}, z toho ${right} správně`,
    known > 0 && `${countLabel(known, 'slovo', 'slova', 'slov')} už znáš`,
  ].filter(Boolean);
  return (
    <div className="page">
      <Back onClick={onExit} label={title} />
      <section className="sheet sheet--pad">
        <h1 className="page__title">Hotovo</h1>
        <p className="mt-1">{parts.join(' · ') || 'Dnes už nic nečeká.'}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className="btn btn--go" onClick={onExit}>Hotovo</button>
          {more}
        </div>
      </section>
      <WordTable title="Tyhle dělaly potíže" words={hard} note="vrátí se mezi prvními" />
      <WordTable title="Dnes nově" words={learned.filter((w) => !hard.includes(w))} note="zítra se připomenou" />
    </div>
  );
}

export function WordTable({ title, words, note }: { title: string; words: VocabWord[]; note?: string }) {
  const { say } = useSpeaker();
  if (words.length === 0) return null;
  return (
    <>
      <Label side={note && <span className="note font-normal">{note}</span>}>{title}</Label>
      <div className="sheet">
        <ul className="dict">
          {words.map((w) => (
            <li key={w.id}>
              <span className="dict__text">
                <span className="dict__head" lang="en">{w.en}</span> {w.cs}
              </span>
              <Speak onClick={() => say(w.en)} label={`Přehrát: ${w.en}`} />
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
