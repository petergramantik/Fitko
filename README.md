# Fitko

Soukromý tréninkový deník a základ pro AI trenéra. První fáze je navržená pro používání na telefonu; osobní tréninková data se nemají ukládat do tohoto repozitáře.

## Záměr

- Mobilní webová aplikace / PWA
- Lokální ukládání dat v zařízení
- Export/import zálohy jako JSON (další krok)
- Oddělení plánovaných a skutečně odcvičených hodnot
- Pozdější možnost synchronizace mezi zařízeními
- AI analýza nejprve přes export do ChatGPT; případné API pouze přes zabezpečený serverový prostředník

## Vývoj

```bash
npm install
npm run dev
```

## Stav

Základní navigační prototyp. Zatím neobsahuje skutečné tréninkové plány, měření ani perzistentní ukládání. Ty doplníme až po ověření údajů z projektu Posilka.
