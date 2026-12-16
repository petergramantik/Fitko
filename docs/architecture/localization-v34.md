# V3.4 – lokalizace knihovny cviků

## Závazný překladatelský standard

Původní OpenSet 1.2 a Free Exercise DB jsou autoritativní zdroje. Překládat jméno, popis a existující aliasy každé položky podle jejího skutečného zdrojového obsahu. Nevymýšlet další fáze, bezpečnostní sliby nebo návody, které v originálu nejsou. Odbornou terminologii vyjádřit srozumitelným českým označením, při prvním použití uvést užitečný odborný ekvivalent v závorce (např. „ohýbání paže v lokti (flexe)“, „svaly zadní strany stehen (hamstringy)“). Nepřekládat stabilní identifikátory a taxonomické kódy; jejich zobrazované názvy lokalizovat samostatným slovníkem. Zachovat význam, jednotky, pořadí instrukcí, dýchání a omezení. Neoznačovat překlad za odborně recenzovaný bez doložené recenze. Problematická místa originálu evidovat odděleně, neopravovat je potichu.

## Zdrojová data a kontrola

- `public/spec/catalog-base.json`: 937 převzatých cviků (50 OpenSet, 887 Free Exercise DB), všechny mají anglický název, 932 má neprázdný anglický popis; u pěti je originální popis prázdný. Sestavený katalog obsahuje dalších 45 vlastních českých definic.
- Překladové soubory v `build/localization/cs/` jsou zdrojové vstupy pro generování nativní OpenSet jazykové mapy, nikoli nová databáze nebo nový výměnný formát. Každý překlad je vázán na původní ID a přesný zdrojový text; změna zdroje vyžaduje kontrolu překladu.
- OpenSet 1.2 podporuje lokalizované name, description a aliases. Při generování zachovat původní anglický text beze změny. Původní české názvy a popisy vlastních cviků zachovat.
- Finální release až po pokrytí všech 937 převzatých položek a kontrole výsledných 982 cviků; chybějící překlad se nesmí vydávat za hotový.

## Sestavení a zpětná kompatibilita

Generátor `build/opensetCatalog.ts` před sestavením ověřuje všechny překlady stejnou kontrolou jako `node scripts/check-localization.mjs --complete`. Výstup `spec/catalog.json` je knihovna `fitko-catalog` verze `0.3.0` podle schématu OpenSet 1.2. Převzaté názvy a popisy mají jazykové mapy `en` a `cs`. Aliasy vznikají jen tam, kde existují v předloze. Původní názvy karet Plus jsou dohledatelné přes `legacyNames` v indexu.

Verze uložené v IndexedDB jsou neměnné. Při importu samostatného tréninku nebo kolekce odkazující na verzi `0.2.0` se přednostně použije již uložená knihovna. Na novém zařízení je k dispozici přesná kopie předchozího sestavení v `spec/catalog-0.2.0.json`. Obě verze jsou součástí offline mezipaměti. Test hlídá SHA-256 předchozího dokumentu, aby budoucí úprava karet nepozorovaně nezměnila starou verzi.

Pro starší záznamy a kopie v soukromých knihovnách se překlad doplňuje při zobrazení jen při shodě ID a `exerciseIdentity`. Vlastní přejmenování a upravené pokyny mají přednost. Zobrazení nemění uložené dokumenty, zálohy, předpisy ani export OpenSet. Textový rozpis ke sdílení používá zvolený jazyk. Otisk Plus vychází z primárního popisu v pořadí angličtina, čeština. Všech 982 otisků se shoduje s verzí `0.2.0`.

## Jazyk obsahu

Ve Více → Nastavení a zálohy → Jazyk obsahu lze vybrat automatickou volbu, češtinu nebo angličtinu. Volba se ukládá do `localStorage` pod klíčem `fitko-content-language` a platí i v dalších otevřených kartách. Automatika vybírá první podporovaný jazyk ze seznamu zařízení podle hlavní části značky BCP 47. Bez shody použije angličtinu. U jednotlivých textů a karet Plus má přednost požadovaný jazyk včetně regionálních variant, poté angličtina, čeština a první zbývající dostupný jazyk podle seřazených značek.

Jazyk se týká obsahu cviků. Rozhraní zůstává české. Vlastní české definice a vestavěné karty Plus mají zatím pouze český obsah. Knihovna, editor a filtr tréninků prohledávají názvy a aliasy napříč jazyky bez rozlišení velikosti písmen a diakritiky. Zobrazované názvy svalů a vybavení vycházejí ze slovníku v `src/domain/contentLabels.ts`.

## Ověření

