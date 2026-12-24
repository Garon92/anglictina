import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router';
import { useSpeaker } from '../hooks/useSpeaker';
import { countLabel, toast } from '../kit';
import { appStore } from '../lib/appStore';
import { copyText } from '../lib/clipboard';
import { fold } from '../lib/fold';
import { pairTask, writeTask, type Pair } from '../tasks/build/pairs';
import { getSeen, pickRound } from '../tasks/round';
import { TaskRun } from '../tasks/TaskRun';
import type { Entry } from '../tasks/types';
import { Icon } from '../ui/icons';
import { Fold, Label, PageHead, Seg, Speak } from '../ui/ui';
import { addOwnWords, parseWordList, saveOwnWords, useOwnWords, type OwnWord } from '../vocab/ownWords';

const MIN_QUIZ = 3;
const ROUND = 15;
type Mode = 'pick' | 'write';

const failed = () => toast('Uložit se to nepovedlo. Úložiště prohlížeče je plné nebo zakázané.', { variant: 'danger' });

const toPair = (w: OwnWord): Pair => ({ id: w.id, en: w.en, cs: w.cs, module: 'custom_words' });

export default function CustomWords() {
  const words = useOwnWords();
  const [mode, setMode] = useState<Mode>(appStore.get('drills').custom_words?.mode === 'write' ? 'write' : 'pick');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [run, setRun] = useState<{ no: number; entries: Entry[] } | null>(null);
  const { say } = useSpeaker();

  const found = useMemo(() => {
    const q = fold(query);
    return q ? words.filter((w) => fold(`${w.en} ${w.cs}`).includes(q)) : words;
  }, [words, query]);

  async function start() {
    const pairs = words.map(toPair);
    const entries = pairs.map((p, i): Entry => {
      const task = () => (mode === 'write' ? writeTask(p) : pairTask(p, i % 2 ? 'cs' : 'en', pairs));
      return { id: mode === 'write' ? `${p.id}:write` : `${p.id}:${i % 2 ? 'cs' : 'en'}`, make: task };
    });
    setRun({ no: (run?.no ?? 0) + 1, entries: pickRound(entries, ROUND, await getSeen('custom_words')) });
    window.scrollTo({ top: 0 });
  }

  function remove(w: OwnWord) {
    if (!saveOwnWords(words.filter((x) => x.id !== w.id))) return failed();
    toast(`Smazáno: ${w.en}`, { action: { label: 'Vrátit', onClick: () => void addOwnWords([w]) } });
  }

  if (run) return <TaskRun key={run.no} entries={run.entries} module="custom_words" title="Vlastní slovíčka" onExit={() => setRun(null)} onAgain={() => void start()} />;
  return (
    <div className="page">
      <PageHead back="/practice" title="Vlastní slovíčka" sub="Slova z hodiny, z knížky nebo ze seriálu. Zůstávají jen v tomhle zařízení." />
      <AddWord />
      {words.length >= MIN_QUIZ && (
        <>
          <Label>Procvičit</Label>
          <div className="sheet flex flex-wrap items-center gap-3 p-3">
            <Seg
              label="Jak procvičovat"
              value={mode}
              options={[{ value: 'pick', label: 'Vybírat' }, { value: 'write', label: 'Psát' }]}
              onChange={(m) => {
                setMode(m);
                appStore.set('drills', { ...appStore.get('drills'), custom_words: { mode: m } });
              }}
            />
            <button type="button" className="btn btn--go flex-1 sm:flex-none" onClick={() => void start()}>
              Začít ({countLabel(Math.min(ROUND, words.length), 'slovo', 'slova', 'slov')})
            </button>
          </div>
        </>
      )}
      {words.length > 0 && (
        <>
          <Label
            side={
              <button
                type="button"
                className="linkbtn"
                onClick={() => void copyText(words.map((w) => `${w.en};${w.cs}`).join('\n')).then((ok) => toast(ok ? 'Seznam je zkopírovaný' : 'Kopírování prohlížeč nepovolil', { variant: ok ? 'success' : 'danger' }))}
              >
                Kopírovat seznam
              </button>
            }
          >
            {countLabel(words.length, 'slovo', 'slova', 'slov')}
          </Label>
          <div className="sheet">
            {words.length > 12 && (
              <div className="border-b border-border p-2">
                <input type="search" className="field" placeholder="Hledat ve svých slovech" aria-label="Hledat ve svých slovech" value={query} onChange={(e) => setQuery(e.target.value)} />
              </div>
            )}
            {found.length === 0 && <p className="note p-4">Takové slovo tu nemáš.</p>}
            <ul className="dict">
              {found.map((w) =>
                editing === w.id ? (
                  <li key={w.id}>
                    <EditWord
                      word={w}
                      onCancel={() => setEditing(null)}
                      onSave={(en, cs) => {
                        if (saveOwnWords(words.map((x) => (x.id === w.id ? { ...x, en, cs } : x)))) setEditing(null);
                        else failed();
                      }}
                    />
                  </li>
                ) : (
                  <li key={w.id}>
                    <p className="dict__text">
                      <span className="dict__head" lang="en">{w.en}</span> {w.cs}
                    </p>
                    <Speak onClick={() => say(w.en)} label={`Přehrát: ${w.en}`} />
                    <button type="button" className="speak !text-muted" aria-label={`Upravit: ${w.en}`} title="Upravit" onClick={() => setEditing(w.id)}>
                      <Icon name="edit" />
                    </button>
                    <button type="button" className="speak !text-muted" aria-label={`Smazat: ${w.en}`} title="Smazat" onClick={() => remove(w)}>
                      <Icon name="trash" />
                    </button>
                  </li>
                ),
              )}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}

function AddWord() {
  const [params] = useSearchParams();
  // From the search: a word that is not in the dictionary.
  const [en, setEn] = useState(params.get('en') ?? '');
  const [cs, setCs] = useState('');
  const [known, setKnown] = useState<string>();
  const [list, setList] = useState('');
  const first = useRef<HTMLInputElement>(null);
  const second = useRef<HTMLInputElement>(null);
  const parsed = useMemo(() => parseWordList(list), [list]);

  // The dictionary may already know the word.
  useEffect(() => {
    let alive = true;
    const word = en.trim();
    if (!word) return setKnown(undefined);
    void import('../vocab/lookup').then(({ lookup }) => {
      if (alive) setKnown(/\s/.test(word) ? undefined : lookup(word)?.cs);
    });
    return () => {
      alive = false;
    };
  }, [en]);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!en.trim()) return first.current?.focus();
    if (!cs.trim()) return second.current?.focus();
    const n = addOwnWords([{ en, cs }]);
    if (n === null) return failed();
    if (n === 0) toast('Tohle slovo už tu máš');
    setEn('');
    setCs('');
    first.current?.focus();
  }
  function paste() {
    const n = addOwnWords(parsed);
    if (n === null) return failed();
    toast(n ? `Přidáno: ${countLabel(n, 'slovo', 'slova', 'slov')}` : 'Všechna tahle slova už tu máš', { variant: n ? 'success' : 'default' });
    if (n) setList('');
  }

  return (
    <div className="sheet">
      <form className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-[1fr_1fr_auto]" onSubmit={submit}>
        <input ref={first} className="field" lang="en" placeholder="anglicky" aria-label="Anglicky" autoCapitalize="off" autoComplete="off" autoCorrect="off" spellCheck={false} value={en} onChange={(e) => setEn(e.target.value)} />
        <input ref={second} className="field" placeholder="česky" aria-label="Česky" autoCapitalize="off" autoComplete="off" value={cs} onChange={(e) => setCs(e.target.value)} />
        <button type="submit" className="btn btn--go col-span-2 sm:col-span-1">Přidat</button>
        {known && !cs && (
          <p className="note col-span-2 sm:col-span-3">
            Ve slovníku je to <button type="button" className="linkbtn" onClick={() => { setCs(known.replace(/\s*\([^)]*\)/g, '')); second.current?.focus(); }}>{known}</button>
          </p>
        )}
      </form>
      <div className="border-t border-border">
        <Fold title="Vložit celý seznam">
          <p className="note mb-2">Na každý řádek jedno slovo a překlad, třeba <span lang="en">apple</span> - jablko. Jde to i zkopírovat z tabulky.</p>
          <textarea className="field" rows={5} spellCheck={false} aria-label="Seznam slovíček" placeholder={'apple - jablko\nto give up - vzdát se'} value={list} onChange={(e) => setList(e.target.value)} />
          <div className="mt-2 flex items-center gap-3">
            <button type="button" className="btn" disabled={parsed.length === 0} onClick={paste}>{parsed.length ? `Přidat ${countLabel(parsed.length, 'slovo', 'slova', 'slov')}` : 'Přidat'}</button>
            {list.trim() && parsed.length === 0 && <span className="note">Zatím tu nevidím žádnou dvojici.</span>}
          </div>
        </Fold>
      </div>
    </div>
  );
}

function EditWord({ word, onSave, onCancel }: { word: OwnWord; onSave: (en: string, cs: string) => void; onCancel: () => void }) {
  const [en, setEn] = useState(word.en);
  const [cs, setCs] = useState(word.cs);
  return (
    <form
      className="flex flex-1 flex-wrap items-center gap-2 py-1"
      onSubmit={(e) => {
        e.preventDefault();
        if (en.trim() && cs.trim()) onSave(en.trim(), cs.trim());
      }}
      onKeyDown={(e) => {
        if (e.key !== 'Escape') return;
        e.preventDefault();
        onCancel();
      }}
    >
      <input className="field min-w-0 flex-1" lang="en" aria-label="Anglicky" autoCapitalize="off" autoComplete="off" spellCheck={false} autoFocus value={en} onChange={(e) => setEn(e.target.value)} />
      <input className="field min-w-0 flex-1" aria-label="Česky" autoComplete="off" value={cs} onChange={(e) => setCs(e.target.value)} />
      <span className="flex gap-2 max-sm:w-full">
        <button type="submit" className="btn btn--go max-sm:flex-1">Uložit</button>
        <button type="button" className="btn max-sm:flex-1" onClick={onCancel}>Zrušit</button>
      </span>
    </form>
  );
}
