# Fitko

Soukromý tréninkový deník a základ pro AI trenéra. Aplikace je navržená pro používání na telefonu; osobní tréninková data se nemají ukládat do tohoto repozitáře.

## Záměr

- Mobilní webová aplikace / PWA
- Lokální ukládání dat v prohlížeči (localStorage)
- Export/import zálohy jako JSON
- Oddělení plánovaných a skutečně odcvičených hodnot
- Pozdější možnost synchronizace mezi zařízeními
- AI analýza nejprve přes export do ChatGPT; případné API pouze přes zabezpečený serverový prostředník

## Vývoj

```bash
npm ci
npm run dev
```

## Stav

Základní prototyp s navigací, výchozími tréninkovými plány, záznamem tréninků, měření, aktivit, zdravotního stavu a výživy. Data se ukládají lokálně v prohlížeči a lze je exportovat/importovat jako JSON. Tréninkové plány a další části aplikace budeme dál upravovat podle ověřených údajů z projektu Posilka.

Produkční sestavení je dostupné přes `npm run build` a lze je spustit příkazem
`npm run preview` na cestě `/Fitko/`. Offline režim funguje po dokončení prvního
online načtení. Nová verze se aktivuje po zavření všech otevřených karet a oken
Fitko. Při návratu k předchozímu kódu vytvoř reverzní commit na `main` a zkontroluj
`/Fitko/release.json` po dokončení nasazení.
