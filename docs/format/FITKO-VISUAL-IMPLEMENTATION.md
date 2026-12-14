# Implementace grafického standardu FITKO 2.0

Tento dodatek upřesňuje skutečně implementované rozšíření k [FITKO Visual Standard](FITKO-VISUAL-STANDARD.md), [zadání generování](FITKO-IMAGE-PROMPT.md) a [QA](FITKO-IMAGE-QA.md). Původní poznámka o dosud nepodporovaném UI již pro tuto integrační větev neplatí.

## Metadata
V kořeni manifestu `extensions["cz.fitko.visual"]` je objekt `{version:"1.0.0",items:[...]}`. Každá položka má exerciseId, assetId (role technique), module (phase/error/muscles/detail), celočíselné order 0–499, view a caption. Nepovinné jsou side, sourceReferences (textové odkazy), muscleRoles (pole objektů name a role primary/secondary/stabilizer/stretch) a expertConsultationRecommended (boolean).

Dvojice error mají stejné exerciseId, pairId, view a side, odlišná assetId, přesně jednu correctness correct a jednu incorrect. Nesprávný snímek má povinnou textovou correction; nesmí být zařazen v běžném technique ani jiném správném modulu. Kontrola pořadí a referencí probíhá při importu a editaci. Neznámá volitelná verze se uchová, ale nezobrazí. Podrobné QA záznamy se vedou samostatně podle standardu, ne jako automatická certifikace v manifestu.

Přehrávač zobrazuje správné fáze, detaily, svalové mapy a označené dvojice chyb. Editor umožňuje nahrát média a upravit jejich vazby. Konzultace je pouze doporučení, bez potvrzovacího dialogu.

## Dosavadní katalog
Seznam osmi sekvencí čekajících na opravu je v src/domain/fitkoImagePolicy.ts; jejich správné fáze se dočasně nezobrazují v původní knihovně a nevkládají do nově převáděných balíčků. Text, původní soubory a možnost zahájit trénink zůstávají. Po nové ilustraci ověřit přesnou variantu, jednotlivé snímky, jejich pořadí, výřezy, zdroj, hash a QA; teprve poté odstranit konkrétní položku ze seznamu. Dříve exportované balíčky se automaticky nemění.

Stav: grafický standard a orientační audit jsou dokončeny; samotné nové ilustrace zatím vytvořeny a ověřeny nebyly. 