- `tests/content-language.test.js` kontroluje předchozí dokument, identitu pohybu, jazykové varianty, vyhledávání, soukromé úpravy, čitelný rozpis při sdílení, kompatibilitu všech 67 balíčků Plus a společnou řadu výkonů napříč verzemi.
- `e2e/data-safety.spec.ts` pokrývá Chromium a WebKit, mobilní rozložení, vyhledávání offline, přepínání jazyka včetně otevřeného návodu Plus v druhé kartě, AUTO a import tréninku z verze `0.2.0` až po historii a zálohu.

## Stav

Kontrola převzatých definic potvrzuje 937/937 českých názvů (OpenSet 50/50, Free Exercise DB 887/887) a 932/932 dostupných popisů. Oproti výchozím 325 položkám přibylo 612 názvů a 607 popisů. Všech 12 skupin má po 51 položkách. Kontrola `--complete` prošla a výstup `--json` neobsahuje chyby ani chybějící ID.

Sestavení ověřilo 45 vlastních definic, celkem 982 českých názvů, 977 dostupných českých popisů a 67 balíčků Plus. Změny jsou určeny k revizi před vydáním. Překlady neprošly doloženou lidskou odbornou recenzí a nepředstavují zdravotní doporučení.

### Záznamy o kontrole dokončených skupin

Při porovnání s originálem jsme kontrolovali pořadí pokynů, dýchání, rozsah pohybu, číselné údaje, převody jednotek a terminologii. U dvou dvojic se shodným zdrojovým popisem jsme sjednotili české návody. Před odborným schválením je třeba posoudit zejména neúplné fáze pohybu, rozpory mezi názvem a návodem a rizikové pokyny při práci se zátěží. Podrobnosti jsou u jednotlivých ID.

[G01](../localization/reviews/G01.md), [G02](../localization/reviews/G02.md), [G03](../localization/reviews/G03.md), [G04](../localization/reviews/G04.md), [G05](../localization/reviews/G05.md), [G06](../localization/reviews/G06.md), [G07](../localization/reviews/G07.md), [G08](../localization/reviews/G08.md), [G09](../localization/reviews/G09.md), [G10](../localization/reviews/G10.md), [G11](../localization/reviews/G11.md), [G12](../localization/reviews/G12.md)

## Předání do Codex Cloud

- Závazné zadání: [CODEX-HANDOFF.md](../localization/CODEX-HANDOFF.md).
- Přesný výchozí seznam a 12 skupin: [work-plan.json](../localization/work-plan.json).
- Kontrola: `node scripts/check-localization.mjs` (rozpracovaný stav), `node scripts/check-localization.mjs --complete` (povinná úplnost převzatých položek).
- Strukturální kontrola nehodnotí význam ani bezpečnost. Shodný název `sprint` („Sprint“) je běžné české sportovní označení.
- Pět zdrojových výjimek: `fedb_iron_cross`, `fedb_one_arm_kettlebell_swings`, `fedb_push_press`, `fedb_side_bridge`, `fedb_side_jackknife`. Názvy jsou přeložené. Popisy zůstávají v obou jazycích prázdné a aplikace upozorní na nedostupnost základního návodu. Odborné doplnění je samostatná etapa.

## Zjištěné nejasnosti ve zdroji

- `fedb_band_hip_adductions`: zdrojový název označuje přitahování nohy ke středu těla (addukci), popis však zvedání do strany (abdukci). Rozpor je přiznán v překladu názvu; před odborným schválením vyžaduje kontrolu. 
- `fedb_aqua_jogging`: odhad energetického výdeje je převzaté tvrzení zdroje, nikoli individuálně ověřený výpočet. 
- `fedb_axle_deadlift`, `fedb_band_good_morning`, `fedb_band_good_morning_pull_through`: specifické pokyny k postavení zad či umístění gumy u krku vyžadují odbornou revizi před označením za ověřený návod. Překlad nemění původní instrukce. 

- `fedb_barbell_shoulder_press`: zdrojová výchozí poloha si odporuje (nad hlavou versus u ramen); nejasnost označena v překladu.
- `fedb_barbell_lunge`, `fedb_barbell_squat`: omezení přesahu kolene před špičky je tvrzení původního návodu, nikoli obecné biomechanické pravidlo; vyžaduje odbornou revizi.
- `fedb_barbell_guillotine_bench_press`: zátěž těsně nad krkem je riziková varianta, vyžaduje odborné posouzení před označením za ověřený návod.
- `fedb_barbell_full_squat`: výška stojanu nad rameny je převzatý pokyn, který vyžaduje kontrolu.

- `fedb_barbell_squat_to_a_bench`: převzaté tvrzení o přesahu kolen přes špičky není obecné biomechanické pravidlo.
- `fedb_bent_over_two_arm_long_bar_row`: zdrojová instrukce o opření druhé ruky o koleno odporuje obouručnímu úchopu; rozpor je výslovně označen.
- `fedb_behind_head_chest_stretch`: zřejmý překlep „behind your hand“ je podle zbytku instrukce přeložen jako „za hlavou“.
- `fedb_bodyweight_flyes`, `fedb_bent_press`, `fedb_board_press`: nestabilní vybavení nebo náročná technika a potřeba kontroly bezpečného provedení; překlad není odborné schválení.

