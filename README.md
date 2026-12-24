# Angličtina

Příprava na státní maturitu z angličtiny (didaktický test, úroveň B1) pro někoho, kdo začíná skoro od nuly. Vypadá jako
slovník a záznamový arch: odpovědi se křížkují modrou propiskou, chyby opravuje červená tužka. Každý den řekne, co dělat,
a zbytek času nepřekáží.

**Otevři:** https://garon.cz/anglictina/ (jde nainstalovat jako aplikace a pak běží i bez internetu)

## Co v ní je

- **Dnes:** lekce poskládaná na 10 až 60 minut. Slovíčka, chyby z minula, jedna kapitola gramatiky, text nebo nahrávka.
  Napoprvé začíná tím, že si odškrtneš slova, která už znáš.
- **Kartičky:** 2 811 nejčastějších slov, každé s příkladem a překladem. Co umíš, se vrátí až za čas, co ne, hned znovu.
  Zkouší se z angličtiny, z češtiny, podle sluchu nebo psaním do věty.
- **Gramatika krok za krokem:** 36 kapitol od *I am* po *If I had known*. Krátké pravidlo, příklady, časté přešlapy
  a cvičení. K tomu přes dva tisíce dalších úloh, které jdou brát i samostatně.
- **Čtení a poslech:** 50 textů a 29 nahrávek, doplňování a diktáty. Na neznámé slovo stačí klepnout.
- **Psaní a ústní zkouška:** 16 vzorových prací rozebraných po odstavcích a 25 témat s otázkami. Odpověď si jde nahrát
  a porovnat se vzorovou.
- **Maturita nanečisto:** pět celých testů ve stavbě skutečné zkoušky, 64 úloh, 110 minut, 100 bodů. Nahrávky jdou pustit
  jen dvakrát, záznamový arch je vedle textu a po odevzdání je u každé úlohy vysvětlené, proč je to takhle. Jednotlivé
  části se dají trénovat zvlášť a bez hodin.
- **Opakování chyb:** co nevyšlo, se vrací, dokud to dvakrát po sobě nevyjde.
- **Příručka:** pravidla česky, přehled časů s časovou osou, tabulka nepravidelných sloves a tahák, který se vytiskne
  přesně na jeden list A4.

Slovíčka, věty i poslechy mají vlastní nahrávky, takže znějí všem stejně. Mluví na nich počítačový hlas
[Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0) s britskou výslovností. Co už jednou hrálo, hraje
i bez internetu, a poslechy se dají v nastavení stáhnout všechny najednou. Vlastní slovíčka čte hlas z prohlížeče.

## Klávesy

| | |
|---|---|
| Vybrat odpověď | `1` až `4` nebo `A` až `D` |
| Zkontrolovat, dál | `Enter` |
| Otočit kartičku, vím | `Mezerník` |
| Hledat | `/` |
| Skončit cvičení | `Esc` |

## Vývoj

```bash
npm install
npm run dev          # http://localhost:5173/anglictina/
npm test             # opakování slov, uznávání odpovědí, bodování testů, databáze, úplnost slovníku
npm run check:data   # jen kontrola úloh, textů a testů
npm run lint
npm run build        # dist/ včetně service workeru
```

React, Vite, TypeScript a Tailwind. Společné věci pro všechny aplikace (lišta, nastavení, zvuky, barvy) jsou ze sdíleného
kitu v `src/kit/`. Ten se tady needituje: mění se v `g92-kit` v repu `garon` a kopíruje skriptem `g92-kit/kit/sync.sh`.

```
src/
  lesson/, course/   denní lekce a 36 kapitol gramatiky
  vocab/             kartičky, třídění slov, slovník
  tasks/             jedno místo pro všechna cvičení: zadání, kontrola, oprava, výsledek
  exam/              maturita nanečisto: části, záznamový arch, hodiny, bodování, obrázky
  pages/, reference/ ostatní stránky a pravidla
  data/              slova, úlohy, texty, nahrávky, testy A až E
  voice/             nahrávky, náhradní hlas z prohlížeče a seznam všeho, co se čte nahlas
  ui/, styles/       stavební kameny a vzhled
  db.ts, srs.ts      uložený pokrok a plánování opakování
public/audio/        hotové nahrávky
tools/hlas/          jak se nahrávky vyrábějí
```

Pár věcí, na které pozor:

- **Id slov a úloh se nikdy nemění.** Je to klíč k uloženému pokroku. Slovo jde opravit, ale řádek v `data/words/` musí
  dál začínat stejným id.
- Každé slovo z textů, nahrávek a testů musí být ve slovníku nebo v `data/glossary.ts`, jinak by na ně nešlo klepnout.
  Hlídá to test.
- Změněný text potřebuje novou nahrávku, postup je v `tools/hlas/README.md`. U testů a poslechů to hlídá test, jinde
  do té doby čte hlas z prohlížeče.
- Která odpověď je správně, posuzuje `lib/answer.ts`: uznává stažené tvary, britský i americký pravopis a víc možností.
  Co se neuzná a mělo by, patří do `alternatives` u úlohy.
- Stránky se zapisují v `router.tsx`. Po sestavení z nich `scripts/postbuild.mjs` udělá samostatné soubory, takže přímá
  adresa odpoví rovnou.

Push do `main` spustí testy, sestavení a nasazení na GitHub Pages.

## Data a soukromí

Nic se nikam neposílá. Pokrok je v prohlížeči (IndexedDB `anglictina-db`, několik drobností v localStorage) a v nastavení
se dá stáhnout do souboru a zase načíst.

## Odkud je obsah

Výběr slov vychází z [New General Service List](https://www.newgeneralservicelist.com/) (Browne, Culligan a Phillips,
CC BY-SA 4.0). Texty, nahrávky, úlohy i testy jsou vlastní. Stavba testů odpovídá didaktickému testu, jak ho zveřejňuje
[CERMAT](https://maturita.cermat.cz/), jeho zadání tu ale nejsou.
