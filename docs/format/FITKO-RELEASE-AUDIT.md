# Závěrečný audit FITKO 2.0 – 14. 12. 2026

## Ověřená výchozí revize
Commit 5ea94eebeacacb3d26b2f91b756b1d58fb5a319e: [workflow 49404715630](https://github.com/petergramantik/Fitko/actions/runs/49404715630), 93 jednotkových testů, 42 E2E (Chromium/WebKit), produkční build – vše úspěšné. Zahrnuje ochranu proti přerušené obnově a test upozornění v původní knihovně. Následující změny grafických zadání jsou dokumentační; před nasazením zkontrolovat skutečný poslední commit.

## Pokrytí
- Univerzální přenosný ZIP, kontrola manifestu, integrity a limitů médií; lokální tvorba a editace, původní JSON import a převod, sdílení.
- Offline hráč, přehled před startem, rušení, smíšené úseky, uložení výsledků a vazba na kalendář.
- Úplná záloha včetně médií, historie a rozpracovaných tréninků; rollback při chybě místního úložiště, detekce přerušené obnovy, odmítnutí zastaralého editoru a běhu.
- Grafický standard a audit 68 ilustrací; osm nejednoznačných sekvencí se při převodu vynechává do opravy.

## Známá omezení před vydáním
- localStorage a IndexedDB nemají společnou atomickou transakci. Obnova používá předchozí kopii, příznak přerušení a kontrolu souběžných zápisů v přenosném úložišti; nelze tvrdit úplnou transakční atomicitu napříč oběma úložišti.
- Staré a nové modely tréninků nadále existují vedle sebe; převod adaptivního plánu je statický snímek, nikoli přenos adaptační logiky.
- Fyzické ověření nativního sdílení na Androidu a iOS nebylo provedeno. E2E pokrývá prohlížečové funkce, nikoli konkrétní telefony.
- Grafiky nebyly nově překresleny. Orientační audit není odborným schválením techniky.
- Před nasazením: ověřit poslední commit, zálohovat stávající produkční údaje a vyžádat výslovný souhlas s nasazením. Bez souhlasu nemergovat.

