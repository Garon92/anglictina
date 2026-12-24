import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { getFavorites, useFavorites, type FavoriteItem } from '../favorites';
import { useSpeaker } from '../hooks/useSpeaker';
import { countLabel, toast } from '../kit';
import { copyText } from '../lib/clipboard';
import { pairTask, type Pair } from '../tasks/build/pairs';
import { TaskRun } from '../tasks/TaskRun';
import type { Entry } from '../tasks/types';
import { Star } from '../ui/Star';
import { Empty, Label, PageHead, Select, Speak } from '../ui/ui';
import { shuffleArray, uniqueBy } from '../utils';
import { favoritePair } from '../vocab/pools';

const TYPES: Record<FavoriteItem['type'], string> = {
  vocab: 'Slovíčka',
  phrase: 'Fráze',
  irregular: 'Nepravidelná slovesa',
  idiom: 'Idiomy',
  collocation: 'Ustálená spojení',
};
const MIN_QUIZ = 4;
const ROUND = 15;

const newest = (list: readonly FavoriteItem[]) => [...list].sort((a, b) => b.addedAt - a.addedAt);

export default function Favorites() {
  const now = useFavorites();
  // Items whose star was just taken off stay in the list until the page is left, so it can be put back.
  const [items] = useState(() => newest(getFavorites()));
  const [type, setType] = useState('');
  const [run, setRun] = useState<{ no: number; entries: Entry[] } | null>(null);
  const { say } = useSpeaker();

  const used = useMemo(() => (Object.keys(TYPES) as FavoriteItem['type'][]).filter((t) => items.some((i) => i.type === t)), [items]);
  const list = items.filter((i) => !type || i.type === type);

  function start() {
    const pairs: Pair[] = uniqueBy(now.filter((f) => !type || f.type === type).map(favoritePair), (p) => p.en.toLowerCase());
    const entries = shuffleArray(pairs)
      .slice(0, ROUND)
      .map((p, i): Entry => ({ id: p.id, make: () => pairTask(p, i % 2 ? 'cs' : 'en', pairs) }));
    setRun({ no: (run?.no ?? 0) + 1, entries });
    window.scrollTo({ top: 0 });
  }
  async function copy() {
    const ok = await copyText(list.map((i) => `${i.text} – ${i.translation}`).join('\n'));
    toast(ok ? 'Seznam je zkopírovaný' : 'Kopírování prohlížeč nepovolil', { variant: ok ? 'success' : 'danger' });
  }

  if (run) {
    return <TaskRun key={run.no} entries={run.entries} module="favorites_quiz" title="Oblíbené" onExit={() => setRun(null)} onAgain={start} />;
  }
  if (items.length === 0) {
    return (
      <div className="page">
        <PageHead back="/practice" title="Oblíbené" />
        <Empty title="Zatím tu nic není" action={<Link to="/search" className="btn btn--go">Najít slovo</Link>}>
          Klepni na hvězdičku u slova na kartičce, ve slovníku nebo v textu a objeví se tady.
        </Empty>
      </div>
    );
  }
  const count = Math.min(ROUND, now.filter((f) => !type || f.type === type).length);
  return (
    <div className="page">
      <PageHead back="/practice" title="Oblíbené" sub="Slova a fráze, u kterých je hvězdička." />
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn--go" disabled={count < MIN_QUIZ} onClick={start}>
          {count < MIN_QUIZ ? `Kvíz je od ${MIN_QUIZ} slov` : `Procvičit ${count}`}
        </button>
        <button type="button" className="btn" onClick={() => void copy()}>Kopírovat seznam</button>
      </div>
      <Label
        side={used.length > 1 && (
          <span className="w-52 max-w-[60%]">
            <Select label="Druh" value={type} onChange={setType} options={[{ value: '', label: 'Všechno' }, ...used.map((t) => ({ value: t as string, label: TYPES[t] }))]} />
          </span>
        )}
      >
        {countLabel(list.length, 'položka', 'položky', 'položek')}
      </Label>
      <ul className="sheet dict">
        {list.map((f) => (
          <li key={f.id}>
            <p className="dict__text">
              <span className="dict__head" lang="en">{f.text}</span> {f.translation}
            </p>
            <Speak onClick={() => say(f.text)} label={`Přehrát: ${f.text}`} />
            <Star item={f} />
          </li>
        ))}
      </ul>
    </div>
  );
}
