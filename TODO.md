# Fitko – evidence vývoje

Stav k 30. 11. 2026. Produkční commit zveřejňuje [release.json](https://petergramantik.github.io/Fitko/release.json). GitHub Pages nasazuje větev `main`.

## Dokončeno

| Změna | Výsledek a ověření |
| --- | --- |
| [PR #12](https://github.com/petergramantik/Fitko/pull/12) · `ca98e13` | Výchozí produkční soubory odpovídaly sestavení `a333e99`. Revize PR odstranila oddělené zápisy draftu a historie, vznikla obnova předimportní kopie. Starší logy se migrují podle snapshotu nebo známého plánu. Přibyly deterministické opravy duplicitních ID, kontroly verzí a lockfile. |
| [PR #13](https://github.com/petergramantik/Fitko/pull/13) · `fdb73f3` | Pět položek navigace. Úplná offline sada souborů, ikony a postupná aktivace service workeru. Chromium ověřilo první offline reload i přechod mezi dvěma verzemi s uloženým draftem. |
| [PR #14](https://github.com/petergramantik/Fitko/pull/14) · `3d1d77e` | Editor plánů, režim jednoho cviku, potvrzení série, jednotky zátěže, RIR, pauza, přehled, přeskočení a skutečný cvik v historii. Stabilní ID katalogu a explicitní výběr nejednoznačných variant. |
| [PR #15](https://github.com/petergramantik/Fitko/pull/15) · `afad69d` | Sdílená projekce kalendáře, změny série i jednoho výskytu, přesun, zrušení, skutečné minuty a intenzita. Propojení s uloženým silovým tréninkem brání dvojímu záznamu. Dashboard zobrazuje denní stav, vysvětlený návrh a plánovanou i skutečnou zátěž. |
| Progres, výživa a katalog | Grafy podle cviku a jednotky, týdenní aktivity, osobní rekordy, oddělené svaly v kg a procentech, neúplná měření, výživa se zdrojem a CSV exportem. Progrese vyžaduje dosažený cíl, stabilní techniku, RIR alespoň 2 a odpovídající jednotku pro výběr dostupné zátěže. Bench press má zvětšitelnou ilustraci jedné chyby. |
| Osobní rozvrh, vybavení a trenér | Soukromé nastavení lze bezpečně přidat k existujícím datům. Import, vybavení, trénink z kalendáře, čas, předvyplnění sérií, místní týdenní hodnocení a vratná úprava cílové zátěže. Zpřesněno přiřazování starších názvů ke kartám a přidány čtyři nové karty techniky. |

## Revize a odborné podklady

- Původní `App.tsx` soustředil formuláře, data a logiku kalendáře. Stránky jsou nyní ve `features/`, sdílené modely v `domain/`, pravidla v `engine/` a místní zápisy ve `storage/`.
- Stav výskytů se odvozuje v jednom místě. Přesun na jiné datum a změna časového pásma ve výpočtu kalendářních dnů používají civilní data. Starší označení absolvování bez skutečné délky zůstává dostupné.
- Lokální skóre zátěže používá skutečné minuty × RPE a vyžaduje obě hodnoty. Prahy RPE 7/10, únavy 4/5 a spánku pod 6 hodin jsou aplikační rozhodnutí. Střídání A/B je organizační pravidlo a návrh lze změnit ručním výběrem. [Foster a kol.](https://pubmed.ncbi.nlm.nih.gov/11708692/) · [ACSM 2026](https://pubmed.ncbi.nlm.nih.gov/41843416/)
- Technika bench pressu vychází z ukázek Miami Dade College a Oklahoma State University. Postup RDL je porovnán s příručkami NSCA a ACE. Při zhoršené bolesti aplikace radí přerušit problematický cvik. Termíny posilování kolem ponoru posuzuje podle kalendářních dnů a doporučení DAN. [Miami Dade College](https://www.mdc.edu/wolfsonfitness/virtual-trainer/chest-muscle-group-part-2/) · [NSCA](https://dxpprod.nsca.com/education/articles/kinetic-select/romanian-deadlift-rdl/) · [ACE](https://www.acefitness.org/continuing-education/certified/may-2025/8865/the-ace-do-it-better-series-the-romanian-deadlift/) · [NHS](https://www.nhs.uk/symptoms/shoulder-pain/) · [DAN](https://dan.org/health-medicine/health-resources/diseases-conditions/juggling-physical-exercise-and-diving/)

## Ověření

- `npm ci`, `npm test` a `npm run build` prošly. Testy pracují se syntetickými záznamy. Pokrývají čtení starších záloh, snapshoty, výskyty přes změnu času, doporučení při chybějících údajích a zdravotním omezení, oddělené jednotky a progresi.
- Chromium při 320, 360 a 1440 px. Ověřena navigace, automatická kontrola axe WCAG A/AA na hlavních obrazovkách, první offline reload, ilustrace offline, alternativní cvik s RIR 0, zachování draftu při selhání zápisu, obnovení po importu a export výživy.
- Produkční URL se kontroluje po nasazení. Pro návrat verze použij reverzní commit a ověř build i hodnotu v `release.json`. Místní klíč je `fitko-data-v1`. Ruční import vytváří jednu obnovitelnou kopii předchozích dat. Při ověřování rollbacku pracuj se syntetickou kopií.

## Otevřeno

1. **Anatomické ilustrace.** Bench press, kolečko z kleku, rumunský tah s osou a dřep s osou mají tři vizuálně zkontrolované fáze. U dalších cviků jsou k dispozici úplné textové karty a odborné odkazy. Při doplňování ilustrací kontrolovat úchop, vybavení, oporu, dráhu zátěže a návaznost fází.
2. **Původní varianty.** Tlaky s jednoručkami, Hamstring glide, rotátory a část RDL mají v dodaném plánu nejednoznačné označení. Katalog nabízí označené varianty pro ruční výběr. Původní série, cíle a zátěže zůstávají v historickém formátu.
3. **Prohlížeče.** Zbývá skutečná instalace v Safari na iOS, VoiceOver a ověření souběhu v prohlížečích bez Web Locks. Základní ochrana tam porovnává poslední známou hodnotu úložiště.
4. **Zálohy.** Podle rozhodnutí uživatele se používá ruční export JSON a případné ruční nahrání do soukromé složky. Pro budoucí přímou funkci je potřeba webový OAuth klient s povoleným původem GitHub Pages, souhlas uživatele a návrh konfliktů mezi zařízeními. [Google Drive API](https://developers.google.com/workspace/drive/api/quickstart/js)
5. **AI trenér napříč zařízeními.** Volitelný souhrn aktuálně využívá místní model v podporovaném prohlížeči. Přehled a úpravy zátěže fungují podle ověřitelných pravidel při otevřené aplikaci. Zbývá infrastruktura pro automatické vyhodnocení při zavřené aplikaci a pro externí model na dalších zařízeních. Před propojením vyřešit souhlas, zabezpečený server, správu klíčů a rozsah dat. Historii změn plánu a možnost návratu zachovat.
6. **Kalendář.** U osobního nastavení zadat potvrzené datum prvního kola dvoutýdenního cyklu. Fotbal v zimním období se podle dosavadní konvence nevypisuje od prosince do února. Skutečnou délku zápasů a fotbalu zadává uživatel.

## Produkční kontrola

- [PR #16](https://github.com/petergramantik/Fitko/pull/16) nasadil progres, výživu a ilustraci bench pressu v commitu `fdc6b97`. GitHub Pages hlásily úspěšné nasazení. Produkční JavaScript měl stejný kontrolní součet jako místní build.
- Na produkční URL prošel Chromium test navigace, offline zobrazení aplikace i ilustrace, obnovy draftu po chybě zápisu a obnovení předchozích dat po importu. Pro testovací Chromium byl použit izolovaný profil s vypnutým ověřením certifikátu kvůli důvěře v certifikační autoritu prostředí. HTTPS přenos a kontrolní součty byly ověřeny také přes curl se standardním ověřením.
- Kontrola běhu nasazení zaznamenala zastarávající runtime akcí. Workflow přechází na aktuální vydání akcí checkout, setup-node, configure-pages, upload-pages-artifact a deploy-pages.

## Kontroly před dalším nasazením

- Sada Playwright běží v Chromium a WebKit při kontrole PR i před nasazením. Pokrývá zachování rozepsaného tréninku při neúspěšném zápisu, neplatný import, obnovu předchozího stavu a čekání aktualizace PWA na zavření poslední karty.
- Instalace a VoiceOver na skutečném iOS zařízení jsou nadále otevřené.


## Karty techniky

- Všech 18 položek výchozích plánů A a B má přímou kartu nebo výběr konkrétního provedení. Katalog obsahuje 21 konkrétních postupů se zdroji. Údaje o již zaznamenaných variantách používají původní identifikátory.
- Každá karta obsahuje nastavení, tři fáze, dýchání, kontrolní znak, chyby s opravami a bezpečnost. Vyhledávání přijímá české názvy bez diakritiky i běžné zkratky včetně RDL a OSA Row.
- **Bench press** má tři fáze v boční projekci se zkontrolovanou oporou, úchopem a dráhou osy. Samostatná ilustrace zdvižených hýždí ukazuje chybu. [Miami Dade College](https://www.mdc.edu/wolfsonfitness/virtual-trainer/chest-muscle-group-part-2/) · [Noteboom a kol.](https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2024.1393235/full)
- **Rumunský tah s osou** má tři boční fáze se zkontrolovaným pohybem v kyčlích a vedením osy u nohou. [NSCA](https://dxpprod.nsca.com/education/articles/kinetic-select/romanian-deadlift-rdl/)
- **Dřep s osou** má tři boční fáze se zkontrolovaným uložením osy na horních zádech a oporou chodidel. [NSCA](https://www.nsca.com/education/articles/nsca-coach/stability-and-the-squat-front-loaded-versus-back-loaded-squattingpart-4/)
- **Kolečko z kleku** má tři boční fáze se zkontrolovanou oporou kolen, pohybem kolečka a polohou trupu. [Catalyst Athletics](https://www.catalystathletics.com/exercise/135/Ab-Rollout/)
- Varianty Hamstring glide zahrnují zakopávání s klouzáním pat a Asklingův Glider. Rotace ramene mají vlastní karty pro zevní a vnitřní rotaci s gumou a zevní rotaci vleže. Výběr varianty respektuje původní obecný název plánu. [UCSF](https://sportsrehab.ucsf.edu/hamstring) · [Askling a kol.](https://tampereenurheiluakatemia.fi/wp-content/uploads/2020/05/Askling-et-al..pdf#page=3) · [AAOS](https://www.orthoinfo.org/bodypart/shoulder/rotator-cuff-and-shoulder-conditioning-program/)
