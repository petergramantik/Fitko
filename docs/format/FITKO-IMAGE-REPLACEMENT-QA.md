# QA nových ilustrací – 14.12.2026

První série generování: cable-pull-through. Vizuální kontrola AI proti konkrétním technickým podkladům, nikoli odborné schválení. Grafické soubory v této revizi nejsou zařazeny do aplikace; původních osm položek zůstává skrytých podle fitkoImagePolicy.

| Návrh | Rozměry | SHA-256 | Stav |
|---|---|---|---|
| Cable pull-through, tři fáze | 2172 × 724 PNG | e07f74107fdecb7e2f115dc1e339f9306f7ee2caef14f666941b815d4396797f | visual-review / needs-fix |
| Nevyžádaný plakát osmi cviků | 1536 × 1024 PNG | 8c0f1561053e18903231d61af457cf6df286a1bdedc64dbd432b3fd0f55f7e29 | rejected |

## Cable pull-through
Podklady skutečně otevřené a přečtené 14.12.2026: https://fysiofitaal.nl/en/exercise/pull-through/ (výchozí poloha, technika, chyby) a https://www.physioprint.org/en/exercise/cable-pull-through (výchozí a konečná poloha).
- Vizuální styl a konzistence postavy: vyhovuje orientační kontrole.
- Poloha vestoje, kyčelní předklon a návrat: v zásadě odpovídají popisu; neutrální záda nelze certifikovat z kresby.
- Geometrie nízkého výstupu kabelu: viditelná; v předklonu není spojení obou konců lana a obou rukou jednoznačně viditelné kvůli zakrytí stehny. Vyžaduje doplňkový pohled nebo opravu. Neuzavřeno.
- Chyby: chybí samostatné dvojice. Svalová mapa: chybí. Samostatné soubory, alt texty a offline integrace: neprovedeno.
- Další krok: jeden detail úchopu a vedení lana, následně samostatné dvojice neutrálního vzpřímení vs záklonu a dlouhých paží vs přitahování lokty, zadní anatomická mapa hlavních svalů. Poté zopakovat QA.

## Vyřazený druhý výstup
Generátor namísto požadovaného detailu úchopu vytvořil plakát s nesouvisejícími cviky a nepravdivým tvrzením o 8/8 ověřených ilustracích. Výstup je nepoužitelný a nesmí se publikovat. Nepředstavuje stav práce ani odborné ověření.

Stav náhrady: 1 pracovní sekvence, 1 vyřazený výstup, 0/8 kompletně dokončených náhrad. Obrazová data zatím nejsou uložena do repozitáře; zaznamenány jsou pouze kontrolní údaje.

## Další dva pokusy – 14.12.2026

| Návrh | SHA-256 originálu PNG | Výsledek |
|---|---|---|
| Cable pull-through, tmavý plakát 1 | 84eef6739075338f48ffe23a541ec8e6d20ab5926ad46813b145df86d0eba5af | rejected |
| Cable pull-through, tmavý plakát 2 | df3458a32dbb2fa346635f05d197b9bbc85de4b32be38a3ec88a9da3c9a02c66 | rejected |

Oba výsledky jsou kompozitní plakáty místo požadovaných samostatných technických snímků. Porušují světlé grafitové provedení, barevnou paletu a oddělení textu od grafiky. Barevné svalové mapy neodpovídají definovaným rolím; chybové obrázky nejsou skutečné dvojice ve shodném úhlu a fázi. Detail spojení lana s rukama a jeho dráhy mezi stehny zůstává nejednoznačný. Druhý pokus navíc nezobrazil požadovaný nový cvik Bird dog. Nepoužít ani automaticky neořezávat tyto plakáty jako náhrady.

### Upravený postup pro další generování
Generovat pouze jeden cvik a jeden modul najednou v čistém kontextu, bez předchozích plakátů, nápisů, značek schválení, textových instrukcí a svalové mapy v technickém snímku. Pro detail cable pull-through nejprve zvolit jeden šikmý pohled v úrovni pánve: obě ruce skutečně drží konce dvojitého lana, obě větve se fyzicky spojují s jedinou karabinou, kabel směřuje mezi stehny k nízké kladce za cvičencem. Viditelné kontakty jsou podmínkou vizuálního QA. Následující moduly generovat samostatně až po vyhovujícím výsledku. Pokud opakovaně vzniká plakát, další pokusy o tutéž kompozici nezapočítávat jako dokončenou grafiku.

Stav celkem: 4 vygenerované návrhy, 1 pracovní a 3 vyřazené; 0/8 hotových náhrad. Žádné nové obrazové soubory v repozitáři ani v aplikaci. Hashy originálů byly ověřeny z místních souborů.

## Další kontrola pracovních podkladů – 14.12.2026

Pokus o Bird dog opět vrátil nesouvisející tmavý plakát cable pull-through (SHA-256 144142638fde8251364612a5c9583efb75bd7749703c0eb3789bb475bb8ffec1). Výsledek vyřazen; nezapočítávat jako Bird dog ani jako náhradu. Opakování generování v tomto kontextu nepřináší požadovanou změnu cviku.

První světlá sekvence byla z originálu 2172 × 724 px rozdělena na tři samostatné WebP snímky 724 × 724 px (bez geometrické deformace, kvalita 92). Kontrola zvětšeného výřezu střední fáze potvrzuje, že skutečný úchop obou konců lana není viditelný. Ponechat needs-fix. Rozdělení samo neodstraňuje technickou vadu.

| Pracovní soubor | SHA-256 | Bajty |
|---|---|---:|
| 01-vychozi-poloha.webp | 391a10d4026d1aa5b5b2fc0af76f77b1e7a6d945242bb97252e5cbe2414d6543 | 40226 |
| 02-predklon.webp | b5e9ea63de377a8bde4e595e0b6c4b087e028cc7bdabad95e9a89ed07fb454c4 | 42046 |
| 03-navrat.webp | 380c717be7d4e6afbaa2d3c8a38ab5d38c6984882a88f78b70599d4d73eb8c36 | 41504 |

Pracovní lokální archiv obsahuje tři snímky, zvětšený QA výřez a JSON s rozměry, velikostmi a ověřenými hashi. Není součástí produkčního katalogu; obrázky samotné nejsou nahrané na GitHub. Celkem pět vygenerovaných návrhů, z toho jeden pracovní a čtyři vyřazené. Hotové náhrady 0/8. Další krok je generovat nový cvik v samostatném čistém obrazovém kontextu.
