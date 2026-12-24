import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { WRITING_TEMPLATES } from '../data/writing';
import { DRAFT_PREFIX } from '../db';
import { useSpeaker } from '../hooks/useSpeaker';
import { countLabel, toast } from '../kit';
import { copyText } from '../lib/clipboard';
import { safeConfirm } from '../lib/confirm';
import { cz } from '../lib/cz';
import type { WritingTemplate } from '../types';
import { Icon } from '../ui/icons';
import { Lookup } from '../ui/Lookup';
import { Fold, Label, Meter, PageHead, Row, Speak } from '../ui/ui';

const TYPES: Record<string, string> = {
  email: 'E-mail',
  letter: 'Dopis',
  essay: 'Úvaha',
  article: 'Článek',
  description: 'Popis',
  story: 'Vypravování',
  review: 'Recenze',
  report: 'Zpráva',
  blog: 'Blog',
};
const TYPE_ORDER = Object.keys(TYPES);

/** What goes wrong most often; the learner reads the text once for each point. */
const CHECKS = [
  'Odpovídám na všechno, co chce zadání.',
  'Každý odstavec má jednu myšlenku a začíná na novém řádku.',
  'Každá věta má podmět: It is raining, ne Is raining.',
  'U he, she, it má sloveso v přítomném čase -s.',
  'Co se stalo včera nebo loni, je v minulém čase.',
  'Před podstatným jménem v jednotném čísle je a, an, the nebo my, your…',
  'I, dny, měsíce, jazyky a národnosti mají velké písmeno.',
];

const countWords = (s: string) => s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

/** "Délka: cca 100–150 slov" in the description of the structure. */
function range(t: WritingTemplate): [number, number] | null {
  const m = /(\d+)\s*[–—-]\s*(\d+)\s*slov/.exec(t.structureCs);
  return m ? [Number(m[1]), Number(m[2])] : null;
}

const draftKey = (id: string) => DRAFT_PREFIX + id;
function loadDraft(id: string): string {
  try {
    return localStorage.getItem(draftKey(id)) ?? '';
  } catch {
    return '';
  }
}

