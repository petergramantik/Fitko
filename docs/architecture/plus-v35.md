# V3.5 – jedno rozšíření Plus se třemi podmoduly

## Schválené zadání

Cvik OpenSet funguje samostatně. Může mít jedno rozšíření Plus. Jeho obsah tvoří libovolná kombinace tří nezávislých podmodulů. Pokud není dostupný žádný, cvik je bez Plus.

| Podmodul | Ikona | Obsah |
| --- | --- | --- |
| Language · jazykové mutace | Glóbus | Lokalizované názvy, základní popisy a aliasy cviku. Patří sem i 937 překladů z V3.4 uložených přímo v jazykových mapách OpenSet. |
| Technique · technika | Otevřená kniha | Rozšířené textové pokyny pro přípravu, provedení, fáze, dýchání, kontrolu pohybu, časté chyby a jejich nápravu, bezpečnost a další informace o cviku. |
| Media · multimédia | Obrázek | Ilustrace jednotlivých fází, fotografie, videa a porovnání správného a chybného provedení. |

Dýchání, chyby, svaly i bezpečnost jsou textové části techniky. Samotná poznámka o chybějících ilustracích nezakládá dostupnost multimédií. Překlad názvu cviku s chybějícím základním popisem zpřístupňuje Language. Nevytváří tím nový návod.

## Chování v aplikaci

- Pod názvem cviku se v tomto pořadí zobrazí jen ikony dostupných podmodulů. Jsou malé, mají přístupný popisek a slouží pouze jako informace. Cvik bez Plus nezabírá místo prázdným řádkem ikon.
- Otevření detailu stačí k zobrazení celého dostupného obsahu. Uživatel nemusí vybírat podmoduly, přepínat záložky ani otevírat druhou úroveň návodu. V AUTO se celý detail zobrazí v dialogu techniky a časovač zůstane pozastavený.
- Za základním popisem následují dostupné pokyny a odpovídající ilustrace. Samostatná média se zobrazí i bez textového návodu. Obrázek chyby musí zůstat odlišený od správného provedení.
- Jazyk vychází z volby zařízení nebo nastavení uživatele podle [V3.4](localization-v34.md). Každý podmodul použije vlastní dostupnou jazykovou variantu. Český základ lze například zobrazit s anglickou technikou. Chybějící překlad nesmí skrýt obrázky ani bezpečnostní pokyny.
- Stejná pravidla platí pro knihovnu, rozpis tréninku, Dnes, ruční trénink i AUTO.

## Správa dat

Při doplnění techniky zůstanou dostupné původní překlady i obrázky. Obdobně lze aktualizovat pouze média nebo jazykové mutace. Fyzické balíčky mohou nést jednotlivé části nebo celé rozšíření. Údaje o autorech, licenci, podkladech a odborné revizi se vztahují ke zdroji daného obsahu.

Definice OpenSet, předpis tréninku, identita pohybu a již zaznamenané výkony zůstávají stejné. Balíčky se ověřují podle cílové knihovny, ID a otisku cviku. Převzetí ze základního katalogu do soukromé knihovny vyžaduje shodu ID i identity pohybu. Jazykové mutace z V3.4 zůstávají přímo v OpenSet, takže jejich využití nevyžaduje další soubor pro každý překlad.

### Formát balíčků a aktualizace

- [Specifikace Fitko Plus](../../public/spec/README.md#plus-module-coverage-and-updates) a [schéma](../../public/spec/fitplus.schema.json) podporují dosavadní verzi 1.0.0 i verzi 1.1.0. Novější verze umožňuje přidat překlad v `locales.<jazyk>.translation` a přiřadit obrázek k fázi i bez textových pokynů.
- Vygenerovaný `catalog-index.json` uvádí překlady z OpenSet v `languages` a obsah jednotlivých archivů v `plus[id].modules`. Seznam cviků proto dokáže zobrazit ikony bez stahování obrázků.
- U jednotlivých částí má přednost výběr pro konkrétní knihovnu, následně kompatibilní výběr z výchozí knihovny a nakonec přibalený obsah. Záloha uchovává výběr podle knihovny, cviku a podmodulu. Starší výběr pro celý cvik nadále platí pro části, které uživatel samostatně nenahradil.
- U různých zdrojů nebo jazyků se pokyn a ilustrace spojují podle názvu fáze. Při neshodě se ilustrace zobrazí samostatně s původním popiskem. Každý zdroj má vlastní údaj o revizi.

## Výchozí pokrytí v katalogu V3.5

| Dostupné části | Počet cviků |
| --- | ---: |
| Pouze Language | 915 |
| Pouze Technique | 7 |
| Language a Technique | 1 |
| Technique a Media | 38 |
| Všechny tři | 21 |
| **Celkem** | **982** |

Sestavení obsahuje 937 cviků s jazykovými mutacemi, 67 s rozšířenou technikou a 59 s multimédii. Tabulka se týká výchozího katalogu. U importovaných cviků jsou platné i ostatní kombinace, včetně samostatných médií nebo úplné absence Plus. Přidávání nových návodů a ilustrací patří do V3.6.

## Ověření

Testy v `tests/openset-backup-media.test.js` ověřují všech osm kombinací, shodu se schématem a obnovení starších i nových voleb. V `e2e/data-safety.spec.ts` se ověřují ikony na úzkém displeji, automatické zobrazení obsahu, samostatné aktualizace a obnova ze zálohy bez připojení. Před spuštěním prohlížečových testů příkazem `npm run test:e2e` vytvoř aktuální sestavení pomocí `npm run build`.
