import type { DrillModule } from '../tasks/registry';
import type { Level } from '../tasks/types';

/**
 * "Krok za krokem": 36 chapters of grammar and usage in the order in which they are needed. The
 * daily lesson goes through them one after another; each has a short explanation and picks its
 * exercises from the practice modules.
 */
export interface Chapter {
  /** Stable, saved with the results (`chapter:<id>`). */
  id: string;
  level: Level;
  name: string;
  module: DrillModule;
  /** Which exercises of the module belong here (all of them when nothing is given). */
  topics?: readonly string[];
  mode?: string;
  levels?: readonly Level[];
  /** When and how, in two or three short sentences. */
  lead: string;
  /** Pattern: Czech label and an English line; *…* is the important part. */
  forms?: readonly (readonly [label: string, en: string])[];
  examples: readonly (readonly [en: string, cs: string])[];
  /** What Czech leads us to, and how it should be. */
  watch?: { wrong: string; right: string; why: string };
}

export const CHAPTERS: readonly Chapter[] = [
  // ─── A1: základy ─────────────────────────────────────────────────────
  {
    id: 'present-simple',
    level: 'A1',
    name: 'Přítomný čas prostý',
    module: 'grammar',
    topics: ['present_simple'],
    lead: 'Pro zvyky, fakta a všechno, co se děje pravidelně. Sloveso se nemění, jen u he, she a it dostane na konec -s.',
    forms: [
      ['věta', 'I *work*, she *works*'],
      ['otázka', '*Do* you work? *Does* she work?'],
      ['zápor', "I *don't* work. She *doesn't* work."],
    ],
    examples: [
      ['She *lives* in Brno.', 'Bydlí v Brně.'],
      ["We *don't eat* meat.", 'Nejíme maso.'],
      ['*Does* he *play* the guitar?', 'Hraje na kytaru?'],
    ],
    watch: { wrong: 'She live in Brno.', right: 'She lives in Brno.', why: 'U he, she a it se na -s snadno zapomene.' },
  },
  {
    id: 'word-order',
    level: 'A1',
    name: 'Pořadí slov ve větě',
    module: 'word_order',
    topics: ['basic_svo', 'negatives'],
    lead: 'Nejdřív kdo, potom co dělá, až pak ostatní. Podmět musí být v každé větě, i když ho česky vynecháváme.',
    examples: [
      ['*My sister plays* tennis on Fridays.', 'Sestra hraje v pátek tenis.'],
      ['*It is* cold today.', 'Dnes je zima.'],
      ["*He doesn't like* coffee.", 'Kávu nemá rád.'],
    ],
    watch: { wrong: 'Is cold today.', right: 'It is cold today.', why: 'Věta bez podmětu nejde. Když žádný není, postaví se na jeho místo it.' },
  },
  {
    id: 'questions',
    level: 'A1',
    name: 'Otázky',
    module: 'grammar',
    topics: ['questions'],
    lead: 'Na začátek patří pomocné sloveso: do, does nebo did. Věty s am, is, are a can si vystačí samy, jen se prohodí pořadí.',
    forms: [
      ['s do', '*Do* you like tea?'],
      ['s is', '*Is* she at home?'],
      ['s where', '*Where do* you live?'],
    ],
    examples: [
      ['*Do* you *like* this song?', 'Líbí se ti tahle písnička?'],
      ['*Where does* your brother *work*?', 'Kde pracuje tvůj bratr?'],
      ['*Can* you help me?', 'Můžeš mi pomoct?'],
    ],
    watch: { wrong: 'Where you live?', right: 'Where do you live?', why: 'Tázací slovo pomocné sloveso nenahradí.' },
  },
  {
    id: 'articles',
    level: 'A1',
    name: 'A, an, nebo the',
    module: 'articles',
    topics: ['first_mention', 'unique', 'countable'],
    lead: 'A (před samohláskou an) znamená nějaký, jeden z mnoha. The je ten, o kterém oba víme. Když o věci mluvíš poprvé, má a, podruhé už the.',
    examples: [
      ['There was *a* dog in the street. *The* dog was huge.', 'Na ulici byl pes. Ten pes byl obrovský.'],
      ['My mum is *a* teacher.', 'Máma je učitelka.'],
      ['*The* sun is shining.', 'Svítí slunce.'],
    ],
    watch: { wrong: 'She is teacher.', right: 'She is a teacher.', why: 'U povolání člen nesmí chybět.' },
  },
  {
    id: 'in-on-at',
    level: 'A1',
    name: 'In, on, at',
    module: 'prepositions',
    topics: ['time', 'place'],
    lead: 'Od velkého k přesnému: in pro roky, měsíce a města, on pro dny a plochy, at pro hodiny a konkrétní místa.',
    forms: [
      ['in', '*in* 2026, *in* May, *in* Prague'],
      ['on', '*on* Monday, *on* the table'],
      ['at', '*at* six, *at* school, *at* home'],
    ],
    examples: [
      ['My birthday is *in* June.', 'Narozeniny mám v červnu.'],
      ['The keys are *on* the table.', 'Klíče jsou na stole.'],
      ['School starts *at* eight.', 'Škola začíná v osm.'],
    ],
    watch: { wrong: 'We have maths in Monday.', right: 'We have maths on Monday.', why: 'Dny mají vždycky on, i když česky říkáme v pondělí.' },
  },
  {
    id: 'present-continuous',
    level: 'A1',
    name: 'Přítomný čas průběhový',
    module: 'grammar',
    topics: ['present_continuous'],
    lead: 'Pro to, co se děje právě teď, a pro domluvené plány. Am, is nebo are a sloveso s koncovkou -ing.',
    forms: [
      ['věta', 'I *am working*, she *is working*'],
      ['otázka', '*Are* you *working*?'],
      ['zápor', "We *aren't working*."],
    ],
    examples: [
      ['He *is reading* now.', 'Teď si čte.'],
      ['What *are* you *doing*?', 'Co děláš?'],
      ['We *are meeting* tomorrow.', 'Zítra se sejdeme.'],
    ],
    watch: { wrong: 'I am knowing him.', right: 'I know him.', why: 'Slovesa jako know, like a want se s -ing nepoužívají.' },
  },
  {
    id: 'past-simple',
    level: 'A1',
    name: 'Minulý čas prostý',
    module: 'grammar',
    topics: ['past_simple'],
    lead: 'Pro to, co se stalo a skončilo: včera, minulý týden, v roce 2020. Pravidelná slovesa dostanou -ed, nepravidelná mají vlastní tvar.',
    forms: [
      ['věta', 'We *worked*. They *went* home.'],
      ['otázka', '*Did* you *see* it?'],
      ['zápor', "She *didn't come*."],
    ],
    examples: [
      ['We *watched* a film yesterday.', 'Včera jsme koukali na film.'],
      ['She *went* to London last year.', 'Loni jela do Londýna.'],
      ['*Did* you *sleep* well?', 'Spalo se ti dobře?'],
    ],
    watch: { wrong: "I didn't went there.", right: "I didn't go there.", why: 'Minulost už vyjádřilo did. Sloveso za ním zůstane v základním tvaru.' },
  },
  {
    id: 'irregular-past',
    level: 'A1',
    name: 'Nepravidelná slovesa',
    module: 'irregular_verbs',
    mode: 'base_to_past',
    lead: 'Nejčastější slovesa mají pro minulost vlastní tvar. Nejlíp se pamatují nahlas a ve větě.',
    examples: [
      ['She *bought* a new phone.', 'Koupila si nový telefon. (buy)'],
      ['They *came* late.', 'Přišli pozdě. (come)'],
      ['He *saw* us yesterday.', 'Včera nás viděl. (see)'],
      ['We *had* a great time.', 'Skvěle jsme si to užili. (have)'],
    ],
    watch: { wrong: 'She buyed a new phone.', right: 'She bought a new phone.', why: 'Koncovka -ed patří jen k pravidelným slovesům.' },
  },
  {
    id: 'movement',
    level: 'A1',
    name: 'To, into, from',
    module: 'prepositions',
    topics: ['movement'],
    lead: 'To říká kam, from odkud a into dovnitř. Před home žádná předložka není.',
    examples: [
      ['We go *to* school by bus.', 'Do školy jezdíme autobusem.'],
      ['She comes *from* Slovakia.', 'Je ze Slovenska.'],
      ['He walked *into* the room.', 'Vešel do pokoje.'],
    ],
    watch: { wrong: "Let's go to home.", right: "Let's go home.", why: 'Slovo home už směr obsahuje, stejně jako české domů.' },
  },
  {
    id: 'future',
    level: 'A1',
    name: 'Will a going to',
    module: 'grammar',
    topics: ['future'],
    lead: 'Going to je plán, nebo něco, co je už vidět. Will je nápad v tu chvíli, slib nebo odhad.',
    forms: [
      ['plán', "We*'re going to* move."],
      ['nápad, slib', "I*'ll* help you."],
      ['zápor', "She *won't* come."],
    ],
    examples: [
      ['We *are going to* paint the kitchen in May.', 'V květnu budeme malovat kuchyň.'],
      ['I think it *will* rain.', 'Myslím, že bude pršet.'],
      ["Don't worry, I*'ll* call you.", 'Neboj, zavolám ti.'],
    ],
    watch: { wrong: 'I will to call you.', right: 'I will call you.', why: 'Po will jde sloveso rovnou, bez to.' },
  },
  {
    id: 'modals',
    level: 'A1',
    name: 'Can, must, should',
    module: 'grammar',
    topics: ['modals'],
    lead: 'Can znamená umět nebo moct, must muset a should je rada. Mají jen jeden tvar a sloveso za nimi je bez to.',
    examples: [
      ['She *can* swim.', 'Umí plavat.'],
      ['We *should* go home.', 'Měli bychom jít domů.'],
      ["You *mustn't* park here.", 'Tady se nesmí parkovat.'],
      ["You *don't have to* wait.", 'Nemusíš čekat.'],
    ],
    watch: { wrong: 'She cans swim.', right: 'She can swim.', why: 'K těmhle slovesům se -s nepřidává, ani u she.' },
  },
  {
    id: 'translate-a1',
    level: 'A1',
    name: 'Překlad jednoduchých vět',
    module: 'translation',
    levels: ['A1'],
    lead: 'Zkouška toho, co už máš za sebou. Nepřekládej slovo od slova. Nejdřív si řekni, kdo co dělá a kdy.',
    examples: [
      ["I'm hungry.", 'Mám hlad.'],
      ['How old are you?', 'Kolik ti je?'],
      ['There is a park near our house.', 'Blízko našeho domu je park.'],
    ],
  },

  // ─── A2: běžná angličtina ────────────────────────────────────────────
  {
    id: 'comparatives',
    level: 'A2',
    name: 'Stupňování',
    module: 'grammar',
    topics: ['comparatives'],
    lead: 'Krátká slova mají -er a the -est, dlouhá more a the most. Good a bad se mění celá.',
    forms: [
      ['krátké', 'cheap, *cheaper*, *the cheapest*'],
      ['dlouhé', 'useful, *more useful*, *the most useful*'],
      ['výjimky', 'good, *better*, *the best*; bad, *worse*, *the worst*'],
    ],
    examples: [
      ['The train is *faster than* the bus.', 'Vlak je rychlejší než autobus.'],
      ['It was *the best* day of the summer.', 'Byl to nejlepší den léta.'],
      ['He is *as tall as* his dad.', 'Je stejně vysoký jako táta.'],
    ],
    watch: { wrong: 'This one is more cheaper.', right: 'This one is cheaper.', why: 'Buď -er, nebo more. Nikdy obojí.' },
  },
  {
    id: 'similar-words',
    level: 'A2',
    name: 'Slova, která se pletou',
    module: 'confusables',
    topics: ['similar_meaning', 'similar_form'],
    lead: 'Česky jedno slovo, anglicky dvě. Nejlíp se rozliší v celé větě.',
    examples: [
      ['She *told* me a secret.', 'Řekla mi tajemství.'],
      ['She *said* goodbye.', 'Řekla sbohem.'],
      ['Can you *lend* me a pen?', 'Půjčíš mi propisku?'],
      ['Can I *borrow* your pen?', 'Můžu si půjčit tvou propisku?'],
    ],
    watch: { wrong: 'She said me a secret.', right: 'She told me a secret.', why: 'Když je ve větě komu, patří tam tell.' },
  },
  {
    id: 'past-continuous',
    level: 'A2',
    name: 'Minulý čas průběhový',
    module: 'grammar',
    topics: ['past_continuous'],
    lead: 'Pro děj, který zrovna běžel, když přišlo něco jiného. Was nebo were a sloveso s -ing.',
    forms: [
      ['věta', 'She *was sleeping*. They *were sleeping*.'],
      ['otázka', '*Were* you *sleeping*?'],
    ],
    examples: [
      ['It *was raining* when we left.', 'Když jsme odcházeli, pršelo.'],
      ['What *were* they *doing* at eight?', 'Co dělali v osm?'],
      ['We *were cooking* when the phone rang.', 'Zrovna jsme vařili, když zazvonil telefon.'],
    ],
    watch: { wrong: 'They was sleeping.', right: 'They were sleeping.', why: 'Was patří k I, he, she a it, ostatní mají were.' },
  },
  {
    id: 'adverbs',
    level: 'A2',
    name: 'Kam patří often a yesterday',
    module: 'word_order',
    topics: ['adverbs', 'time_place'],
    lead: 'Always, often a never stojí před slovesem, jen u be až za ním. Místo a čas patří na konec: nejdřív kde, potom kdy.',
    examples: [
      ['We *often* walk to school.', 'Do školy často chodíme pěšky.'],
      ['She is *never* late.', 'Nikdy nechodí pozdě.'],
      ['He was *at home yesterday*.', 'Včera byl doma.'],
    ],
    watch: { wrong: 'I very like it.', right: 'I like it very much.', why: 'Samotné very ke slovesu nepatří. Very much stojí až na konci.' },
  },
  {
    id: 'verb-prepositions',
    level: 'A2',
    name: 'Listen to, wait for',
    module: 'prepositions',
    topics: ['verb_prep', 'czech_different'],
    lead: 'Slovesa si nesou svou předložku a bývá jiná než v češtině. Vyplatí se učit je rovnou spolu.',
    examples: [
      ['She is *listening to* music.', 'Poslouchá hudbu.'],
      ['We are *waiting for* Tom.', 'Čekáme na Toma.'],
      ['It *depends on* the weather.', 'Záleží na počasí.'],
    ],
    watch: { wrong: 'I listen music every day.', right: 'I listen to music every day.', why: 'I když česky předložka není, anglicky tam být musí.' },
  },
  {
    id: 'present-perfect',
    level: 'A2',
    name: 'Předpřítomný čas',
    module: 'grammar',
    topics: ['present_perfect'],
    lead: 'Pro zkušenosti a pro to, co má výsledek teď. Kdy přesně, se neříká. Have nebo has a třetí tvar slovesa.',
    forms: [
      ['věta', 'They *have arrived*.'],
      ['otázka', '*Have* you ever *been* there?'],
      ['zápor', "She *hasn't called* yet."],
    ],
    examples: [
      ['We *have* never *been* to London.', 'V Londýně jsme nikdy nebyli.'],
      ['She *has* just *left*.', 'Právě odešla.'],
      ['They *have lived* here *for* ten years.', 'Bydlí tu deset let.'],
    ],
    watch: { wrong: 'I have seen him yesterday.', right: 'I saw him yesterday.', why: 'Jakmile řekneš kdy, patří tam minulý čas prostý.' },
  },
  {
    id: 'participles',
    level: 'A2',
    name: 'Třetí tvary sloves',
    module: 'irregular_verbs',
    mode: 'base_to_pp',
    lead: 'Patří za have a has a do trpného rodu. Někdy jsou stejné jako druhý tvar, někdy ne.',
    examples: [
      ['He has *written* three books.', 'Napsal tři knihy. (write, wrote)'],
      ['Someone has *taken* my coat.', 'Někdo mi vzal kabát. (take, took)'],
      ['We have *made* a cake.', 'Upekli jsme dort. (make, made)'],
    ],
    watch: { wrong: 'He has wrote three books.', right: 'He has written three books.', why: 'Za have a has je vždycky třetí tvar.' },
  },
  {
    id: 'phrasal-verbs',
    level: 'A2',
    name: 'Frázová slovesa',
    module: 'phrasal_verbs',
    mode: 'en',
    lead: 'Malé slovo za slovesem změní celý význam. Look je dívat se, look for hledat, look after starat se.',
    examples: [
      ['He *gets up* at six.', 'Vstává v šest.'],
      ["I'm *looking for* my phone.", 'Hledám telefon.'],
      ["Don't *give up*!", 'Nevzdávej to!'],
    ],
    watch: { wrong: 'Turn off it.', right: 'Turn it off.', why: 'It, him nebo them se vkládá doprostřed.' },
  },
  {
    id: 'collocations',
    level: 'A2',
    name: 'Make, do, have, take',
    module: 'idioms',
    topics: ['collocation'],
    lead: 'Některá slova patří k sobě a jiné spojení zní divně. Pravidlo na to není, pomáhá potkávat je ve větách.',
    examples: [
      ['Everybody *makes mistakes*.', 'Chyby dělá každý.'],
      ['I must *do my homework*.', 'Musím si udělat úkol.'],
      ["Let's *take a break*.", 'Dáme si přestávku.'],
      ['We *had a great time*.', 'Skvěle jsme si to užili.'],
    ],
    watch: { wrong: 'I did a mistake.', right: 'I made a mistake.', why: 'Česky obojí děláme, anglicky je chyba vždycky s make.' },
  },
  {
    id: 'if-real',
    level: 'A2',
    name: 'Když bude pršet',
    module: 'conditionals',
    topics: ['0', '1'],
    lead: 'Pro to, co se opravdu může stát. Za if je přítomný čas, i když jde o budoucnost. Will patří do druhé půlky.',
    forms: [
      ['platí vždycky', 'If you *heat* ice, it *melts*.'],
      ['může se stát', "If it *rains*, we*'ll stay* at home."],
    ],
    examples: [
      ['If you *study*, you *will pass*.', 'Když se budeš učit, uděláš to.'],
      ["I*'ll call* you if I *have* time.", 'Zavolám ti, jestli budu mít čas.'],
      ["We*'ll go* out if it *doesn't rain*.", 'Půjdeme ven, jestli nebude pršet.'],
    ],
    watch: { wrong: "If it will rain, we'll stay at home.", right: "If it rains, we'll stay at home.", why: 'Hned za if se will nepíše.' },
  },
  {
    id: 'zero-article',
    level: 'A2',
    name: 'Kdy člen vynechat',
    module: 'articles',
    topics: ['zero_general', 'zero_meals', 'geographic', 'institutions', 'superlatives'],
    lead: 'Bez členu jsou věci obecně, jídla a většina míst: music, lunch, Prague, at school. The mají řeky, moře a země složené z více slov.',
    examples: [
      ['*Music* makes people happy.', 'Hudba dělá lidem radost.'],
      ['We have *lunch* at one.', 'Obědváme v jednu.'],
      ['She lives in *the* United States.', 'Žije ve Spojených státech.'],
    ],
    watch: { wrong: 'The life is short.', right: 'Life is short.', why: 'O životě, lásce nebo sportu obecně se mluví bez členu.' },
  },
  {
    id: 'translate-a2',
    level: 'A2',
    name: 'Překlad běžných vět',
    module: 'translation',
    levels: ['A2'],
    lead: 'Nejdřív urči čas. Stalo se to a skončilo? Děje se to teď? Má to výsledek dnes? Slova pak doplníš snáz.',
    examples: [
      ['He has already left.', 'Už odešel.'],
      ['What are you going to do?', 'Co budeš dělat?'],
      ['It was the best film of the year.', 'Byl to nejlepší film roku.'],
    ],
  },

  // ─── B1: úroveň maturity ─────────────────────────────────────────────
  {
    id: 'passive',
    level: 'B1',
    name: 'Trpný rod',
    module: 'passive_voice',
    lead: 'Když nevíš, kdo to udělal, nebo na tom nezáleží. Be ve správném čase a třetí tvar slovesa.',
    forms: [
      ['teď', 'It *is made* in Italy.'],
      ['dřív', 'It *was built* in 1890.'],
      ['potom', 'It *will be finished* soon.'],
    ],
    examples: [
      ['English *is spoken* here.', 'Mluví se tu anglicky.'],
      ['His bike *was stolen* last night.', 'V noci mu ukradli kolo.'],
      ['It *must be done* today.', 'Musí se to udělat dnes.'],
    ],
    watch: { wrong: 'The house built in 1890.', right: 'The house was built in 1890.', why: 'Bez was by dům něco stavěl sám.' },
  },
  {
    id: 'if-unreal',
    level: 'B1',
    name: 'Kdyby',
    module: 'conditionals',
    topics: ['2'],
    lead: 'Pro to, co teď neplatí nebo se nejspíš nestane. Za if je minulý čas, ve druhé půlce would.',
    examples: [
      ['If we *had* a car, we *would drive* there.', 'Kdybychom měli auto, jeli bychom autem.'],
      ['It *would be* easier if he *helped* us.', 'Bylo by to snazší, kdyby nám pomohl.'],
      ['If I *were* you, I *would wait*.', 'Být tebou, počkám.'],
    ],
    watch: { wrong: 'If we would have time, we would come.', right: 'If we had time, we would come.', why: 'Would je jen v jedné půlce, nikdy hned za if.' },
  },
  {
    id: 'reported-speech',
    level: 'B1',
    name: 'Nepřímá řeč',
    module: 'reported_speech',
    lead: 'Když říkáš, co řekl někdo jiný, čas se posune o krok do minulosti: is je was, will je would. Z otázky se stane obyčejná věta.',
    forms: [
      ['věta', '“I*’m* tired.” → She said she *was* tired.'],
      ['otázka', '“Where *do* you *live*?” → He asked where we *lived*.'],
      ['prosba', '“Wait!” → She told us *to wait*.'],
    ],
    examples: [
      ['He said he *was* busy.', 'Řekl, že nemá čas.'],
      ['She asked *if* we *were* OK.', 'Zeptala se, jestli jsme v pořádku.'],
      ['They told us *not to worry*.', 'Řekli nám, ať si neděláme starosti.'],
    ],
    watch: { wrong: 'He asked where did we live.', right: 'He asked where we lived.', why: 'Do, does a did z nepřímé otázky vypadnou.' },
  },
  {
    id: 'word-formation',
    level: 'B1',
    name: 'Tvoření slov',
    module: 'word_formation',
    lead: 'Z jednoho slova vznikne celá rodina. Podle konce poznáš, jestli je to věc, vlastnost, nebo způsob.',
    forms: [
      ['věc', 'happi*ness*, informa*tion*, move*ment*'],
      ['vlastnost', 'use*ful*, danger*ous*, help*less*'],
      ['způsob', 'quick*ly*, careful*ly*'],
    ],
    examples: [
      ['She sings *beautifully*.', 'Zpívá krásně.'],
      ['Thank you for your *kindness*.', 'Děkuji za vaši laskavost.'],
      ['It was an *unusual* idea.', 'Byl to neobvyklý nápad.'],
    ],
    watch: { wrong: 'She sings beautiful.', right: 'She sings beautifully.', why: 'Na otázku jak odpovídá slovo s -ly.' },
  },
  {
    id: 'adjective-prepositions',
    level: 'B1',
    name: 'Good at, afraid of',
    module: 'prepositions',
    topics: ['adjective_prep'],
    lead: 'I přídavná jména mají svou předložku. Za ní stojí věc, nebo sloveso s -ing.',
    examples: [
      ['She is *good at* maths.', 'Matematika jí jde.'],
      ['He is *afraid of* spiders.', 'Bojí se pavouků.'],
      ['They are *interested in* learning Czech.', 'Chtěli by se učit česky.'],
    ],
    watch: { wrong: 'She is good in maths.', right: 'She is good at maths.', why: 'Když někomu něco jde, je to vždycky good at.' },
  },
  {
    id: 'false-friends',
    level: 'B1',
    name: 'Zrádná slova',
    module: 'confusables',
    topics: ['false_friend', 'czech_interference'],
    lead: 'Vypadají povědomě, ale znamenají něco jiného. Pomáhá pamatovat si je ve dvojici s tím správným.',
    examples: [
      ["What's the *current* price?", 'Jaká je aktuální cena?'],
      ["What's the *actual* price?", 'Jaká je skutečná cena?'],
      ["That's a *sensible* idea.", 'To je rozumný nápad.'],
      ['She is very *sensitive*.', 'Je hodně citlivá.'],
    ],
    watch: { wrong: 'He studies at a gymnasium.', right: 'He studies at a grammar school.', why: 'Gymnasium je tělocvična.' },
  },
  {
    id: 'czech-errors',
    level: 'B1',
    name: 'Typicky české chyby',
    module: 'czech_errors',
    lead: 'Věty přeložené slovo od slova, které anglicky nefungují. Když je znáš, zachytíš je i u sebe.',
    examples: [
      ['She *is* seventeen.', 'Je jí sedmnáct.'],
      ['*There is* a problem.', 'Je tu problém.'],
      ['We *are* right.', 'Máme pravdu.'],
    ],
    watch: { wrong: 'I am agree with you.', right: 'I agree with you.', why: 'Agree je samo o sobě sloveso, am k němu nepatří.' },
  },
  {
    id: 'if-past',
    level: 'B1',
    name: 'Kdyby tehdy',
    module: 'conditionals',
    topics: ['3', 'mixed'],
    lead: 'Pro minulost, kterou už nejde změnit. Za if had a třetí tvar, ve druhé půlce would have a třetí tvar.',
    forms: [
      ['tehdy i potom', 'If they *had known*, they *would have come*.'],
      ['tehdy a dnes', 'If they *had left* earlier, they *would be* here now.'],
    ],
    examples: [
      ['If we *had hurried*, we *would have caught* the train.', 'Kdybychom si pospíšili, vlak bychom stihli.'],
      ['She *would have helped* if they *had asked* her.', 'Byla by pomohla, kdyby ji požádali.'],
    ],
    watch: { wrong: 'If they would have known, they would have come.', right: 'If they had known, they would have come.', why: 'Ani v minulosti za if would nepatří.' },
  },
  {
    id: 'idioms',
    level: 'B1',
    name: 'Idiomy',
    module: 'idioms',
    topics: ['emotions', 'effort', 'communication', 'money', 'relationships', 'general'],
    lead: 'Celá spojení, která nejde přeložit doslova. V testu pomůže odhadnout význam podle zbytku věty.',
    examples: [
      ['The test was *a piece of cake*.', 'Ten test byl hračka.'],
      ['That name *rings a bell*.', 'To jméno mi něco říká.'],
      ['The tickets *cost an arm and a leg*.', 'Lístky stály majlant.'],
    ],
  },
  {
    id: 'error-correction',
    level: 'B1',
    name: 'Najdi chybu',
    module: 'error_correction',
    lead: 'V každé větě je jedna. Ptej se postupně: má sloveso správnou osobu a čas? Nechybí člen? Sedí předložka?',
    examples: [],
    watch: { wrong: 'She have two brothers.', right: 'She has two brothers.', why: 'Takhle to vypadá: najít have a napsat has.' },
  },
  {
    id: 'sentence-transform',
    level: 'B1',
    name: 'Řekni to jinak',
    module: 'sentence_transform',
    lead: 'Dvě věty, jeden význam. Zadané slovo se nesmí změnit, všechno kolem něj ano.',
    examples: [
      ["It's too cold to swim. → It *isn't warm enough* to swim.", 'zadané slovo ENOUGH'],
      ['They built it in 1890. → It *was built* in 1890.', 'zadané slovo WAS'],
    ],
  },
  {
    id: 'translate-b1',
    level: 'B1',
    name: 'Překlad složitějších vět',
    module: 'translation',
    levels: ['B1'],
    lead: 'Poslední kapitola. Hledej slova, která prozradí stavbu: kdyby, prý, už tři roky, bylo postaveno.',
    examples: [
      ['She has been working here for three years.', 'Pracuje tu už tři roky.'],
      ['It is said to be the oldest tree in the country.', 'Je to prý nejstarší strom v zemi.'],
    ],
  },
];

export const chapterById = (id: string) => CHAPTERS.find((c) => c.id === id);

export const LEVEL_NAMES: Record<Level, string> = {
  A1: 'Základy',
  A2: 'Běžná angličtina',
  B1: 'Úroveň maturity',
};
