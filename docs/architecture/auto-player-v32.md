# Fitko V3.2 — AUTO přehrávač (funkční mapa)

## Vstup a kompatibilita
- Dnes (včetně volby délky a varianty cviku) a Trénink → AUTO vedle ručního spuštění. Tlačítko se zobrazuje jen při skutečně kompatibilní struktuře OpenSet.
- Pevné časové úseky s jedinou dimenzí duration a pevné pauzy: automaticky. Opakování, zátěž, více dimenzí a duration_per_side: skutečné hodnoty potvrzuje uživatel. Smíšené tréninky kombinují oba režimy. AMRAP, EMOM, FOR_TIME a neurčitě dlouhé pauzy ponechávají dosavadní specializovaný ruční režim, nikoliv odhad výsledku.
- AUTO otevře připravený přehrávač; vědomé stisknutí Play spustí přípravu. Zdravotní upozornění a zámek jediného aktivního tréninku zůstávají v existujícím startu.

## Stav a záznam
- autoEngine: příprava → cvik/ruční zápis → pauza → další úsek → souhrn. Není zavedeno žádné druhé úložiště tréninků; ActiveOpenSet.auto je volitelný stav v existujícím IndexedDB. Transakce s kontrolou tokenu uloží odpočet a výsledky atomicky.
- Čas se odvozuje jen od pozorovaného průběhu v popředí, s přibližně sekundovými checkpointy. Skrytí, návrat, zpožděný callback nebo zavření aplikace nepřičítají čas na pozadí. Po opětovném otevření je stav vždy pozastaven; žádné dopočítávání chybějících intervalů.
- Pauza zastaví i odpočinek; technika vždy pozastaví. Zavření techniky nenastartuje čas. Volitelný přípravný odpočet při obnovení se nezapočítá do cvičení. Krátký neuložený zlomek poslední sekundy se při přerušení může ztratit, nikoli domyslet.
- Automatický výsledek obsahuje uběhnutou časovou dimenzi, nikoli odhad opakování. Přeskočení během intervalu uloží skutečný částečný čas, při okamžitém přeskočení stav skipped. Předčasné ukončení zachová vykonané úseky a zbytek označí skipped. Restart aktuálního úseku nevrací zpět již uložené výsledky; již odcvičený čas zůstává v souhrnu. Ruční režim zadává hodnoty a RPE/RIR/techniku.
- Při úplném dokončení nabídka RPE a poznámky, standardní workout_execution + app_fitko_auto (activeMs/restMs). Kalendářová doba AUTO je skutečný součet aktivních úseků a odpočinku bez příprav a pozastavení. Záloha validuje a zachovává rozpracovaný AUTO stav i souhrn. Starší zálohy bez AUTO zůstávají kompatibilní.

## UI a signály
- Celoobrazovkový přehrávač přes běžnou navigaci, velké jméno/čas, kruhový progres, stav cvičení/odpočinku/přípravy, další úsek, pauza, restart aktuálního úseku, přeskočení, ukončení. Technika načítá plný dostupný lokální návod včetně Plus médií.
- Nastavení (lokální fitko-auto-settings-v1): zvuk, český hlas pokud je dostupný, vibrace, wake lock, poslední 3 sekundy, příprava 0/3/5/10 s a obnovení 0/3/5 s. Prohlížeč může zvuk, řeč, vibraci či wake lock nepodporovat. Nastavení nemění plány ani historii.
- Ochrana: nikdy nepoužívat čas na pozadí jako potvrzení výkonu; bez dostupných instrukcí se zobrazí informace o chybějícím popisu.
