import { Marked } from '../reference/Marked';
import { Icon } from '../ui/icons';
import { PageHead } from '../ui/ui';

interface Part {
  title: string;
  head?: string[];
  /** Cells; English ones are listed in `en`, *…* marks the important part. */
  rows: string[][];
  en: number[];
}

/** Everything that fits on one sheet of paper. */
const PARTS: Part[] = [
  {
    title: 'Časy',
    head: ['', 'kladně', 'záporně', 'otázka', 'poznáš podle'],
    en: [1, 2, 3, 4],
    rows: [
      ['přítomný prostý', 'she *works*', "she *doesn't work*", '*does* she *work*?', 'every day, usually, never'],
      ['přítomný průběhový', 'she *is working*', "she *isn't working*", '*is* she *working*?', 'now, at the moment'],
      ['minulý prostý', 'she *worked*', "she *didn't work*", '*did* she *work*?', 'yesterday, last week, ago'],
      ['minulý průběhový', 'she *was working*', "she *wasn't working*", '*was* she *working*?', 'while, when, at that time'],
      ['předpřítomný', 'she *has worked*', "she *hasn't worked*", '*has* she *worked*?', 'ever, never, just, yet, since, for'],
      ['předminulý', 'she *had worked*', "she *hadn't worked*", '*had* she *worked*?', 'before, after, by the time'],
      ['budoucí', 'she *will work*', "she *won't work*", '*will* she *work*?', 'I think, probably, tomorrow'],
      ['plán', "she*'s going to work*", "she *isn't going to work*", '*is* she *going to work*?', 'tonight, next week'],
    ],
  },
  {
    title: 'Podmínkové věty',
    en: [1],
    rows: [
      ['vždycky to tak je', 'If you *heat* ice, it *melts*.'],
      ['může se stát', 'If it *rains*, I *will stay* at home.'],
      ['jen si to představuju', 'If I *were* rich, I *would travel*.'],
      ['už se to nezmění', 'If I *had studied*, I *would have passed*.'],
    ],
  },
  {
    title: 'Trpný rod: be + třetí tvar',
    en: [1],
    rows: [
      ['přítomný', 'English *is spoken* here.'],
      ['minulý', 'The book *was written* in 1990.'],
      ['předpřítomný', 'The car *has been repaired*.'],
      ['budoucí', 'The letter *will be sent* tomorrow.'],
      ['se slovesem can, must…', 'It *can be done*.'],
    ],
  },
  {
    title: 'Nepřímá řeč: o krok do minulosti',
    en: [0, 1],
    rows: [
      ['“I *like* it.”', 'He said he *liked* it.'],
      ['“I *am working*.”', 'She said she *was working*.'],
      ['“I *went* home.”', 'He said he *had gone* home.'],
      ['“I *will* help.”', 'She said she *would* help.'],
      ['“I *can* swim.”', 'He said he *could* swim.'],
      ['“*Do you like* it?”', 'He asked *if I liked* it.'],
      ['“Where *do you live*?”', 'She asked where *I lived*.'],
      ['“*Sit* down.”', 'He told me *to sit* down.'],
    ],
  },
  {
    title: 'Způsobová slovesa',
    en: [0, 2],
    rows: [
      ['can', 'umět, moct', 'I *can* swim.'],
      ['could', 'uměl; zdvořilá prosba', '*Could* you help me?'],
      ['may, might', 'možná', 'It *might* rain.'],
      ['must', 'muset; určitě', 'You *must* be tired.'],
      ["mustn't", 'nesmět', "You *mustn't* smoke here."],
      ['have to', 'muset (pravidlo)', 'I *have to* get up early.'],
      ["don't have to", 'nemuset', "You *don't have to* come."],
      ['should', 'měl by', 'You *should* see a doctor.'],
      ['would', 'by; zdvořilá nabídka', '*Would* you like some tea?'],
    ],
  },
  {
    title: 'Členy',
    en: [0, 2],
    rows: [
      ['a, an', 'poprvé, jeden z mnoha, povolání', 'I saw *a* dog. She is *a* teacher.'],
      ['the', 'víme který, jediný svého druhu', '*The* dog was big. *The* sun is hot.'],
      ['nic', 'obecně v množném čísle, města a státy', 'Dogs are loyal. I live in Brno.'],
    ],
  },
  {
    title: 'Předložky',
    en: [0, 2],
    rows: [
      ['in', 'měsíc, rok, období, část dne', '*in* May, *in* 2020, *in* summer, *in* the morning'],
      ['on', 'den, datum', '*on* Monday, *on* 5 May'],
      ['at', 'hodina, noc, svátky', "*at* five o'clock, *at* night, *at* Christmas"],
      ['in', 'uvnitř', '*in* the room, *in* Prague, *in* a car'],
      ['on', 'na povrchu, v dopravě', '*on* the table, *on* the wall, *on* the bus'],
      ['at', 'u, na místě', '*at* home, *at* school, *at* the bus stop'],
    ],
  },
  {
    title: 'Stupňování',
    en: [1],
    rows: [
      ['krátká', 'tall, tall*er*, the tall*est*; big, big*ger*, the big*gest*'],
      ['na -y', 'happy, happ*ier*, the happ*iest*'],
      ['dlouhá', 'beautiful, *more* beautiful, the *most* beautiful'],
      ['nepravidelná', 'good, *better*, the *best*; bad, *worse*, the *worst*'],
      ['porovnání', 'taller *than* me, *as* tall *as* me, *not as* tall *as* me'],
    ],
  },
  {
    title: 'Slovosled',
    en: [1],
    rows: [
      ['věta', 'I *often meet* my friends in the park on Saturday.'],
      ['často, vždy, nikdy', 'She *always gets* up early. She *is always* late.'],
      ['otázka', 'Where *does he live*? What *are you doing*?'],
      ['otázka na podmět', 'Who *lives* here? What *happened*?'],
    ],
  },
  {
    title: 'Počitatelné a nepočitatelné',
    en: [1, 2],
    rows: [
      ['hodně', '*many* apples', '*much* water, *a lot of* water'],
      ['málo', '*a few* apples', '*a little* water'],
      ['nějaký', 'I have *some* milk.', "*Is* there *any* milk? There isn't *any* milk."],
    ],
  },
];

export default function Cheatsheet() {
  return (
    <div className="page page--wide cheat">
      <PageHead back="/practice" title="Gramatika na jedné stránce" sub={<span className="print:hidden">Vytiskne se na jeden list papíru.</span>}>
        <button type="button" className="btn btn--go print:!hidden" onClick={() => window.print()}>
          <Icon name="print" />
          Vytisknout
        </button>
      </PageHead>
      <div className="cheat__cols">
        {PARTS.map((p, i) => (
          <section key={p.title} className={`cheat__part${i === 0 ? ' cheat__part--wide' : ''}`}>
            <h2>{p.title}</h2>
            <div className="sheet cheat__scroll">
              <table>
                {p.head && (
                  <thead>
                    <tr>{p.head.map((h, j) => <th key={j} scope="col">{h}</th>)}</tr>
                  </thead>
                )}
                <tbody>
                  {p.rows.map((r) => (
                    <tr key={r.join()}>
                      {r.map((c, j) => <td key={j}>{p.en.includes(j) ? <Marked text={c} /> : c}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
