import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useSettings } from '../App';
import { useEnglishVoice } from '../hooks/useEnglishVoice';
import { countLabel, toast } from '../kit';
import { appStore } from '../lib/appStore';
import { FormRow, Label, PageHead, Row, Select } from '../ui/ui';
import { MODES, type VocabMode } from './ask';
import { CardRun } from './CardRun';
import { dealCards, getDeckOverview, type Deal, type DeckOverview } from './deck';
import { Sorter, sortedUpTo } from './Sorter';
import { WordList } from './WordList';

const EXTRA = 5;
/** Below this many known words sorting saves the most time. */
const NEWCOMER = 40;

type View = { kind: 'home' } | { kind: 'sort' } | { kind: 'cards'; no: number; deal: Deal };

export default function VocabPage() {
  const { settings } = useSettings();
  const [params, setParams] = useSearchParams();
  const [overview, setOverview] = useState<DeckOverview | null>(null);
  const [sorted, setSorted] = useState(0);
  const [mode, setMode] = useState<VocabMode>(() => appStore.get('vocabDirection'));
  const [view, setView] = useState<View>({ kind: 'home' });
  const [round, setRound] = useState(0);
  const voice = useEnglishVoice();

  const refresh = useCallback(async () => {
    const [o, n] = await Promise.all([getDeckOverview(settings), sortedUpTo()]);
    setSorted(n);
    setOverview(o);
  }, [settings]);
  useEffect(() => void refresh(), [refresh]);

  const start = useCallback(
    async (extra = 0) => {
      const deal = await dealCards(settings, { extra });
      if (deal.cards.length === 0) return;
      setRound((n) => n + 1);
      setView({ kind: 'cards', no: round + 1, deal });
      window.scrollTo({ top: 0 });
    },
    [settings, round],
  );

  // A link with ?start=1 goes straight to the cards.
  const auto = useRef(params.has('start') || params.has('new'));
  useEffect(() => {
    if (!auto.current) return;
    auto.current = false;
    setParams({}, { replace: true });
    void start();
  }, [start, setParams]);

  const home = () => {
    setView({ kind: 'home' });
    void refresh();
    window.scrollTo({ top: 0 });
  };

  if (view.kind === 'sort') {
    return (
      <Sorter
        onExit={(known) => {
          if (known > 0) toast(`Odškrtnuto: ${countLabel(known, 'slovo', 'slova', 'slov')}. Učit se budeš jen ta ostatní.`, { variant: 'success' });
          home();
        }}
      />
    );
  }
  if (view.kind === 'cards') {
    return (
      <CardRun
        key={view.no}
        deal={view.deal}
        mode={mode}
        onExit={home}
        more={<button type="button" className="btn" onClick={() => void start(EXTRA)}>Dalších {EXTRA} nových</button>}
      />
    );
  }
  if (!overview) return null;

  const { due, fresh, seen } = overview;
  const waiting = due + fresh > 0;
  const newcomer = seen < NEWCOMER && sorted === 0;
  return (
    <div className="page page--mid">
      <PageHead back="/practice" title="Kartičky" sub="Co umíš, se vrátí až za čas. Co ne, hned znovu." />
      <div className="drill">
        <section className="drill__start sheet" aria-label="Dnešní kartičky">
          {newcomer && (
            <div className="border-b border-border p-3.5">
              <p className="font-semibold">Nejdřív odškrtni, co už umíš</p>
              <p className="note mt-0.5">Začíná se nejběžnějšími slovy a spoustu z nich nejspíš znáš. Za dvě minuty zůstanou jen ta, která stojí za učení.</p>
              <button type="button" className="btn btn--go btn--big mt-2.5 w-full" onClick={() => setView({ kind: 'sort' })}>Roztřídit slova</button>
            </div>
          )}
          <dl className="tally">
            <div>
              <dt>k opakování</dt>
              <dd>{due}</dd>
            </div>
            <div>
              <dt>nových</dt>
              <dd>{fresh}</dd>
            </div>
          </dl>
          <div className="form border-t border-border">
            <FormRow label="Zkoušet" wide>
              <Select
                label="Zkoušet"
                value={mode}
                options={MODES.filter((m) => m.value !== 'listen' || voice !== 'no')}
                onChange={(m) => {
                  setMode(m);
                  appStore.set('vocabDirection', m);
                }}
              />
            </FormRow>
          </div>
          <div className="drill__go">
            {waiting ? (
              <button type="button" className={`btn btn--big w-full${newcomer ? '' : ' btn--go'}`} onClick={() => void start()}>Začít</button>
            ) : (
              <button type="button" className="btn btn--big w-full" onClick={() => void start(EXTRA)}>Přidat {EXTRA} nových</button>
            )}
            <p className="note mt-2">
              {waiting ? '' : 'Na dnešek je hotovo. '}
              Denně {countLabel(settings.newCardsPerDay, 'nové slovo', 'nová slova', 'nových slov')}, změníš to v <Link to="/settings">nastavení</Link>.
            </p>
          </div>
          {!newcomer && (
            <div className="border-t border-border">
              <Row onClick={() => setView({ kind: 'sort' })} mark={{ icon: 'check' }} name="Roztřídit slova" desc="odškrtni, co už umíš, ať se s tím nezdržuješ" />
            </div>
          )}
          {seen > 0 && <Stages o={overview} />}
        </section>
        <section className="drill__more" aria-labelledby="dict">
          <Label id="dict">Slovník</Label>
          <WordList />
        </section>
      </div>
    </div>
  );
}

/** One bar: words being learned, holding for a while, and sitting firmly. */
export function Stages({ o }: { o: DeckOverview }) {
  const parts = [
    { n: o.learning, label: 'se učíš', color: 'color-mix(in oklab, var(--accent) 26%, var(--g92-surface))' },
    { n: o.young, label: 'si pamatuješ', color: 'color-mix(in oklab, var(--accent) 58%, var(--g92-surface))' },
    { n: o.mature, label: 'umíš', color: 'var(--accent)' },
  ];
  return (
    <div className="stages">
      <div className="stages__bar" aria-hidden="true">
        {parts.map((p) => p.n > 0 && <span key={p.label} style={{ flexGrow: p.n, background: p.color }} />)}
      </div>
      <ul>
        {parts.filter((p) => p.n > 0).map((p) => (
          <li key={p.label}>
            <i style={{ background: p.color }} aria-hidden="true" />
            <b>{p.n}</b> {p.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
