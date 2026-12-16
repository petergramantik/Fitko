# Fitko – evidence vývoje

Produkční commit zveřejňuje [release.json](https://petergramantik.github.io/Fitko/release.json). GitHub Pages nasazuje větev `main`.

## Priority UX

Nejdřív doladíme ovládání stávajících funkcí na telefonu. **Dnes** je hotová karta a schválený vzor pro typografii, barvy, ikony, rozestupy a práci s detaily. Pro každou další kartu nejprve předložíme návrh, po schválení jej realizujeme a ověříme.

1. **Trénink** – hotovo na pracovní větvi. [Katalog, editor, ruční cvičení a AUTO](docs/architecture/training-ux.md) a [srovnání obrazovek](docs/architecture/training-ux-result.pdf).
2. **Kalendář** – následuje návrh. Orientace v týdnu, detail dne, úpravy plánů a odlišení plánovaných a skutečných aktivit.
3. **Progres** – čitelnost trendů, výběr období a srozumitelnost osobních rekordů a měření.
4. **Více** – uspořádání nabídky a snadný návrat k hlavním částem aplikace.
5. **Knihovna cviků** – vyhledávání, seznam, detail cviku a správa Plus.
6. **Zdraví, výživa, vybavení a trenér** – přehlednost formulářů, výsledků a návazností.
7. **Nastavení a zálohy** – srozumitelnost voleb, jazyk obsahu a bezpečné obnovení dat.
8. **Celková kontrola** – sjednocení ovládání a návratů mezi kartami, úzké displeje, přístupnost, instalace na iOS a VoiceOver.

## Připraveno k revizi

- **V3.4 – lokalizace obsahu je připravena k revizi.** [Dokumentace a přehled kontrol](docs/architecture/localization-v34.md) popisují 982 českých názvů, 977 dostupných popisů a pět výjimek. Knihovna, tréninky včetně AUTO, historie, progres a Plus používají volbu ve Více → Nastavení a zálohy → Jazyk obsahu. Rozhraní zůstává české.
- **Před vydáním** posoudit sporná místa v [záznamech revizí](docs/localization/reviews/), ověřit aktualizaci na skutečném zařízení a postupovat podle [kontrol před nasazením](docs/architecture/openset-release-checklist.md). V3.4 zatím nebyla nasazena.
- **V3.5 – [jedno rozšíření Plus](docs/architecture/plus-v35.md)** obsahuje tři nezávislé podmoduly Language, Technique a Media. Pod názvem cviku se zobrazují ikony dostupných částí. Otevření detailu automaticky zobrazí celý obsah. Základní OpenSet cviky fungují i bez Plus. Změna je připravena k revizi. Prošlo 26 souborů jednotkových testů a 64 testů v Chromiu a WebKitu. Nasazení zatím neproběhlo.

## Dokončeno

| Změna | Výsledek a ověření |
| --- | --- |
| [PR #12](https://github.com/petergramantik/Fitko/pull/12) · `ca98e13` | Výchozí produkční soubory odpovídaly sestavení `a333e99`. Revize PR odstranila oddělené zápisy draftu a historie, vznikla obnova předimportní kopie. Starší logy se migrují podle snapshotu nebo známého plánu. Přibyly deterministické opravy duplicitních ID, kontroly verzí a lockfile. |
| [PR #13](https://github.com/petergramantik/Fitko/pull/13) · `fdb73f3` | Pět položek navigace. Úplná offline sada souborů, ikony a postupná aktivace service workeru. Chromium ověřilo první offline reload i přechod mezi dvěma verzemi s uloženým draftem. |
| [PR #14](https://github.com/petergramantik/Fitko/pull/14) · `3d1d77e` | Editor plánů, režim jednoho cviku, potvrzení série, jednotky zátěže, RIR, pauza, přehled, přeskočení a skutečný cvik v historii. Stabilní ID katalogu a explicitní výběr nejednoznačných variant. |
| [PR #15](https://github.com/petergramantik/Fitko/pull/15) · `afad69d` | Sdílená projekce kalendáře, změny série i jednoho výskytu, přesun, zrušení, skutečné minuty a intenzita. Propojení s uloženým silovým tréninkem brání dvojímu záznamu. Dashboard zobrazuje denní stav, vysvětlený návrh a plánovanou i skutečnou zátěž. |
| Progres, výživa a katalog | Grafy podle cviku a jednotky, týdenní aktivity, osobní rekordy, oddělené svaly v kg a procentech, neúplná měření, výživa se zdrojem a CSV exportem. Progrese vyžaduje dosažený cíl, stabilní techniku, RIR alespoň 2 a odpovídající jednotku pro výběr dostupné zátěže. Bench press má zvětšitelnou ilustraci jedné chyby. |
| Osobní rozvrh, vybavení a trenér | Soukromé nastavení lze bezpečně přidat k existujícím datům. Import, vybavení, trénink z kalendáře, čas, předvyplnění sérií, místní týdenní hodnocení a vratná úprava cílové zátěže. Zpřesněno přiřazování starších názvů ke kartám a přidány čtyři nové karty techniky. |
| Archiv modelových plánů a ilustrace techniky | Modelovou sestavu lze odebrat z nabídky a později obnovit. Historie, rozepsané tréninky a vazby v kalendáři jsou zachované. Všech 25 konkrétních karet má ilustrace tří fází s alternativními popisy. |
| Týdenní návrhy, zdravotní stav a technika | Návrhy A/B s výměnou a předvolbami, úprava kalendáře při nemoci, vratná místní revize osobních plánů a 30 nových karet. |
| Nárazové tréninky | Mobilita celého těla a pětikolový HIIT s kettlebellem. Oba plány mají časovač a obnovitelný rozepsaný trénink. HIIT má nastavitelné pracovní úseky a pauzy. Uložené aktivity se promítají do historie, kalendáře a týdenního souhrnu. |
| Editor nárazových plánů a ilustrace | Vytváření, přejmenování, kopírování, změna pořadí a nastavení úseků, archiv a obnova. Časovač a historie zachovávají kopii plánu při spuštění. Karty 12 cviků pro mobilitu a HIIT jsou dostupné v plánu, v časovači a offline v knihovně. |
| Analýza tělesného složení | Místní import českého reportu z obrázku a podporovaných CSV/JSON. Kontrola údajů a duplicit, poslední hodnoty a trendy v Progresu. Strukturovaný přehled funguje se staršími měřeními. |
| Rozbalení a výměna cviku v plánu | Kliknutí na název otevře techniku a zavře předchozí cvik na stránce. Otevřený cvik má kontrastní pozadí a vlastní okraj. Samostatná ikona se dvěma protisměrnými šipkami nabídne náhrady pod názvem. Výběr se uloží do plánu a zachová historii i rozepsaný trénink. |
| Plovoucí řádek rozbaleného cviku | V knihovně a v pravidelných i nárazových plánech drží název u horního okraje po dobu posouvání popisu. Klepnutím na název lze popis sbalit. Na konci popisu řádek odscrolluje s cvikem. |
| Návrat k původnímu cviku | V nárazových plánech se původní cvik nabízí mezi alternativami i po dalších výměnách. Obnova vrací název a pokyny původního cviku při zachování délky a kola. Starší modelové výměny lze obnovit podle odpovídajícího úseku. |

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

1. **Původní varianty.** Fotky sestav potvrdily tlaky s jednoručkami nad hlavu, klouzání pat vleže a rumunský tah s jednoručkami v sestavě B. Návody pro odpovídající historické položky ukazují potvrzenou variantu. U rumunského tahu v sestavě A a původních rotátorů není konkrétní provedení doložené. Katalog nabízí výběr variant, historické identifikátory zůstávají zachované.
2. **Kalendář.** U osobního nastavení zadat potvrzené datum prvního kola dvoutýdenního cyklu. Fotbal v zimním období se podle dosavadní konvence nevypisuje od prosince do února. Skutečnou délku zápasů a fotbalu zadává uživatel.

## Analýza tělesného složení

- Import PNG, JPG a WebP zobrazeného typu reportu používá místní Tesseract s českým slovníkem. CSV a JSON čte přímo. Náhled umožňuje doplnit nejasné nebo nezachycené položky. Eviduje se datum, čas, hodnoty, jednotky a formát. Záznamy patří do běžné místní zálohy.
- Progres zobrazuje aktuální hodnoty, změnu a počet měření za čtyři nebo dvanáct týdnů či za celou historii. Podíl v procentech a hmotnost v kilogramech se drží jako samostatné metriky. Rozdíl procent se uvádí v procentních bodech. Funkce pro souhrn trendů je připravená pro budoucího AI trenéra.
- Automatické testy ověřují import syntetického českého reportu offline, vynechání duplicit, odmítnutí nepřiměřených jednotek a zachování starších záznamů. Původní datový export konkrétního přístroje dosud nebyl k dispozici k ověření.

## Nárazové tréninky

- Výchozí práce HIIT trvá 20 sekund a pauza 30 sekund. Délky jsou výchozí nastavení aplikace. Příprava trvá 5 minut, závěrečné zklidnění 3 minuty. [American Physiological Society](https://journals.physiology.org/doi/10.1152/advan.00315.2025)
- Při nemoci jsou oba návrhy pozastavené. Při omezení se mobilita sestaví z vhodných cviků. U HIIT se kontroluje aktuální omezení, blízký ponor a upozornění na plánovanou nebo nedávnou intenzivní zátěž. [NHS](https://leedscommunityhealthcare.nhs.uk/our-services-a-z/physiotherapy-ican/physiotherapy-exercises-ican-physio/) · [DAN](https://dan.org/health-medicine/health-resources/diseases-conditions/juggling-physical-exercise-and-diving/)
- Automatické kontroly prověřují pořadí pěti kol, filtrování mobility, úpravy a archivaci plánů, zachování rozepsané verze a uložené historie, obnovení časovače offline a lokální načítání ilustrovaných fází.

## Týdenní výběr cviků

- Trenér nejprve upraví termíny a objem podle utkání, fotbalu, ponorů a dostupných údajů o regeneraci. V plné sestavě může automaticky obměnit až dva doplňky podle náčiní, pohybové role a použití v posledních čtyřech týdnech. Hlavní cviky drží jako srovnávací základ a umožní jejich ruční výměnu. Změna může platit pro jeden týden nebo se uložit jako předvolba. [DAN](https://dan.org/health-medicine/health-resources/diseases-conditions/juggling-physical-exercise-and-diving/) · [Kassiano a kol.](https://pubmed.ncbi.nlm.nih.gov/35438660/)
- Kontrola dnešní bolesti a aktivních omezení vybírá kompatibilní pohybové varianty. Záznam nemoci pozastaví doporučení a zahájení silového tréninku. Lze přesunout nebo zrušit konkrétní výskyt, který nemá vazbu na rozepsaný nebo hotový trénink. [AAOS](https://www.orthoinfo.org/bodypart/shoulder/rotator-cuff-and-shoulder-conditioning-program/) · [IOC](https://bjsm.bmj.com/content/56/19/1066)
- Výsun na glute ham rolleru se nabídne po potvrzení, že konkrétní model dovoluje oporu rukou. Při nepotvrzeném náčiní může Trenér nabídnout například Dead bug. Zátěž u landmine se eviduje v kg přidaných kotoučů. [Catalyst Athletics](https://catalystathletics.com/exercise/135/Ab-Rollout/) · [Power Lift](https://www.powerliftusa.com/store/equipment/glute-ham-ab-roller)

## Odloženo do dokončení UX

- **V3.6 – rozšíření obsahu Plus.** Nové návody pro pět cviků bez zdrojového popisu vyžadují odbornou přípravu. Další obsah a nové funkce přijdou na řadu po dokončení UX.
- **AI trenér napříč zařízeními.** Zbývá vyhodnocení při zavřené aplikaci a externí model. Před propojením vyřešit souhlas, zabezpečený server, správu klíčů a rozsah dat. Pro tělesné složení předávat jen zvolené aktuální hodnoty a vypočtené trendy. Zachovat historii změn a možnost návratu.
- **Přímá záloha.** Podle rozhodnutí uživatele zůstává ruční export JSON. Případné připojení Google Drive potřebuje OAuth klienta a návrh konfliktů mezi zařízeními. [Google Drive API](https://developers.google.com/workspace/drive/api/quickstart/js)

## Produkční kontrola

- [PR #16](https://github.com/petergramantik/Fitko/pull/16) nasadil progres, výživu a ilustraci bench pressu v commitu `fdc6b97`. GitHub Pages hlásily úspěšné nasazení. Produkční JavaScript měl stejný kontrolní součet jako místní build.
- Na produkční URL prošel Chromium test navigace, offline zobrazení aplikace i ilustrace, obnovy draftu po chybě zápisu a obnovení předchozích dat po importu. Pro testovací Chromium byl použit izolovaný profil s vypnutým ověřením certifikátu kvůli důvěře v certifikační autoritu prostředí. HTTPS přenos a kontrolní součty byly ověřeny také přes curl se standardním ověřením.
- Kontrola běhu nasazení zaznamenala zastarávající runtime akcí. Workflow přechází na aktuální vydání akcí checkout, setup-node, configure-pages, upload-pages-artifact a deploy-pages.

## Kontroly před dalším nasazením

- Ověřit souběžné ukládání v prohlížečích bez Web Locks.
- Fitko při čekající aktualizaci zobrazí upozornění k zavření všech otevřených karet i samostatných oken. Aktualizace se aktivuje po zavření poslední instance a zachová místní data.
- Sada Playwright běží v Chromium a WebKit při kontrole PR i před nasazením. Pokrývá zachování rozepsaného tréninku při neúspěšném zápisu, neplatný import, obnovu předchozího stavu a čekání aktualizace PWA na zavření poslední karty.
- Instalace a VoiceOver na skutečném iOS zařízení jsou nadále otevřené.


## Karty techniky

- Všech 18 položek výchozích plánů A a B má přímou kartu nebo výběr konkrétního provedení. Katalog obsahuje 67 konkrétních postupů. Média jsou dostupná u 59 z nich. Údaje o již zaznamenaných variantách používají původní identifikátory.
- Každá karta obsahuje nastavení, tři fáze, dýchání, kontrolní znak, chyby s opravami a bezpečnost. Vyhledávání přijímá české názvy bez diakritiky i běžné zkratky včetně RDL a OSA Row.
- **Bench press** má tři fáze v boční projekci se zkontrolovanou oporou, úchopem a dráhou osy. Samostatná ilustrace zdvižených hýždí ukazuje chybu. [Miami Dade College](https://www.mdc.edu/wolfsonfitness/virtual-trainer/chest-muscle-group-part-2/) · [Noteboom a kol.](https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2024.1393235/full)
- **Rumunský tah s osou** má tři boční fáze se zkontrolovaným pohybem v kyčlích a vedením osy u nohou. [NSCA](https://dxpprod.nsca.com/education/articles/kinetic-select/romanian-deadlift-rdl/)
- **Dřep s osou** má tři boční fáze se zkontrolovaným uložením osy na horních zádech a oporou chodidel. [NSCA](https://www.nsca.com/education/articles/nsca-coach/stability-and-the-squat-front-loaded-versus-back-loaded-squattingpart-4/)
- **Kolečko z kleku** má tři boční fáze se zkontrolovanou oporou kolen, pohybem kolečka a polohou trupu. [Catalyst Athletics](https://www.catalystathletics.com/exercise/135/Ab-Rollout/)
- Varianty Hamstring glide zahrnují zakopávání s klouzáním pat a Asklingův Glider. Rotace ramene mají vlastní karty pro zevní a vnitřní rotaci s gumou a zevní rotaci vleže. Výběr varianty respektuje původní obecný název plánu. [UCSF](https://sportsrehab.ucsf.edu/hamstring) · [Askling a kol.](https://tampereenurheiluakatemia.fi/wp-content/uploads/2020/05/Askling-et-al..pdf#page=3) · [AAOS](https://www.orthoinfo.org/bodypart/shoulder/rotator-cuff-and-shoulder-conditioning-program/)
