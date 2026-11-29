const exerciseGuides: Record<
  string,
  {
    setup: string;
    movement: string;
    breathing: string;
    avoid: string;
    focus: string;
  }
> = {
  "Low Row s jednoručkami": {
    setup: "Opři ruku a koleno o lavici, záda rovná, činka pod ramenem.",
    movement: "Táhni loket podél těla k boku, pak činku pomalu spusť.",
    breathing: "Vydechni při tahu, nadechni při spouštění.",
    avoid: "Neotáčej trupem ani necukej.",
    focus: "Loket vede pohyb; rameno netahej k uchu.",
  },
  Shyby: {
    setup: "Uchop hrazdu, aktivuj ramena a zpevni trup.",
    movement: "Stáhni lopatky a vytáhni se; kontrolovaně se vrať do visu.",
    breathing: "Vydechni vzhůru, nadechni dolů.",
    avoid: "Nekopej a nešvihej.",
    focus: "Začni pohyb lopatkami.",
  },
  "Bench press": {
    setup: "Lehni pod osu, chodidla na zemi, lopatky stažené, zápěstí rovná.",
    movement: "Spusť osu k dolní části hrudníku a vytlač nad ramena.",
    breathing: "Nadechni při spouštění, vydechni při tlaku.",
    avoid: "Neodrážej osu a nezvedej hýždě; použij dorazy či dopomoc.",
    focus: "Stabilní lopatky a zápěstí nad lokty.",
  },
  "Rumunský mrtvý tah": {
    setup: "Kolena lehce povolená, činka před stehny, záda neutrální.",
    movement:
      "Posuň boky dozadu, veď činku těsně podél nohou a vrať se tlakem boků vpřed.",
    breathing: "Zpevni s nádechem, vydechni při návratu.",
    avoid: "Nezaobluj záda a nedělej z pohybu dřep.",
    focus: "Pohyb vychází z kyčlí; napětí v zadní straně stehen.",
  },
  "Tlaky s jednoručkami": {
    setup: "Stabilní sed či leh, činky u ramen, zápěstí rovná.",
    movement:
      "Plynule vytlač vzhůru a kontrolovaně spusť do pohodlného rozsahu.",
    breathing: "Vydechni při tlaku, nadechni při spouštění.",
    avoid: "Neprohýbej záda a nekrč ramena.",
    focus: "Lokty a zápěstí v přirozené ose.",
  },
  "Hamstring glide": {
    setup: "Leh na zádech, paty na kluzné podložce, pánev zvednutá.",
    movement: "Pomalu vysuň paty a přitáhni je zpět, pánev drž stabilně.",
    breathing: "Dýchej plynule.",
    avoid: "Nenech propadnout pánev ani necukej.",
    focus: "Kontroluj zejména vysouvání pat.",
  },
  Roller: {
    setup: "Zaujmi stabilní polohu, zpevni trup a pánev.",
    movement:
      "Pracuj v krátkém rozsahu bez prohnutí beder a vrať se kontrolovaně.",
    breathing: "Dýchej plynule.",
    avoid: "Neprohýbej bedra ani neprodlužuj rozsah za cenu kontroly.",
    focus: "Zpevnění trupu je důležitější než délka pohybu.",
  },
  "Mrtvý tah": {
    setup: "Chodidla na šíři boků, osa nad středem chodidla, záda neutrální.",
    movement:
      "Tlač podlahu nohama, zvedej osu těsně podél těla; vrať ji kontrolovaně.",
    breathing: "Nadechni a zpevni před zdvihem, vydechni po něm.",
    avoid: "Nezvedej trhnutím, nezaobluj záda ani se nahoře nezakláněj.",
    focus: "Osa blízko těla; začni lehkou zátěží.",
  },
  "Výpady s jednoručkami": {
    setup: "Stůj vzpřímeně, činky podél těla.",
    movement: "Udělej krok, klesej oběma koleny a vrať se odrazem přední nohy.",
    breathing: "Nadechni při klesání, vydechni při návratu.",
    avoid: "Koleno nesmí padat dovnitř; drž rovnováhu.",
    focus: "Koleno sleduje směr špičky.",
  },
  Dřep: {
    setup: "Chodidla zhruba na šíři ramen, špičky mírně ven, trup zpevněný.",
    movement:
      "Klesej mezi chodidla a vrať se vzhůru; drž celé chodidlo na zemi.",
    breathing: "Nadechni a zpevni před klesáním, vydechni při vstávání.",
    avoid: "Neodlepuj paty, nepropadej koleny dovnitř.",
    focus: "Hloubka jen taková, kterou zvládneš stabilně.",
  },
  "Stahování horní kladky": {
    setup: "Sedni a zajisti stehna, hrudník otevřený, ramena dole.",
    movement:
      "Stáhni lokty k bokům a hrazdu k horní části hrudníku; pomalu vrať.",
    breathing: "Vydechni při stahování, nadechni při návratu.",
    avoid: "Netáhni za hlavu, necukej a výrazně se nezakláněj.",
    focus: "Táhni lokty dolů, ne pouze rukama.",
  },
  "Rotátory P + L": {
    setup: "Loket u těla v 90°, použij velmi lehkou zátěž či gumu.",
    movement: "Pomalu otáčej předloktím ven a zpět, procvič obě strany.",
    breathing: "Dýchej plynule.",
    avoid: "Nehýbej trupem a nepokračuj přes bolest.",
    focus: "Malý rozsah, nízká zátěž; při bolesti přeruš.",
  },
  "OSA Row": {
    setup: "Předkloň se v kyčlích, kolena lehce pokrčená, záda rovná.",
    movement:
      "Táhni osu k dolní části břicha a pomalu spusť; trup zůstává stabilní.",
    breathing: "Vydechni při tahu, nadechni při spouštění.",
    avoid: "Nešvihej trupem a nezaobluj záda.",
    focus: "Udrž stejný předklon po celou sérii.",
  },
  "Roller / zvedání kolen ve visu": {
    setup: "Vyber variantu; ve visu aktivní ramena a zpevněný trup.",
    movement:
      "Kolena zvedej bez houpání a pomalu spusť; u rolleru nepřekračuj rozsah s prohnutím beder.",
    breathing: "Vydechni při zvedání, nadechni při návratu.",
    avoid: "Nepoužívej švih a nepřetěžuj bedra.",
    focus: "Jde o dvě alternativy — zvol tu, kterou skutečně provádíš.",
  },
  "Tricepsové stlačování lana na kladce": {
    setup: "Stůj u kladky, lokty u těla, ramena dole.",
    movement: "Propni lokty dolů, lehce odděl konce lana a pomalu vrať.",
    breathing: "Vydechni při stlačení, nadechni při návratu.",
    avoid: "Nehoupej trupem a neposouvej lokty.",
    focus: "Pohybují se předloktí.",
  },
};
const guideFor = (n: string) => {
  const name = n.trim().toLocaleLowerCase("cs-CZ");
  if (
    ["tlaky s jednoručkami", "hamstring glide", "rotátory p + l"].some(
      (prefix) => name.startsWith(prefix),
    )
  )
    return null;
  const direct = Object.hasOwn(exerciseGuides, n) ? exerciseGuides[n] : null;
  if (direct) return direct;
  const key = n.trim().toLocaleLowerCase("cs-CZ");
  const alias = Object.keys(exerciseGuides).find(
    (k) =>
      k.toLocaleLowerCase("cs-CZ") === key ||
      key.startsWith(k.toLocaleLowerCase("cs-CZ") + " ·") ||
      key.startsWith(k.toLocaleLowerCase("cs-CZ") + " ("),
  );
  if (alias) return exerciseGuides[alias];
  return null;
};

export function ExerciseGuide({ name }: { name: string }) {
  const guide = guideFor(name);
  if (!guide)
    return (
      <p className="guide-focus">
        Upřesni variantu cviku pro zobrazení odpovídající techniky.
      </p>
    );
  return (
    <div className="guide-body">
      <p>
        <b>Výchozí poloha</b>
        {guide.setup}
      </p>
      <p>
        <b>Provedení</b>
        {guide.movement}
      </p>
      <p>
        <b>Dýchání</b>
        {guide.breathing}
      </p>
      <p>
        <b>Časté chyby</b>
        {guide.avoid}
      </p>
      <p className="guide-focus">
        <b>Technický bod</b>
        {guide.focus}
      </p>
    </div>
  );
}