export default function Writing() {
  const [params] = useSearchParams();
  const tpl = WRITING_TEMPLATES.find((t) => t.id === params.get('t'));
  if (tpl) return <Template key={tpl.id} tpl={tpl} />;
  const list = [...WRITING_TEMPLATES].sort((a, b) => TYPE_ORDER.indexOf(a.type) - TYPE_ORDER.indexOf(b.type));
  return (
    <div className="page page--mid">
      <PageHead
        back="/practice"
        title="Písemná práce"
        sub="Písemná práce z cizího jazyka má u maturity mít celkem aspoň 200 slov, klidně ve dvou textech. Co přesně a jak dlouhé, určuje tvoje škola."
      />
      <ul className="sheet rows rows--two">
        {list.map((t) => {
          const r = range(t);
          return (
            <li key={t.id}>
              <Row
                to={`/writing?t=${t.id}`}
                mark={{ text: t.level }}
                name={t.titleCs}
                desc={`${TYPES[t.type] ?? t.type}${r ? `, ${r[0]}–${r[1]} slov` : ''}`}
                meta={loadDraft(t.id).trim() ? 'rozepsáno' : undefined}
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Template({ tpl }: { tpl: WritingTemplate }) {
  const { say } = useSpeaker();
  const [text, setText] = useState(() => loadDraft(tpl.id));
  const area = useRef<HTMLTextAreaElement>(null);
  const lines = useMemo(() => tpl.structureCs.split('\n'), [tpl]);
  const steps = lines.filter((l) => /^\d+\./.test(l)).map((l) => l.replace(/^\d+\.\s*/, ''));
  const notes = lines.filter((l) => !/^\d+\./.test(l) && !l.startsWith('Struktura'));
  const r = range(tpl);
  const n = countWords(text);

  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        if (text.trim()) localStorage.setItem(draftKey(tpl.id), text);
        else localStorage.removeItem(draftKey(tpl.id));
      } catch {
        /* storage unavailable: the text stays on the page */
      }
    }, 300);
    return () => window.clearTimeout(t);
  }, [text, tpl.id]);

  /** Put a phrase where the cursor is, without the "…" of an unfinished sentence. */
  function insert(phrase: string) {
    const el = area.current;
    const at = el && document.activeElement === el ? el.selectionStart : (el?.selectionEnd ?? text.length);
    const before = text.slice(0, at);
    const gap = before && !/\s$/.test(before) ? ' ' : '';
    const clean = phrase.replace(/\s*…\s*$/, ' ');
    setText(before + gap + clean + text.slice(at));
    const end = (before + gap + clean).length;
    window.setTimeout(() => {
      el?.focus({ preventScroll: true });
      el?.setSelectionRange(end, end);
    });
  }
  async function clear() {
    if (await safeConfirm({ title: 'Smazat rozepsaný text?', message: 'Zmizí i z tohohle zařízení.', confirmLabel: 'Smazat', danger: true })) setText('');
  }

  return (
    <div className="page page--wide">
      <PageHead back="/writing" backLabel="Všechny typy" title={tpl.titleCs} sub={`${TYPES[tpl.type] ?? tpl.type}, ${tpl.level}`} />
      <div className="write">
        <div>
          <Label>Jak má vypadat</Label>
          <div className="sheet sheet--pad">
            <ol className="steps">
              {steps.map((s) => {
                const [head, ...rest] = s.split(' – ');
                return (
                  <li key={s}>
                    <b>{head}</b>
                    {rest.length > 0 && <span className="note block">{cz(rest.join(' – '))}</span>}
                  </li>
                );
              })}
            </ol>
            {notes.map((x) => <p key={x} className="note mt-2">{cz(x)}</p>)}
          </div>
          <div className="sheet folds mt-3">
            <Fold title={<>Fráze, které se hodí <span className="note ml-auto">{tpl.usefulPhrases.length}</span></>} open>
              <ul className="pairs !mt-0">
                {tpl.usefulPhrases.map((p) => (
                  <li key={p.en}>
                    <Speak onClick={() => say(p.en)} label={`Přehrát: ${p.en}`} />
                    <span className="flex-1">
                      <span lang="en">{p.en}</span>
                      <span className="note block">{cz(p.cs)}</span>
                    </span>
                    <button type="button" className="speak" aria-label={`Vložit do textu: ${p.en}`} title="Vložit do textu" onClick={() => insert(p.en)}>
                      <Icon name="plus" />
                    </button>
                  </li>
                ))}
              </ul>
            </Fold>
            <Fold title={<>Ukázka <span className="note ml-auto">{countLabel(countWords(tpl.example), 'slovo', 'slova', 'slov')}</span></>}>
              <Lookup><p className="whitespace-pre-line text-[1.0625rem] leading-relaxed" lang="en">{tpl.example}</p></Lookup>
              <button type="button" className="btn btn--small mt-3" onClick={() => say(tpl.example)}>
                <Icon name="speak" />
                Přečíst nahlas
              </button>
            </Fold>
          </div>
        </div>
        <div className="write__own">
          <Label side={<span className={`note font-normal tabular-nums${r && n >= r[0] ? ' !text-success' : ''}`} aria-live="polite">{r ? `${n} z ${r[0]} slov` : countLabel(n, 'slovo', 'slova', 'slov')}</span>}>Tvůj text</Label>
          <div className="sheet">
            <textarea
              ref={area}
              className="write__area"
              lang="en"
              spellCheck
              aria-label="Tvůj text"
              placeholder={tpl.type === 'email' || tpl.type === 'letter' ? 'Dear Tom,' : 'Start here'}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            {r && <Meter value={n} max={r[0]} label={`${n} z ${r[0]} slov`} color={n >= r[0] ? 'var(--g92-success)' : undefined} />}
            <div className="flex flex-wrap items-center gap-2 p-3">
              <p className="note flex-1">{text.trim() ? 'Ukládá se samo v tomhle zařízení.' : 'Zkus to bez slovníku. Slova si pak dohledej a oprav.'}</p>
              {text.trim() && (
                <>
                  <button type="button" className="btn btn--small" onClick={() => void copyText(text).then((ok) => toast(ok ? 'Text je zkopírovaný' : 'Kopírování prohlížeč nepovolil'))}>Kopírovat</button>
                  <button type="button" className="btn btn--small" onClick={() => void clear()}>Smazat</button>
                </>
              )}
            </div>
          </div>
          <div className="sheet mt-3">
            <Fold title="Než to odevzdáš">
              <ul className="grid gap-1">
                {CHECKS.map((c) => (
                  <li key={c}>
                    <label className="check !items-start !min-h-0 py-1">
                      <input type="checkbox" className="mt-1" />
                      <span>{c}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </Fold>
          </div>
        </div>
      </div>
    </div>
  );
}
