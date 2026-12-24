import { useCallback, useEffect, useState } from 'react';
import { deleteMistakes, getAllMistakes } from '../db';
import { countLabel, toast } from '../kit';
import { displayAnswer } from '../lib/answer';
import { safeConfirm } from '../lib/confirm';
import { moduleTitle } from '../modules';
import { MISTAKE_ROUND, mistakeKeyOf, mistakeRound, type MistakeEntry } from '../tasks/mistakes';
import { SHOWN } from '../tasks/check';
import { TaskRun } from '../tasks/TaskRun';
import type { MistakeItem } from '../types';
import { Icon } from '../ui/icons';
import { Empty, Fold, Label, PageHead } from '../ui/ui';
import { guessLang } from '../utils';
import { Link } from 'react-router';

const LISTED = 60;

export default function Mistakes() {
  const [all, setAll] = useState<MistakeItem[] | null>(null);
  const [now, setNow] = useState(0);
  const [round, setRound] = useState<{ no: number; entries: MistakeEntry[] } | null>(null);

  const reload = useCallback(async () => {
    const list = await getAllMistakes().catch(() => []);
    setNow(Date.now());
    setAll(list);
  }, []);
  useEffect(() => void reload(), [reload]);

  if (!all) return null;
  const active = all.filter((m) => !m.resolvedAt);
  const due = active.filter((m) => m.dueAt <= now);
  const fixed = all.length - active.length;

  async function start() {
    const fresh = (await getAllMistakes()).filter((m) => !m.resolvedAt);
    const waiting = fresh.filter((m) => m.dueAt <= Date.now());
    const entries = await mistakeRound(waiting.length ? waiting : fresh);
    if (entries.length === 0) {
      setRound(null);
      return void reload();
    }
    setRound({ no: (round?.no ?? 0) + 1, entries });
    window.scrollTo({ top: 0 });
  }

  if (round) {
    return (
      <TaskRun
        key={round.no}
        entries={round.entries}
        module="mistakes"
        title="Opakování chyb"
        mixed
        session={{ mistakeKey: mistakeKeyOf, onSaved: () => void reload() }}
        onExit={() => { setRound(null); void reload(); }}
        onAgain={active.length > 0 ? () => void start() : undefined}
      />
    );
  }

  async function remove(m: MistakeItem) {
    await deleteMistakes([m.key]);
    toast('Odebráno, už se nevrátí');
    void reload();
  }
  async function clear() {
    const ok = await safeConfirm({ title: 'Smazat všechny chyby?', message: 'Přestanou se vracet k opakování. Statistiky zůstanou.', confirmLabel: 'Smazat', danger: true });
    if (!ok) return;
    await deleteMistakes(all!.map((m) => m.key));
    void reload();
  }

  const groups = new Map<string, MistakeItem[]>();
  for (const m of active) groups.set(m.module, [...(groups.get(m.module) ?? []), m]);
  const sorted = [...groups].sort((a, b) => b[1].length - a[1].length);
  return (
    <div className="page">
      <PageHead back="/practice" title="Opakování chyb" sub="Každá chyba se vrátí, dokud ji dvakrát po sobě nezvládneš. Mezi pokusy je aspoň den." />
      {active.length === 0 ? (
        <Empty
          title={fixed ? 'Všechny chyby jsou opravené' : 'Zatím tu nic není'}
          action={<Link to="/practice" className="btn btn--go">Vybrat cvičení</Link>}
        >
          {fixed ? `Zatím jich máš za sebou ${fixed}. Nové se tu objeví samy.` : 'Když se v nějakém cvičení spleteš, úloha se sem uloží.'}
        </Empty>
      ) : (
        <>
          <section className="sheet">
            <dl className="tally">
              <div>
                <dt>k opakování dnes</dt>
                <dd>{due.length}</dd>
              </div>
              <div>
                <dt>čeká na další dny</dt>
                <dd>{active.length - due.length}</dd>
              </div>
              <div>
                <dt>opraveno</dt>
                <dd>{fixed}</dd>
              </div>
            </dl>
            <div className="drill__go">
              <button type="button" className={`btn btn--big w-full${due.length ? ' btn--go' : ''}`} onClick={() => void start()}>
                {due.length ? `Opakovat ${countLabel(Math.min(MISTAKE_ROUND, due.length), 'chybu', 'chyby', 'chyb')}` : 'Projít je už dnes'}
              </button>
            </div>
          </section>
          <Label side={<button type="button" className="linkbtn" onClick={() => void clear()}>Smazat všechny</button>}>Podle cvičení</Label>
          <div className="sheet folds">
            {sorted.map(([module, items]) => (
              <Fold key={module} title={<>{moduleTitle(module)} <span className="note ml-auto">{items.length}</span></>}>
                <ul className="fixes -mx-0.5">
                  {items.slice(0, LISTED).map((m) => (
                    <li key={m.key} className="flex items-start gap-2 !py-1.5">
                      <div className="min-w-0 flex-1">
                        <p className="fixes__q" lang={guessLang(m.prompt)}>{m.prompt}</p>
                        <p className="ok font-semibold" lang={guessLang(m.answer)}>{displayAnswer(m.answer, SHOWN)}</p>
                      </div>
                      <button type="button" className="speak !text-muted" aria-label="Už neopakovat" title="Už neopakovat" onClick={() => void remove(m)}>
                        <Icon name="close" size={18} />
                      </button>
                    </li>
                  ))}
                </ul>
                {items.length > LISTED && <p className="note">a dalších {items.length - LISTED}</p>}
              </Fold>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
