import { lazy, type ComponentType } from 'react';
import type { DrillModule } from '../tasks/registry';

/** What a list of rules or words next to the exercise gets: the current choice on the page. */
export interface MoreProps {
  topic?: string;
  level?: string;
}

interface DrillDef {
  /** One sentence under the title: what it is about. */
  lead: string;
  /** Rules or a word list belonging to the exercise. */
  More: ComponentType<MoreProps>;
  moreTitle: string;
}

const GrammarRules = lazy(() => import('../reference/GrammarRules'));

/** Everything that differs between the practice pages. */
export const DRILLS: Record<DrillModule, DrillDef> = {
  grammar: { lead: 'Doplňování, výběr i krátké překlady ze všech témat. Můžeš si vybrat jen jedno.', More: GrammarRules, moreTitle: 'Pravidla' },
  articles: { lead: 'Čeština členy nemá, proto jsou nejčastější chybou. Pomáhá pár pravidel a hodně příkladů.', More: lazy(() => import('../reference/ArticleRules')), moreTitle: 'Pravidla' },
  prepositions: { lead: 'Předložky se málokdy překládají slovo od slova. Uč se je celé i se slovesem.', More: lazy(() => import('../reference/PrepositionRules')), moreTitle: 'Pravidla' },
  conditionals: { lead: 'Co se stane, když… Podle typu věty se mění čas slovesa.', More: lazy(() => import('../reference/ConditionalRules')), moreTitle: 'Typy vět' },
  passive_voice: { lead: 'Důležité je, co se stalo, ne kdo to udělal: be + třetí tvar slovesa.', More: lazy(() => import('../reference/PassiveRules')), moreTitle: 'Tvoření podle času' },
  reported_speech: { lead: 'Jak zopakovat, co někdo řekl. Čas se většinou posouvá o jeden krok do minulosti.', More: lazy(() => import('../reference/ReportedRules')), moreTitle: 'Pravidla' },
  word_order: { lead: 'Angličtina má pořadí slov pevné. Klepej na slova, jak jdou za sebou.', More: lazy(() => import('../reference/OrderRules')), moreTitle: 'Pravidla' },
  error_correction: { lead: 'V každé větě je jedna chyba. Najdi ji a oprav.', More: GrammarRules, moreTitle: 'Pravidla' },
  sentence_transform: { lead: 'Dvě věty se stejným významem. Doplň druhou tak, aby v ní bylo zadané slovo.', More: GrammarRules, moreTitle: 'Pravidla' },
  czech_errors: { lead: 'Věty, ve kterých nás čeština svádí k chybě. Vyber tu anglickou.', More: lazy(() => import('../reference/CzechErrorList')), moreTitle: 'Všechny chyby pohromadě' },
  translation: { lead: 'Celé věty z češtiny. Drobné odchylky appka uzná a svou verzi můžeš obhájit.', More: GrammarRules, moreTitle: 'Pravidla' },
  irregular_verbs: { lead: 'Zhruba stovka sloves, která se musí naučit. Nejdřív kartičky, potom psaní.', More: lazy(() => import('../reference/IrregularTable')), moreTitle: 'Tabulka' },
  phrasal_verbs: { lead: 'Sloveso + malé slovo = nový význam. Nejlíp se učí ve větě.', More: lazy(() => import('../reference/PhrasalList')), moreTitle: 'Seznam' },
  idioms: { lead: 'Slova, která patří k sobě: make a mistake, ale do homework.', More: lazy(() => import('../reference/IdiomList')), moreTitle: 'Seznam' },
  confusables: { lead: 'Dvojice, které si pleteme, a slova, která jen vypadají česky.', More: lazy(() => import('../reference/ConfusableList')), moreTitle: 'Všechny dvojice' },
  word_formation: { lead: 'Z jednoho slova celá rodina: beauty, beautiful, beautifully.', More: lazy(() => import('../reference/FamilyList')), moreTitle: 'Rodiny slov' },
  vocab_topics: { lead: '', More: GrammarRules, moreTitle: '' },
};
