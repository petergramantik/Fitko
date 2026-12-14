# FITKO Image QA 1.0.0
Stavy: pending (bez kontroly), visual-review (kontrola obrazu), needs-fix (vadný/nejasný), technique-reviewed (srovnáno s citovanými podklady), approved (všechny relevantní kontroly dokončeny). U rizikových, rehabilitačních nebo jinak odborně citlivých cviků označ doporučení odborné konzultace. Nepřítomnost lidského schválení sama o sobě nebrání zveřejnění jinak technicky zkontrolované ilustrace, jejímu zobrazení ani spuštění tréninku. Stav approved nesmí předstírat skutečně neprovedené odborné ověření. Existující reviewed v katalogu není automaticky ekvivalent approved. Změna bajtů nebo technického zadání ruší předchozí schválení.

## Kontrolní protokol
1. Odborný zdroj odpovídá přesné variantě.
2. Anatomie, počet končetin a prstů, přirozené klouby, laterálnost; skryté končetiny jednoznačné z doplňkového pohledu.
3. Vybavení, počet kusů, uchopení, kotvení, směr odporu, fyzikálně možné opory a kontakty.
4. Výchozí poloha, dráha, konec, návrat, relevantní rozsah, stejné proporce a měřítko; shoda s textem a pořadím fází. Statický snímek neprokazuje rychlost nebo dynamiku, kterou musí doplnit instrukce.
5. Každá dvojice chyb ukazuje stejnou fázi a úhel, je označená správně/chybně a vysvětluje opravu.
6. Svaly odpovídají anatomii a funkci, hluboké struktury neoznačovat nepřesnou povrchovou projekcí; rozlišit aktivaci a protažení, neuvádět procenta.
7. Barvy, pozadí, čitelnost na telefonu, alt text, popisky, kontrast, bez textových artefaktů. Žádné důležité oříznuté části.
8. MIME, rozměry, velikost, hash, jedinečné ID, bezpečná cesta, licence, skutečné offline načtení.
9. Záznam: exerciseId, variant, assetId, hash, visualStandardVersion, technicalBriefRevision, datum, druh kontroly, reviewer (skutečná osoba/AI), reference, výsledek každého bodu (pass/fail/not-applicable s odůvodněním), vady a další krok.
Automatické testy zajišťují pouze strukturální vlastnosti. AI vizuální kontrola sama nesmí deklarovat odbornou certifikaci. Zjevnou technickou vadu nebo zavádějící ilustraci označit k opravě a nezobrazovat jako správné provedení. Pouhá absence odborného schválení není technická vada: zobrazit neblokující upozornění „Správnost provedení tohoto cviku je vhodné konzultovat s odborníkem.“
