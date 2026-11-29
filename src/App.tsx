import { useState } from "react";
import { initial } from "./data/initial";
import type { CalendarEvent, Data, HealthStatus, SetLog } from "./domain/data";
import { fmt, today, uid } from "./domain/date";
import { downloadBackup, useLocalData } from "./storage/useLocalData";
import { validateData, validDate } from "./dataValidation.js";
import {
  Activity,
  CalendarDays,
  Dumbbell,
  History,
  Settings,
  Check,
  Download,
  Upload,
  Trash2,
  ChevronRight,
} from "lucide-react";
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
  const direct = exerciseGuides[n];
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
function ExerciseAnimation({ name }: { name: string }) {
  const key = name.toLocaleLowerCase("cs-CZ");
  const type = key.includes("shyb")
    ? "pullup"
    : key.includes("bench")
      ? "bench"
      : key.includes("tlaky")
        ? "press"
        : key.includes("dřep")
          ? "squat"
          : key.includes("výpad")
            ? "lunge"
            : key.includes("rumunský")
              ? "rdl"
              : key.includes("mrtvý tah")
                ? "deadlift"
                : key.includes("row")
                  ? "row"
                  : key.includes("kladky") || key.includes("triceps")
                    ? "cable"
                    : key.includes("hamstring")
                      ? "hamstring"
                      : key.includes("rotátor")
                        ? "rotator"
                        : key.includes("visu")
                          ? "knees"
                          : "roller";
  const scenes: Record<string, any> = {
    pullup: (
      <>
        <path className="equipment" d="M38 18H202M42 18V102M198 18V102" />
        <g className="athlete">
          <circle className="head" cx="120" cy="47" r="7" />
          <path d="M120 55V76M120 59L91 23L75 23M120 59L149 23L165 23M120 76L104 91L94 91M120 76L136 91L146 91" />
          <path className="weight" d="M68 17H82M158 17H172" />
        </g>
      </>
    ),
    bench: (
      <>
        <path
          className="equipment"
          d="M42 79H198M57 79V100M183 79V100M76 71H164"
        />
        <g className="athlete">
          <circle className="head" cx="66" cy="65" r="7" />
          <path d="M74 68L122 72L158 72M92 70L93 43L146 43M92 70L93 43L67 43M158 72L177 87L190 87M122 72L145 87L157 87" />
          <path className="weight" d="M59 37H75M139 37H155" />
        </g>
        <path className="equipment" d="M57 35H157" />
      </>
    ),
    press: (
      <>
        <path className="equipment" d="M55 96H185M72 96V102M168 96V102" />
        <g className="athlete">
          <circle className="head" cx="120" cy="33" r="7" />
          <path d="M120 41V70M120 48L92 34L92 17M120 48L148 34L148 17M120 70L105 94L95 94M120 70L135 94L145 94" />
          <path className="weight" d="M84 12H100M140 12H156" />
        </g>
      </>
    ),
    squat: (
      <>
        <path className="equipment" d="M72 24H168M80 18V30M160 18V30" />
        <g className="athlete">
          <circle className="head" cx="120" cy="37" r="7" />
          <path d="M120 45L120 67M120 50L99 55L91 66M120 50L141 55L149 66M120 67L96 79L98 96L80 96M120 67L144 79L142 96L160 96" />
          <path className="weight" d="M72 21H88M152 21H168" />
        </g>
      </>
    ),
    lunge: (
      <>
        <path className="equipment" d="M12 99H228" />
        <g className="athlete">
          <circle className="head" cx="120" cy="27" r="7" />
          <path d="M120 35L120 62M120 43L100 57L91 68M120 43L140 57L149 68M120 62L91 75L74 96L57 96M120 62L145 77L158 96L177 96" />
          <path className="weight" d="M51 91H63M171 91H183" />
        </g>
      </>
    ),
    deadlift: (
      <>
        <path className="equipment" d="M45 85H195M57 79V91M183 79V91" />
        <g className="athlete">
          <circle className="head" cx="120" cy="34" r="7" />
          <path d="M120 42L130 65M124 49L99 70L88 82M124 49L151 68L160 82M130 65L117 82L112 95L95 95M130 65L145 82L149 95L166 95" />
          <path className="weight" d="M52 78H76M164 78H188" />
        </g>
      </>
    ),
    rdl: (
      <>
        <path className="equipment" d="M48 72H192M60 66V78M180 66V78" />
        <g className="athlete">
          <circle className="head" cx="120" cy="27" r="7" />
          <path d="M120 35L139 57M129 43L104 62L91 71M129 43L153 60L164 71M139 57L126 79L123 96L105 96M139 57L153 79L155 96L173 96" />
          <path className="weight" d="M53 65H77M163 65H187" />
        </g>
      </>
    ),
    row: (
      <>
        <path className="equipment" d="M35 99H205" />
        <g className="athlete">
          <circle className="head" cx="120" cy="30" r="7" />
          <path d="M120 38L142 62M130 46L103 60L90 69M130 46L156 60L169 69M142 62L128 81L126 96L108 96M142 62L157 81L159 96L177 96" />
          <path className="weight" d="M82 67H98M162 67H178" />
        </g>
      </>
    ),
    cable: (
      <>
        <path className="equipment" d="M202 16V101M190 16H214M202 34L150 62" />
        <g className="athlete">
          <circle className="head" cx="112" cy="29" r="7" />
          <path d="M112 37V65M112 45L137 55L150 62M112 45L96 58L94 76M112 65L98 94L84 94M112 65L126 94L140 94" />
          <path className="weight" d="M145 58H155" />
        </g>
      </>
    ),
    hamstring: (
      <>
        <path className="equipment" d="M35 93H205" />
        <g className="athlete">
          <circle className="head" cx="49" cy="78" r="7" />
          <path d="M57 81L105 82L145 82M105 82L151 64L190 64M105 82L151 64L190 64" />
          <path className="weight" d="M185 58H197" />
        </g>
      </>
    ),
    rotator: (
      <>
        <path className="equipment" d="M45 99H195" />
        <g className="athlete">
          <circle className="head" cx="120" cy="27" r="7" />
          <path d="M120 35V67M120 45L98 57L98 75L112 75M120 45L142 57L142 75L128 75M120 67L105 96L94 96M120 67L135 96L146 96" />
          <path className="weight" d="M108 70H116M124 70H132" />
        </g>
      </>
    ),
    knees: (
      <>
        <path className="equipment" d="M38 18H202M42 18V102M198 18V102" />
        <g className="athlete">
          <circle className="head" cx="120" cy="43" r="7" />
          <path d="M120 51V70M120 55L91 23H75M120 55L149 23H165M120 70L105 83L112 95M120 70L135 83L128 95" />
          <path className="weight" d="M68 17H82M158 17H172" />
        </g>
      </>
    ),
    roller: (
      <>
        <path className="equipment" d="M35 96H205" />
        <g className="athlete">
          <circle className="head" cx="54" cy="74" r="7" />
          <path d="M62 78L108 83L151 83M108 83L154 65L184 65M108 83L154 65L184 65M84 80L78 63L68 58" />
        </g>
        <circle className="weight" cx="190" cy="65" r="7" />
      </>
    ),
  };
  return (
    <div
      className={"motion-demo exercise-animation " + type}
      role="img"
      aria-label={"Názorné schéma cviku: " + name}
    >
      <svg viewBox="0 0 240 116" aria-hidden="true">
        <path className="floor" d="M12 103H228" />
        {scenes[type] || scenes.roller}
        <path
          className="motion-arrow"
          d="M213 82Q226 61 213 43M209 44L213 43L216 48"
        />
      </svg>
      <div className="animation-caption">
        <b>{name}</b>
        <span>Výchozí poloha a dráha pohybu</span>
      </div>
    </div>
  );
}
let storageReadFailed = false;
export default function App() {
  const storage = useLocalData();
  const { data } = storage;
  const draft = data.draft;
  const logs = draft?.logs ?? {};
  const note = draft?.note ?? "";
  const setData = (update: (current: Data) => Data) => {
    void storage.write(update);
  };
  const editDraft = (
    update: (current: NonNullable<Data["draft"]>) => NonNullable<Data["draft"]>,
  ) => {
    void storage.write((d) =>
      d.draft && d.draft.id === draft?.id
        ? { ...d, draft: update(d.draft) }
        : d,
    );
  };
  const setLogs = (
    update: (current: Record<string, SetLog[]>) => Record<string, SetLog[]>,
  ) => {
    editDraft((d) => ({ ...d, logs: update(d.logs) }));
  };
  const [tab, setTab] = useState("today"),
    [toast, setToast] = useState(""),
    [m, setM] = useState({
      weight: "",
      fat: "",
      muscle: "",
      waist: "",
      note: "",
    }),
    [ev, setEv] = useState({
      title: "",
      date: today(),
      kind: "table-tennis" as CalendarEvent["kind"],
      durationMin: "60",
      intensity: "moderate" as CalendarEvent["intensity"],
      recurrence: "none" as CalendarEvent["recurrence"],
      seasonal: false,
      note: "",
    }),
    [hs, setHs] = useState({
      kind: "illness" as HealthStatus["kind"],
      startDate: today(),
      title: "",
      details: "",
    }),
    [nd, setNd] = useState({
      date: today(),
      intakeKcal: "",
      expenditureKcal: "",
      proteinG: "",
      carbsG: "",
      fatG: "",
      note: "",
    });
  const dayEvents = data.events
    .flatMap((x) => {
      const interval = x.recurrence === "biweekly" ? 14 : 7,
        base = new Date(x.date + "T12:00:00"),
        delta = Math.round(
          (Date.parse(today() + "T00:00:00Z") -
            Date.parse(x.date + "T00:00:00Z")) /
            86400000,
        ),
        n =
          x.recurrence === "none"
            ? 1
            : Math.max(0, Math.floor((delta + 90) / interval) + 1);
      return Array.from({ length: n }, (_, i) => {
        const d = new Date(base);
        d.setDate(d.getDate() + i * interval);
        const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        return { event: x, date };
      }).filter(
        (v) =>
          v.date >= today() &&
          !(
            v.event.seasonal &&
            [11, 0, 1].includes(new Date(v.date + "T12:00:00").getMonth())
          ),
      );
    })
    .sort((a, b) => a.date.localeCompare(b.date));
  const todayEvents = dayEvents.filter((x) => x.date === today()),
    doneToday = todayEvents.filter((x) =>
      (x.event.actualDates || []).includes(x.date),
    ),
    plannedToday = todayEvents.filter(
      (x) => !(x.event.actualDates || []).includes(x.date),
    ),
    nextEvent = dayEvents.find(
      (x) => x.date > today() && !(x.event.actualDates || []).includes(x.date),
    ),
    todaySession = data.sessions.some((x) => x.date === today());
  const dayStatus = todaySession
    ? "Posilování dokončeno"
    : doneToday.length
      ? doneToday[doneToday.length - 1].event.title + " dokončeno"
      : plannedToday.length
        ? plannedToday[0].event.title
        : "Regenerace";
  const dayDetail = plannedToday.length
    ? "Dnes: " + plannedToday.map((x) => x.event.title).join(" · ")
    : nextEvent
      ? "Další: " + nextEvent.event.title + " · " + fmt(nextEvent.date)
      : "Dnes bez plánované aktivity";
  const start = async (id: string) => {
    if (draft) {
      setToast("Rozpracovaný trénink je připravený k pokračování.");
      setTab("today");
      return;
    }
    const plan = data.workouts.find((w) => w.id === id);
    if (!plan?.exercises.length) {
      setToast("Plán nemá žádný cvik.");
      return;
    }
    const saved = await storage.write((d) => {
      const latestPlan = d.workouts.find((w) => w.id === id);
      if (d.draft || !latestPlan?.exercises.length) return d;
      return {
        ...d,
        draft: {
          id: uid(),
          date: today(),
          workout: structuredClone(latestPlan),
          logs: {},
          note: "",
        },
      };
    });
    if (saved) setTab("today");
  };
  const finish = async () => {
    if (!draft) return;
    const entered = Object.fromEntries(
      Object.entries(draft.logs)
        .map(([id, sets]) => [
          id,
          sets.filter((s) => s.weight !== 0 || s.reps !== 0),
        ])
        .filter(([, sets]) => sets.length),
    ) as Record<string, SetLog[]>;
    const sets = Object.values(entered).flat();
    if (!sets.length) {
      setToast("Zaznamenej alespoň jednu sérii, nebo trénink zruš.");
      return;
    }
    if (
      sets.some(
        (s) =>
          !Number.isFinite(s.weight) ||
          s.weight < 0 ||
          !Number.isSafeInteger(s.reps) ||
          s.reps < 1,
      )
    ) {
      setToast("Zkontroluj nezápornou váhu a celý kladný počet opakování.");
      return;
    }
    const saved = await storage.write((d) => {
      if (d.draft !== draft) return d;
      return {
        ...d,
        draft: null,
        sessions: [
          ...d.sessions,
          {
            id: draft.id,
            workoutId: draft.workout.id,
            date: draft.date,
            logs: entered,
            note: draft.note,
            workoutSnapshot: draft.workout,
          },
        ],
      };
    });
    if (saved) setToast("Trénink uložen.");
  };
  const backup = () =>
    downloadBackup(
      JSON.stringify(data, null, 2),
      "fitko-zaloha-" + today() + ".json",
    );
  const restore = async (
    readBackup: () => string | Promise<string | null> | null,
  ) => {
    let candidate: Data;
    try {
      const raw = await readBackup();
      if (raw === null) return;
      candidate = validateData(JSON.parse(raw), initial);
    } catch {
      setToast("Zálohu se nepodařilo přečíst nebo má neplatný formát.");
      return;
    }
    if (
      !confirm(
        "Nahradit aktuální data včetně rozpracovaného tréninku? Předchozí stav bude dostupný v Nastavení.",
      )
    )
      return;
    if (await storage.write(() => candidate, true))
      setToast("Záloha obnovena.");
  };
  const saveM = async () => {
    const w = Number(m.weight),
      f = Number(m.fat),
      s = Number(m.muscle),
      waist = m.waist ? Number(m.waist) : undefined;
    if (
      !m.weight.trim() ||
      !m.fat.trim() ||
      !m.muscle.trim() ||
      !Number.isFinite(w) ||
      !Number.isFinite(f) ||
      !Number.isFinite(s) ||
      w <= 0 ||
      f < 0 ||
      f > 100 ||
      s < 0 ||
      s > 100 ||
      (waist !== undefined && (!Number.isFinite(waist) || waist <= 0))
    ) {
      setToast("Zkontroluj hmotnost, tuk, svaly a případně pas.");
      return;
    }
    const saved = await storage.write((d) => ({
      ...d,
      measurements: [
        ...d.measurements,
        {
          id: uid(),
          date: today(),
          weight: w,
          fat: f,
          muscle: s,
          waist,
          note: m.note,
        },
      ],
    }));
    if (!saved) return;
    setM({ weight: "", fat: "", muscle: "", waist: "", note: "" });
    setToast("Měření uloženo.");
  };
  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand-mark">
          <Dumbbell size={20} />
        </div>
        <div>
          <div className="brand">Fitko</div>
          <div className="subtitle">Tréninkový deník</div>
        </div>
        <span className="local-pill">● Lokálně v zařízení</span>
      </header>
      <main>
        {storage.issue && (
          <p className="panel" role="alert">
            {storage.issue}
          </p>
        )}
        {tab === "today" && (
          <>
            <section className="welcome">
              <p className="eyebrow">
                {new Date().toLocaleDateString("cs-CZ", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                })}
              </p>
              <h1>{dayStatus}</h1>
              <p className="muted">{dayDetail}</p>
            </section>
            {draft ? (
              <section className="panel">
                <div className="panel-head">
                  <div>
                    <p className="eyebrow">TRÉNINK PROBÍHÁ</p>
                    <h2>{draft.workout.name}</h2>
                  </div>
                  <button
                    className="text-button"
                    onClick={() => {
                      if (confirm("Zrušit rozpracovaný trénink?"))
                        setData((d) =>
                          d.draft === draft ? { ...d, draft: null } : d,
                        );
                    }}
                  >
                    Zrušit
                  </button>
                </div>
                {draft.workout.exercises.map((e) => (
                  <div className="exercise-log" key={e.id}>
                    <strong>{e.name}</strong>
                    <small>
                      {e.sets} série · {e.reps}
                    </small>
                    <div className="set-inputs">
                      {Array.from(
                        {
                          length: Math.max(
                            logs[e.id]?.length ?? 0,
                            Math.min(e.sets, 30),
                          ),
                        },
                        (_, i) => (
                          <label key={i}>
                            S{i + 1}
                            <input
                              type="number"
                              placeholder="kg"
                              value={logs[e.id]?.[i]?.weight || ""}
                              onChange={(v) => {
                                const value = Number(v.target.value);
                                setLogs((l) => ({
                                  ...l,
                                  [e.id]: Array.from(
                                    {
                                      length: Math.max(
                                        l[e.id]?.length ?? 0,
                                        Math.min(e.sets, 30),
                                      ),
                                    },
                                    (_, j) =>
                                      l[e.id]?.[j] || { weight: 0, reps: 0 },
                                  ).map((s, j) =>
                                    j === i ? { ...s, weight: value } : s,
                                  ),
                                }));
                              }}
                            />
                            <input
                              aria-label="opakování"
                              type="number"
                              placeholder="op."
                              value={logs[e.id]?.[i]?.reps || ""}
                              onChange={(v) => {
                                const value = Number(v.target.value);
                                setLogs((l) => ({
                                  ...l,
                                  [e.id]: Array.from(
                                    {
                                      length: Math.max(
                                        l[e.id]?.length ?? 0,
                                        Math.min(e.sets, 30),
                                      ),
                                    },
                                    (_, j) =>
                                      l[e.id]?.[j] || { weight: 0, reps: 0 },
                                  ).map((s, j) =>
                                    j === i ? { ...s, reps: value } : s,
                                  ),
                                }));
                              }}
                            />
                          </label>
                        ),
                      )}
                    </div>
                  </div>
                ))}
                <textarea
                  className="field"
                  placeholder="Poznámka…"
                  value={note}
                  onChange={(e) => {
                    const note = e.target.value;
                    editDraft((d) => ({ ...d, note }));
                  }}
                />
                <button className="primary" onClick={finish}>
                  <Check size={17} /> Uložit trénink
                </button>
              </section>
            ) : (
              <>
                <section className="panel workout-panel">
                  <div className="panel-head">
                    <div>
                      <p className="eyebrow">MODELové PLÁNY</p>
                      <h2>Vyber trénink A / B</h2>
                    </div>
                    <span className="icon-tile">
                      <Dumbbell />
                    </span>
                  </div>
                  <p className="muted">Pracovní návrhy, zítra je upravíme.</p>
                  {data.workouts.map((w) => (
                    <button
                      className="choice"
                      key={w.id}
                      onClick={() => start(w.id)}
                    >
                      <span>
                        <b>{w.name}</b>
                        <small>{w.exercises.length} cviků</small>
                      </span>
                      <ChevronRight />
                    </button>
                  ))}
                </section>
                <section className="stats-grid">
                  <div className="stat-card">
                    <span className="muted">Tréninky</span>
                    <strong>{data.sessions.length}</strong>
                    <small>uložené záznamy</small>
                  </div>
                  <div className="stat-card">
                    <span className="muted">Poslední trénink</span>
                    <strong>
                      {data.sessions.length
                        ? fmt(
                            [...data.sessions].sort((a, b) =>
                              b.date.localeCompare(a.date),
                            )[0].date,
                          )
                        : "—"}
                    </strong>
                    <small>
                      {data.sessions.length
                        ? data.workouts.find(
                            (w) =>
                              w.id ===
                              [...data.sessions].sort((a, b) =>
                                b.date.localeCompare(a.date),
                              )[0].workoutId,
                          )?.name
                        : "Zatím žádný"}
                    </small>
                  </div>
                </section>
              </>
            )}
          </>
        )}
        {tab === "plan" && (
          <section className="page-section">
            <p className="eyebrow">PROGRAM</p>
            <h1>Trénink</h1>
            {data.workouts.map((w) => (
              <article className="panel plan-card" key={w.id}>
                <div className="panel-head">
                  <h2>{w.name}</h2>
                  <button className="primary small" onClick={() => start(w.id)}>
                    Trénovat
                  </button>
                </div>
                {w.exercises.map((e, i) => (
                  <div className="plan-ex" key={e.id}>
                    <details className="exercise-guide">
                      <summary>
                        <span>
                          {i + 1}. {e.name}
                        </span>
                        <small>
                          {e.sets} × {e.reps}
                        </small>
                      </summary>
                      <div className="guide-body">
                        <>
                          {guideFor(e.name) ? (
                            <>
                              <ExerciseAnimation name={e.name} />
                              <p>
                                <b>Výchozí poloha</b>
                                {guideFor(e.name)!.setup}
                              </p>
                              <p>
                                <b>Provedení</b>
                                {guideFor(e.name)!.movement}
                              </p>
                              <p>
                                <b>Dýchání</b>
                                {guideFor(e.name)!.breathing}
                              </p>
                              <p>
                                <b>Časté chyby</b>
                                {guideFor(e.name)!.avoid}
                              </p>
                              <p className="guide-focus">
                                <b>Technický bod</b>
                                {guideFor(e.name)!.focus}
                              </p>
                            </>
                          ) : (
                            <p className="guide-focus">
                              Pro tento název cviku zatím není ověřený návod.
                              Animaci ani univerzální pokyny nezobrazujeme.
                            </p>
                          )}
                        </>
                      </div>
                    </details>
                  </div>
                ))}
              </article>
            ))}
          </section>
        )}
        {tab === "history" && (
          <section className="page-section">
            <p className="eyebrow">ZÁZNAMY A PROGRES</p>
            <h1>Historie</h1>
            <h2 className="subhead">Tréninky</h2>
            {[...data.sessions]
              .sort((a, b) => b.date.localeCompare(a.date))
              .map((s) => (
                <article className="history-card" key={s.id}>
                  <div>
                    <b>{s.workoutSnapshot?.name ?? s.workoutId}</b>
                    <small>
                      {fmt(s.date)}
                      {s.snapshotInferred
                        ? " · starší záznam, názvy podle plánu při migraci"
                        : ""}
                    </small>
                    {s.note && <p>{s.note}</p>}
                    {Object.entries(s.logs).map(([n, sets]) => (
                      <small className="log-line" key={n}>
                        {s.workoutSnapshot?.exercises.find((e) => e.id === n)
                          ?.name || n}
                        :{" "}
                        {sets
                          .filter((x) => x.weight || x.reps)
                          .map((x) => x.weight + " kg × " + x.reps)
                          .join(", ")}
                      </small>
                    ))}
                  </div>
                  <button
                    className="icon-button"
                    onClick={() =>
                      setData((d) => ({
                        ...d,
                        sessions: d.sessions.filter((x) => x.id !== s.id),
                      }))
                    }
                  >
                    <Trash2 size={17} />
                  </button>
                </article>
              ))}
            {!data.sessions.length && (
              <p className="muted">Zatím bez záznamů.</p>
            )}
            <h2 className="subhead">Měření těla</h2>
            <div className="panel">
              <div className="form-grid">
                {(["weight", "fat", "muscle", "waist"] as const).map((k, i) => (
                  <label key={k}>
                    {["Hmotnost kg", "Tuk %", "Svaly %", "Pas cm"][i]}
                    <input
                      type="number"
                      step=".1"
                      value={m[k]}
                      onChange={(e) =>
                        setM((v) => ({ ...v, [k]: e.target.value }))
                      }
                    />
                  </label>
                ))}
              </div>
              <input
                className="field"
                placeholder="Poznámka"
                value={m.note}
                onChange={(e) => setM((v) => ({ ...v, note: e.target.value }))}
              />
              <button className="primary" onClick={saveM}>
                Uložit měření
              </button>
            </div>
            {[...data.measurements]
              .sort((a, b) => b.date.localeCompare(a.date))
              .map((x) => (
                <article className="history-card" key={x.id}>
                  <div>
                    <b>
                      {x.weight} kg · tuk {x.fat}% · svaly {x.muscle}%
                      {x.waist ? " · pas " + x.waist + " cm" : ""}
                    </b>
                    <small>
                      {fmt(x.date)}
                      {x.id === "baseline" ? " · výchozí report" : ""}
                    </small>
                    {x.note && <p>{x.note}</p>}
                  </div>
                  {x.id !== "baseline" && (
                    <button
                      className="icon-button"
                      onClick={() =>
                        setData((d) => ({
                          ...d,
                          measurements: d.measurements.filter(
                            (y) => y.id !== x.id,
                          ),
                        }))
                      }
                    >
                      <Trash2 size={17} />
                    </button>
                  )}
                </article>
              ))}
          </section>
        )}
        {tab === "calendar" && (
          <section className="page-section">
            <p className="eyebrow">AKTIVITY A ZÁTĚŽ</p>
            <h1>Kalendář</h1>
            <div className="panel">
              <h2>Nová aktivita</h2>
              <div className="form-grid">
                <label>
                  Název
                  <input
                    value={ev.title}
                    onChange={(e) =>
                      setEv((v) => ({ ...v, title: e.target.value }))
                    }
                  />
                </label>
                <label>
                  Datum
                  <input
                    type="date"
                    value={ev.date}
                    onChange={(e) =>
                      setEv((v) => ({ ...v, date: e.target.value }))
                    }
                  />
                </label>
                <label>
                  Typ
                  <select
                    value={ev.kind}
                    onChange={(e) =>
                      setEv((v) => ({
                        ...v,
                        kind: e.target.value as CalendarEvent["kind"],
                      }))
                    }
                  >
                    <option value="table-tennis">Stolní tenis</option>
                    <option value="match">Zápas</option>
                    <option value="football">Fotbal</option>
                    <option value="dive">Potápění</option>
                    <option value="strength">Posilovna</option>
                    <option value="other">Jiné</option>
                  </select>
                </label>
                <label>
                  Trvání (min)
                  <input
                    type="number"
                    value={ev.durationMin}
                    onChange={(e) =>
                      setEv((v) => ({ ...v, durationMin: e.target.value }))
                    }
                  />
                </label>
                <label>
                  Intenzita
                  <select
                    value={ev.intensity}
                    onChange={(e) =>
                      setEv((v) => ({
                        ...v,
                        intensity: e.target.value as CalendarEvent["intensity"],
                      }))
                    }
                  >
                    <option value="low">Nízká</option>
                    <option value="moderate">Střední</option>
                    <option value="high">Vysoká</option>
                  </select>
                </label>
                <label>
                  Opakování
                  <select
                    value={ev.recurrence}
                    onChange={(e) =>
                      setEv((v) => ({
                        ...v,
                        recurrence: e.target
                          .value as CalendarEvent["recurrence"],
                      }))
                    }
                  >
                    <option value="none">Jednorázově</option>
                    <option value="weekly">Každý týden</option>
                    <option value="biweekly">Každé 2 týdny</option>
                  </select>
                </label>
              </div>
              <input
                className="field"
                placeholder="Poznámka (např. sezónní / mimo zimu)"
                value={ev.note}
                onChange={(e) => setEv((v) => ({ ...v, note: e.target.value }))}
              />
              <label className="check-label">
                <input
                  type="checkbox"
                  checked={!!ev.seasonal}
                  onChange={(e) =>
                    setEv((v) => ({ ...v, seasonal: e.target.checked }))
                  }
                />
                Sezónní aktivita (neplánovat v prosinci až únoru)
              </label>
              <button
                className="primary"
                onClick={async () => {
                  if (
                    !ev.title.trim() ||
                    !validDate(ev.date) ||
                    !Number.isFinite(Number(ev.durationMin)) ||
                    Number(ev.durationMin) <= 0
                  ) {
                    setToast("Vyplň název, platné datum a kladné trvání.");
                    return;
                  }
                  const saved = await storage.write((d) => ({
                    ...d,
                    events: [
                      ...d.events,
                      { ...ev, id: uid(), durationMin: Number(ev.durationMin) },
                    ],
                  }));
                  setEv((v) => ({ ...v, title: "", note: "" }));
                  if (!saved) return;
                  setToast("Aktivita přidána.");
                }}
              >
                Přidat aktivitu
              </button>
            </div>
            {data.events
              .flatMap((x) => {
                const base = new Date(x.date + "T12:00:00"),
                  out: { event: CalendarEvent; date: string }[] = [],
                  interval = x.recurrence === "biweekly" ? 14 : 7,
                  days = Math.floor(
                    (Date.parse(today() + "T00:00:00Z") -
                      Date.parse(x.date + "T00:00:00Z")) /
                      86400000,
                  ),
                  first =
                    x.recurrence === "none"
                      ? 0
                      : Math.max(0, Math.ceil((days - 14) / interval)),
                  last = x.recurrence === "none" ? 0 : first + 11;
                for (let i = first; i <= last; i++) {
                  const d = new Date(base);
                  d.setDate(d.getDate() + i * interval);
                  const ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
                  if (
                    (x.seasonal ??
                      String(x.note ?? "")
                        .toLowerCase()
                        .includes("mimo zimu")) &&
                    [11, 0, 1].includes(d.getMonth())
                  )
                    continue;
                  if (
                    ds >=
                    (() => {
                      const d = new Date();
                      d.setDate(d.getDate() - 14);
                      return (
                        d.getFullYear() +
                        "-" +
                        String(d.getMonth() + 1).padStart(2, "0") +
                        "-" +
                        String(d.getDate()).padStart(2, "0")
                      );
                    })()
                  )
                    out.push({ event: x, date: ds });
                }
                return out;
              })
              .sort((a, b) => a.date.localeCompare(b.date))
              .map(({ event: x, date }) => (
                <article className="history-card" key={x.id + date}>
                  <div>
                    <b>{x.title}</b>
                    <small>
                      {fmt(date)} ·{" "}
                      {x.durationMin > 0
                        ? x.durationMin + " min"
                        : "délka neuvedena"}{" "}
                      ·{" "}
                      {x.intensity === "high"
                        ? "vysoká"
                        : x.intensity === "moderate"
                          ? "střední"
                          : "nízká"}{" "}
                      zátěž
                      {x.recurrence !== "none"
                        ? " · " +
                          (x.recurrence === "weekly" ? "týdně" : "po 2 týdnech")
                        : ""}
                    </small>
                    {x.note && <p>{x.note}</p>}
                    <small className="status">
                      {(x.actualDates || []).includes(date)
                        ? "Absolvováno"
                        : "Plánováno"}
                    </small>
                  </div>
                  <button
                    className="text-button"
                    onClick={() =>
                      setData((d) => ({
                        ...d,
                        events: d.events.map((y) =>
                          y.id === x.id
                            ? {
                                ...y,
                                actualDates: (y.actualDates || []).includes(
                                  date,
                                )
                                  ? y.actualDates!.filter((z) => z !== date)
                                  : [...(y.actualDates || []), date],
                              }
                            : y,
                        ),
                      }))
                    }
                  >
                    {(x.actualDates || []).includes(date)
                      ? "Vrátit na plán"
                      : "Označit splněno"}
                  </button>
                  <button
                    className="icon-button"
                    onClick={() =>
                      setData((d) => ({
                        ...d,
                        events: d.events.filter((y) => y.id !== x.id),
                      }))
                    }
                  >
                    <Trash2 size={17} />
                  </button>
                </article>
              ))}
          </section>
        )}
        {tab === "health" && (
          <section className="page-section">
            <p className="eyebrow">ZDRAVOTNÍ STAV</p>
            <h1>Omezení a nemoc</h1>
            <div className="panel">
              <h2>Zaznamenat stav</h2>
              <div className="form-grid">
                <label>
                  Typ
                  <select
                    value={hs.kind}
                    onChange={(e) =>
                      setHs((v) => ({
                        ...v,
                        kind: e.target.value as HealthStatus["kind"],
                      }))
                    }
                  >
                    <option value="illness">Nemoc</option>
                    <option value="injury">Zranění</option>
                    <option value="limitation">Omezení</option>
                  </select>
                </label>
                <label>
                  Od data
                  <input
                    type="date"
                    value={hs.startDate}
                    onChange={(e) =>
                      setHs((v) => ({ ...v, startDate: e.target.value }))
                    }
                  />
                </label>
              </div>
              <input
                className="field"
                placeholder="Název / popis"
                value={hs.title}
                onChange={(e) =>
                  setHs((v) => ({ ...v, title: e.target.value }))
                }
              />
              <textarea
                className="field"
                placeholder="Příznaky, omezení, poznámky (bez diagnóz)"
                value={hs.details}
                onChange={(e) =>
                  setHs((v) => ({ ...v, details: e.target.value }))
                }
              />
              <button
                className="primary"
                onClick={async () => {
                  if (!hs.title.trim() || !validDate(hs.startDate)) {
                    setToast("Vyplň název a platné datum začátku.");
                    return;
                  }
                  const saved = await storage.write((d) => ({
                    ...d,
                    health: [...d.health, { ...hs, id: uid(), active: true }],
                  }));
                  setHs((v) => ({ ...v, title: "", details: "" }));
                  if (!saved) return;
                  setToast("Zdravotní záznam přidán.");
                }}
              >
                Uložit stav
              </button>
            </div>
            {data.health.map((x) => (
              <article className="history-card" key={x.id}>
                <div>
                  <b>{x.title}</b>
                  <small>
                    {x.kind === "illness"
                      ? "Nemoc"
                      : x.kind === "injury"
                        ? "Zranění"
                        : "Omezení"}{" "}
                    · od {fmt(x.startDate)} ·{" "}
                    {x.active ? "aktivní" : "uzavřeno"}
                  </small>
                  <p>{x.details}</p>
                </div>
                <button
                  className="icon-button"
                  onClick={() => {
                    if (x.active && x.startDate > today()) {
                      setToast(
                        "Záznam s budoucím datem začátku zatím nelze uzavřít.",
                      );
                      return;
                    }
                    setData((d) => ({
                      ...d,
                      health: d.health.map((y) =>
                        y.id === x.id
                          ? {
                              ...y,
                              active: !y.active,
                              endDate: !y.active ? undefined : today(),
                            }
                          : y,
                      ),
                    }));
                  }}
                >
                  {x.active ? "Uzavřít" : "Obnovit"}
                </button>
              </article>
            ))}
            <p className="muted">
              Záznam pomáhá plánování, není zdravotní diagnózou ani potvrzením
              způsobilosti k potápění.
            </p>
          </section>
        )}
        {tab === "nutrition" && (
          <section className="page-section">
            <p className="eyebrow">PŘÍJEM A VÝDEJ</p>
            <h1>Výživa</h1>
            <div className="panel">
              <h2>Denní souhrn</h2>
              <div className="form-grid">
                <label>
                  Datum
                  <input
                    type="date"
                    value={nd.date}
                    onChange={(e) =>
                      setNd((v) => ({ ...v, date: e.target.value }))
                    }
                  />
                </label>
                <label>
                  Příjem kcal
                  <input
                    type="number"
                    value={nd.intakeKcal}
                    onChange={(e) =>
                      setNd((v) => ({ ...v, intakeKcal: e.target.value }))
                    }
                  />
                </label>
                <label>
                  Výdej kcal
                  <input
                    type="number"
                    value={nd.expenditureKcal}
                    onChange={(e) =>
                      setNd((v) => ({ ...v, expenditureKcal: e.target.value }))
                    }
                  />
                </label>
                <label>
                  Bílkoviny g
                  <input
                    type="number"
                    value={nd.proteinG}
                    onChange={(e) =>
                      setNd((v) => ({ ...v, proteinG: e.target.value }))
                    }
                  />
                </label>
                <label>
                  Sacharidy g
                  <input
                    type="number"
                    value={nd.carbsG}
                    onChange={(e) =>
                      setNd((v) => ({ ...v, carbsG: e.target.value }))
                    }
                  />
                </label>
                <label>
                  Tuky g
                  <input
                    type="number"
                    value={nd.fatG}
                    onChange={(e) =>
                      setNd((v) => ({ ...v, fatG: e.target.value }))
                    }
                  />
                </label>
              </div>
              <input
                className="field"
                placeholder="Zdroj / poznámka (např. Kalorické tabulky)"
                value={nd.note}
                onChange={(e) => setNd((v) => ({ ...v, note: e.target.value }))}
              />
              <button
                className="primary"
                onClick={async () => {
                  const fields = [
                    nd.intakeKcal,
                    nd.expenditureKcal,
                    nd.proteinG,
                    nd.carbsG,
                    nd.fatG,
                  ];
                  if (
                    !validDate(nd.date) ||
                    fields.some(
                      (v) =>
                        v.trim() !== "" &&
                        (!Number.isFinite(Number(v)) || Number(v) < 0),
                    )
                  ) {
                    setToast(
                      "Zkontroluj datum a nezáporné číselné hodnoty výživy.",
                    );
                    return;
                  }
                  if (fields.every((v) => v.trim() === "")) {
                    setToast("Vyplň alespoň jednu hodnotu výživy.");
                    return;
                  }
                  const saved = await storage.write((d) => {
                    const entry = {
                      id:
                        d.nutrition.find((x) => x.date === nd.date)?.id ||
                        uid(),
                      date: nd.date,
                      intakeKcal: nd.intakeKcal.trim()
                        ? Number(nd.intakeKcal)
                        : undefined,
                      expenditureKcal: nd.expenditureKcal.trim()
                        ? Number(nd.expenditureKcal)
                        : undefined,
                      proteinG: nd.proteinG.trim()
                        ? Number(nd.proteinG)
                        : undefined,
                      carbsG: nd.carbsG.trim() ? Number(nd.carbsG) : undefined,
                      fatG: nd.fatG.trim() ? Number(nd.fatG) : undefined,
                      note: nd.note,
                    };
                    return {
                      ...d,
                      nutrition: [
                        ...d.nutrition.filter((x) => x.date !== nd.date),
                        entry,
                      ],
                    };
                  });
                  if (!saved) return;
                  setToast("Výživa uložena.");
                }}
              >
                Uložit den
              </button>
            </div>
            {[...data.nutrition]
              .sort((a, b) => b.date.localeCompare(a.date))
              .map((x) => (
                <article className="history-card" key={x.id}>
                  <div>
                    <b>
                      {fmt(x.date)} · {x.intakeKcal ?? "—"} kcal příjem
                    </b>
                    <small>
                      Výdej {x.expenditureKcal ?? "—"} kcal · B{" "}
                      {x.proteinG ?? "—"} g · S {x.carbsG ?? "—"} g · T{" "}
                      {x.fatG ?? "—"} g
                    </small>
                    {x.note && <p>{x.note}</p>}
                  </div>
                  <button
                    className="icon-button"
                    onClick={() =>
                      setData((d) => ({
                        ...d,
                        nutrition: d.nutrition.filter((y) => y.id !== x.id),
                      }))
                    }
                  >
                    <Trash2 size={17} />
                  </button>
                </article>
              ))}
          </section>
        )}
        {tab === "settings" && (
          <section className="page-section">
            <p className="eyebrow">PREFERENCE A DATA</p>
            <h1>Nastavení</h1>
            <div className="setting-row">
              <div>
                <strong>Ukládání</strong>
                <p>Lokálně v tomto prohlížeči a zařízení.</p>
              </div>
              <span className="status">
                {storage.issue ? "Vyžaduje pozornost" : "Aktivní"}
              </span>
            </div>
            <div className="panel backup">
              <h2>Záloha dat</h2>
              <p className="muted">
                Exportuj JSON mimo zařízení. Import přepíše aktuální data.
              </p>
              <button className="primary" onClick={backup}>
                <Download size={17} /> Exportovat zálohu
              </button>
              <label className="secondary file-button">
                <Upload size={17} /> Importovat zálohu
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file) void restore(() => file.text());
                  }}
                />
              </label>
            </div>
            {storage.recoveryAvailable && (
              <div className="panel backup">
                <h2>Stav před poslední obnovou</h2>
                <button
                  className="secondary"
                  onClick={() => void restore(storage.getRecovery)}
                >
                  Obnovit předchozí stav
                </button>
                <button
                  className="secondary"
                  onClick={() => {
                    const raw = storage.getRecovery();
                    if (raw !== null)
                      downloadBackup(raw, "fitko-obnova-predchozi.json");
                  }}
                >
                  Stáhnout předchozí stav
                </button>
              </div>
            )}
            {(storage.raw !== null || storage.legacyDraftRaw) && (
              <button
                className="secondary"
                onClick={() =>
                  downloadBackup(
                    storage.raw ?? storage.legacyDraftRaw ?? "",
                    "fitko-obnova-puvodni.json",
                  )
                }
              >
                Stáhnout původní místní data
              </button>
            )}
            <div className="setting-row">
              <div>
                <strong>AI trenér</strong>
                <p>Zatím bez API. Data lze exportovat a probrat v ChatGPT.</p>
              </div>
              <span className="muted">Později</span>
            </div>
            <button
              className="secondary"
              onClick={() => {
                if (
                  confirm("Obnovit výchozí plány a smazat uložené záznamy?")
                ) {
                  void storage
                    .write(() => initial, true)
                    .then((saved) => {
                      if (saved)
                        setToast(
                          "Výchozí data obnovena. Předchozí stav je dostupný v Nastavení.",
                        );
                    });
                }
              }}
            >
              Obnovit výchozí data
            </button>
          </section>
        )}
        {toast && (
          <div className="toast" role="status">
            {toast}
            <button onClick={() => setToast("")}>×</button>
          </div>
        )}
      </main>
      <nav className="bottom-nav">
        {(
          [
            { id: "today", label: "Dnes", icon: Activity },
            { id: "plan", label: "Trénink", icon: CalendarDays },
            { id: "history", label: "Historie", icon: History },
            { id: "calendar", label: "Kalendář", icon: CalendarDays },
            { id: "health", label: "Zdraví", icon: Check },
            { id: "nutrition", label: "Výživa", icon: Activity },
            { id: "settings", label: "Nastavení", icon: Settings },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            className={tab === id ? "nav-item active" : "nav-item"}
            onClick={() => setTab(id)}
          >
            <Icon size={20} />
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
