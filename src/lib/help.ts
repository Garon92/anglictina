import { setHelp } from '../kit';

/** Text behind the "?" in the app bar and in the settings. */
export function registerHelp() {
  return setHelp({
    intro: 'Stačí jedna krátká lekce denně. Appka sama hlídá, co je potřeba zopakovat.',
    sections: [
      { title: 'Dnes', text: 'Dnešní lekce poskládá slovíčka, tvoje chyby, kousek gramatiky a čtení nebo poslech. Můžeš ji kdykoli přerušit a vrátit se.' },
      { title: 'Slovíčka', text: 'Co umíš, uvidíš za pár dní, co ne, vrátí se hned. Odpovídej poctivě, jinak se slova vracejí ve špatnou chvíli.' },
      { title: 'Chyby', text: 'Každá chyba se ti vrátí, dokud ji dvakrát po sobě nezvládneš.' },
      { title: 'Maturita', text: 'Cvičné testy podle CERMATu: 110 minut, 100 bodů, hranice 44 %. Rozdělaný test můžeš dokončit později.' },
      { title: 'Data', text: 'Všechno zůstává jen v tomhle zařízení. Záloha je v Nastavení.' },
    ],
    keys: [
      { keys: ['1', '2', '3', '4'], text: 'výběr odpovědi (jde i A až D), hodnocení kartičky' },
      { keys: ['Enter'], text: 'zkontrolovat, další úloha' },
      { keys: ['Mezerník'], text: 'otočit kartičku' },
      { keys: ['Esc'], text: 'ukončit cvičení' },
      { keys: ['/'], text: 'hledat ve slovníku a pravidlech' },
      { keys: ['M'], text: 'zvuk zapnout nebo vypnout' },
    ],
  });
}