- `fedb_cable_hip_adduction`: popis pohybu odpovídá addukci, nikoli abdukci uvedené v originálu; rozpor je označen.
- `fedb_cable_incline_pushdown`, `fedb_cable_internal_rotation`: nejednoznačné či protichůdné pokyny k poloze paží jsou označeny.
- `fedb_burpees`: energetický výdej je orientační tvrzení původního zdroje, nikoli individuální výpočet.
- `fedb_bradford_rocky_presses`, `fedb_cable_crunch`: pokyny k tlaku za hlavou a hyperextenzi beder vyžadují odbornou revizi. 

- `fedb_cable_seated_lateral_raise`: „stationary arms“ je v rozporu se zvedáním nadloktí; závěrečná instrukce upřesňuje fixní úhel loktů, podle ní je formulován překlad.
- `fedb_calf_raise_on_a_dumbbell`: záměrně pohyblivá opora vyžaduje bezpečnostní revizi.
- `fedb_cable_seated_crunch`: pokyn k hyperextenzi beder vyžaduje odbornou revizi.

- `fedb_chair_squat`: název odvozen z techniky v popisu (odjištění vedené osy, předsunutá chodidla), nikoli doslovně jako dřep na židli.
- `fedb_chest_stretch_on_stability_ball`: zdroj střídá množné a jednotné číslo lokte, závěrečná instrukce potvrzuje provedení po jedné paži.
- `fedb_clean_deadlift`, `fedb_clean_from_blocks`, `fedb_clean`, `fedb_clean_and_jerk`, `fedb_clean_and_press`, `fedb_circus_bell`: pokročilé vzpěračské a strongman cviky; vyžadují odborné ověření techniky, zejména nejednoznačných formulací zdroje.
- `fedb_chin_to_chest_stretch`, `fedb_chest_push_with_run_release`: převzaté instrukce k ručnímu přitahování hlavy a zachycení vlastního hodu vyžadují posouzení bezpečnosti.

- `fedb_decline_dumbbell_bench_press`: originál předepisuje výdech v obou směrech pohybu; rozpor je označen bez tiché opravy.
- `fedb_cuban_press`: údaj o rotaci nadloktí o 180° je formulován podle popsané počáteční a koncové polohy předloktí, vyžaduje kontrolu odborníkem.
- `fedb_close_grip_push_up_off_of_a_dumbbell`, `fedb_decline_close_grip_bench_to_skull_crusher`, `fedb_decline_ez_bar_triceps_extension`: nestabilní opora nebo přiblížení zátěže k hlavě vyžaduje posouzení bezpečnosti.

- `fedb_dumbbell_lying_pronation`: zdrojový název pronace je v rozporu s popsanou vnější rotací v ramenním kloubu; rozdíl je výslovně označen.
- `fedb_dumbbell_lying_rear_lateral_raise`: zdroj popisuje současné rozpažování oběma pažemi, ale závěrem požaduje vystřídání paží; rozpor je označen.
- `fedb_dumbbell_lunges`: převzaté tvrzení o přesahu kolen přes špičky není obecné biomechanické pravidlo.
- `fedb_depth_jump_leap`, `fedb_drop_push`, `fedb_double_kettlebell_jerk`, `fedb_double_kettlebell_snatch`, `fedb_double_kettlebell_windmill`: výbušné a pokročilé cviky vyžadují odborné ověření techniky a bezpečnosti.

- `fedb_dumbbell_lying_supination`: zdrojový název supinace neodpovídá popsané vnější rotaci ramene; rozpor je označen.
- `fedb_dumbbell_seated_one_leg_calf_raise`: zdroj uvádí zvedání špiček namísto výponu; nejasnost je označena.
- `fedb_dumbbell_scaption`: popis 30° od středu je nejednoznačný vzhledem k obvyklé rovině lopatky; vyžaduje kontrolu.
- `fedb_dumbbell_rear_lunge`, `fedb_dumbbell_squat`, `fedb_dumbbell_squat_to_a_bench`: převzaté tvrzení o přesahu kolen přes špičky není obecné biomechanické pravidlo.
- `fedb_dumbbell_squat_to_a_bench`: zřejmý překlep 'raise the bar' opraven podle popsaného vybavení na jednoručky.
- `fedb_external_rotation_with_cable`: zřejmý překlep 'band' v popisu postoje přeložen podle kladkového vybavení; zdroj končí bez návratové fáze, nebyla domyšlena.
- `fedb_fan_bike`: energetický výdej je orientační tvrzení původního zdroje, nikoli individuální výpočet.
