import { useEffect, useRef, useState, type MouseEvent, type PointerEvent, type ReactNode } from 'react';
import { useSpeaker } from '../hooks/useSpeaker';
import type { Entry } from '../vocab/lookup';
import { wordSpan } from '../vocab/tokens';
import { Star } from './Star';
import { Speak } from './ui';

interface Shown {
  token: string;
  entry: Entry | null;
  left: number;
  top: number;
  above: boolean;
  /** Width of the whole block. */
  width: number;
}

/** Things with a tap of their own. */
const CONTROLS = 'button, a, input, textarea, select, label, summary, .meaning';

/** The English word at a place on the screen; null next to the text and in Czech. */
function wordAt(x: number, y: number): Range | null {
  const at = document.caretPositionFromPoint?.(x, y);
  const old = at ? null : document.caretRangeFromPoint?.(x, y);
  const node = at?.offsetNode ?? old?.startContainer;
  if (!(node instanceof Text) || node.parentElement?.closest('[lang]')?.getAttribute('lang') !== 'en') return null;
  const span = wordSpan(node.data, at?.offset ?? old?.startOffset ?? 0);
  if (!span) return null;
  const range = document.createRange();
  range.setStart(node, span[0]);
  range.setEnd(node, span[1]);
  // The browser returns the nearest place in the text even for a tap far from it.
  const near = [...range.getClientRects()].some((r) => x > r.left - 3 && x < r.right + 3 && y > r.top - 3 && y < r.bottom + 3);
  return near ? range : null;
}

/** Colours the words; where the browser cannot do it, the bubble alone says which word it is. */
function paint(name: 'word-now' | 'word-under', range: Range | null) {
  if (typeof Highlight === 'undefined') return;
  if (range) CSS.highlights.set(name, new Highlight(range));
  else CSS.highlights.delete(name);
}

/** Tap an English word inside and see what it means. */
export function Lookup({ children, className = '' }: { children: ReactNode; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState<Shown | null>(null);
  const request = useRef(0);

  function close() {
    request.current++;
    paint('word-now', null);
    setShown(null);
  }

  async function pick(e: MouseEvent) {
    const el = e.target as Element;
    if (el.closest('.meaning')) return;
    const range = el.closest(CONTROLS) || window.getSelection()?.toString() ? null : wordAt(e.clientX, e.clientY);
    const again = !!range && shown?.token === range.toString();
    close();
    if (!range || again) return;
    const id = request.current;
    const token = range.toString();
    const { lookup } = await import('../vocab/lookup');
    if (request.current !== id || !box.current) return;
    const entry = lookup(token);
    // Names are capitalised in the middle of a sentence and need no translation.
    if (!entry && /^\p{Lu}/u.test(token)) return;
    const word = range.getClientRects()[0];
    const frame = box.current.getBoundingClientRect();
    if (!word) return;
    const above = word.bottom + 130 > window.innerHeight && word.top > 180;
    paint('word-now', range);
    setShown({ token, entry, left: word.left - frame.left, top: (above ? word.top - 4 : word.bottom + 4) - frame.top, above, width: frame.width });
  }

  function hover(e: PointerEvent) {
    if (e.pointerType !== 'mouse') return;
    paint('word-under', (e.target as Element).closest(CONTROLS) ? null : wordAt(e.clientX, e.clientY));
  }

  useEffect(
    () => () => {
      paint('word-now', null);
      paint('word-under', null);
    },
    [],
  );
  useEffect(() => {
    if (!shown) return;
    const outside = (e: Event) => {
      if (!box.current?.contains(e.target as Node)) close();
    };
    // The bubble belongs to the whole block, so it cannot follow a text scrolled inside it.
    const scrolled = (e: Event) => {
      if (e.target !== document) close();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      close();
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('scroll', scrolled, true);
    window.addEventListener('keydown', key, true);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('scroll', scrolled, true);
      window.removeEventListener('keydown', key, true);
    };
  }, [shown]);

  return (
    <div ref={box} className={`lookup ${className}`} onClick={(e) => void pick(e)} onPointerMove={hover} onPointerLeave={() => paint('word-under', null)}>
      {children}
      {shown && <Meaning {...shown} />}
    </div>
  );
}

function Meaning({ token, entry, left, top, above, width }: Shown) {
  const { say } = useSpeaker();
  const size = Math.min(width, 300);
  return (
    <div className={`meaning${above ? ' meaning--above' : ''}`} role="status" style={{ top, left: Math.max(0, Math.min(left - 12, width - size)), width: size }}>
      {entry ? (
        <>
          <p className="min-w-0 flex-1">
            <b lang="en">{entry.en}</b> {entry.cs}
          </p>
          <Speak onClick={() => say(token)} label={`Přehrát: ${token}`} />
          {entry.word && <Star item={{ id: `vocab_${entry.word.id}`, type: 'vocab', text: entry.word.en, translation: entry.word.cs }} />}
        </>
      ) : (
        <p className="note flex-1 py-1">Tohle slovo ve slovníku chybí.</p>
      )}
    </div>
  );
}
