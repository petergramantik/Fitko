# Fitko

Soukromý tréninkový asistent pro silový trénink, sportovní aktivity, regeneraci a výživu. Aplikace ukládá záznamy v prohlížeči. Produkční verze běží jako PWA na GitHub Pages. [Otevřít Fitko](https://petergramantik.github.io/Fitko/)

- **Dnes** zobrazuje denní stav, vysvětlené doporučení a nadcházející aktivity.
- **Trénink** nabízí editor plánů a evidenci skutečných sérií, variant, pauz a RIR.
- **Kalendář** pracuje s jednotlivými výskyty i opakováním. Posilování lze propojit s tréninkem z deníku.
- **Progres** zobrazuje výkon po cvicích a jednotkách, týdenní aktivity a měření těla.
- **Více** otevírá zdraví, výživu, vyhledávatelnou knihovnu cviků a nastavení záloh. Karty techniky jsou dostupné také v tréninkových plánech a při tréninku.

## Data a offline režim

JSON zálohu vyexportuješ v Nastavení. Import před nahrazením dat ukládá jednu místní kopii předchozího stavu včetně draftu. Export můžeš ručně uložit mimo zařízení. Do repozitáře patří kód a syntetické testovací záznamy.

Offline režim funguje po dokončení prvního online načtení. Aktualizovaná verze se aktivuje po zavření otevřených karet a oken Fitko. Nový obsah lze následně otevřít i bez připojení.

## Vývoj a nasazení

Použij Node.js 22 podle konfigurace CI.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

Sestavení i lokální náhled používají cestu `/Fitko/`. Nasazení spouští GitHub Actions po změně `main`. Výsledný commit je v [release.json](https://petergramantik.github.io/Fitko/release.json). Pro návrat použij reverzní commit na `main` a ověř nasazení na skutečné URL.

Evidenci revize, zdroje, ověření a otevřené úkoly najdeš v [TODO.md](TODO.md).

## Testy v prohlížeči

Po sestavení lze spustit stejnou sadu pro Chromium a WebKit jako v GitHub Actions.

```sh
npm run build
npx playwright install chromium webkit
npm run test:e2e
```

Testy používají oddělené lokální instance Fitko a syntetické záznamy. Kontrolují offline restart a selhání zápisu tréninku, import a obnovu rozepsaného tréninku a aktualizaci PWA při otevřených kartách.
