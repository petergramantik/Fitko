import { useState } from "react";
import { Dashboard } from "./features/today/Dashboard";
import { CalendarPage } from "./features/calendar/CalendarPage";
import { occurrenceId, projectCalendar } from "./domain/calendar";
import { useToday } from "./domain/useToday";
import { More, Navigation, type Tab } from "./components/Navigation";
import { ExerciseGuide } from "./components/ExerciseGuide";
import { exerciseDatabase } from "./data/exercises";
import {
  ActiveWorkout,
  confirmed,
  describeSet,
  entered,
} from "./features/training/ActiveWorkout";
import { PlanPage } from "./features/training/PlanPage";
import { initial } from "./data/initial";
import type { Data, HealthStatus } from "./domain/data";
import { fmt, today, uid } from "./domain/date";
import { downloadBackup, useLocalData } from "./storage/useLocalData";
import { validateData, validDate } from "./dataValidation.js";
import { Dumbbell, Download, Upload, Trash2 } from "lucide-react";
export default function App() {
  const storage = useLocalData();
  const { data } = storage;
  const draft = data.draft;
  const setData = (update: (current: Data) => Data) => {
    void storage.write(update);
  };
  const editDraft = (
    update: (current: NonNullable<Data["draft"]>) => NonNullable<Data["draft"]>,
  ) =>
    storage.write((d) => {
      if (!d.draft || d.draft.id !== draft?.id) return d;
      const next = update(d.draft);
      return next === d.draft ? d : { ...d, draft: next };
    });
  const [screen, setTab] = useState<Tab>(draft ? "workout" : "today"),
    [toast, setToast] = useState(""),
    [m, setM] = useState({
      weight: "",
      fat: "",
      muscle: "",
      waist: "",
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
  const tab = screen === "workout" && !draft ? "plan" : screen;
  const date = useToday();
  const strengthOptions = draft
    ? projectCalendar(
        data.events,
        data.sessions,
        draft.date,
        draft.date,
      ).filter(
        (entry) =>
          entry.kind === "strength" &&
          entry.event &&
          !entry.session &&
          entry.status !== "cancelled",
      )
    : [];
  const start = async (id: string) => {
    if (draft) {
      navigate("workout");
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
    if (saved) navigate("workout");
  };
  const finish = async () => {
    if (!draft) return;
    const logs = Object.fromEntries(
      Object.entries(draft.logs)
        .map(([id, sets]) => [id, sets.filter(confirmed)] as const)
        .filter(([, sets]) => sets.length),
    );
    if (!Object.keys(logs).length) {
      setToast("Potvrď alespoň jednu sérii, nebo trénink zruš.");
      return;
    }
    if (
      Object.values(draft.logs).some((sets) =>
        sets.some((set) => entered(set) && !confirmed(set)),
      ) &&
      !confirm(
        "Některé série jsou rozepsané. Uložit trénink s potvrzenými sériemi?",
      )
    )
      return;
    const saved = await storage.write((d) => {
      if (d.draft !== draft) return d;
      const ref = draft.calendarOccurrence;
      if (ref) {
        const matches = projectCalendar(
          d.events,
          d.sessions,
          draft.date,
          draft.date,
        );
        if (
          !matches.some(
            (entry) =>
              entry.id === occurrenceId(ref.eventId, ref.originalDate) &&
              entry.kind === "strength" &&
              !entry.session &&
              entry.status !== "cancelled",
          )
        )
          return d;
      }
      return {
        ...d,
        draft: null,
        sessions: [
          ...d.sessions,
          {
            id: draft.id,
            workoutId: draft.workout.id,
            date: draft.date,
            logs,
            note: draft.note,
            workoutSnapshot: draft.workout,
            durationMin: draft.durationMin,
            rpe: draft.rpe,
            calendarOccurrence: draft.calendarOccurrence,
          },
        ],
      };
    });
    if (saved) {
      navigate("history");
      setToast("Trénink uložen.");
    } else
      setToast(
        "Trénink se nepodařilo uložit. Zkontroluj aktuální data a spojení s kalendářem.",
      );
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
  const navigate = (tab: Tab) => {
    setTab(tab);
    window.scrollTo(0, 0);
  };
  return (
    <div className="app-shell">
      <a href="#main" className="skip-link">
        Přeskočit na obsah
      </a>
      <header className="topbar">
        <div className="brand-mark">
          <Dumbbell size={20} />
        </div>
        <div>
          <div className="brand">Fitko</div>
        </div>
        <span className="local-pill">Data v zařízení</span>
      </header>
      <main id="main">
        {storage.issue && (
          <p className="panel" role="alert">
            {storage.issue}
          </p>
        )}
        {tab === "today" && (
          <Dashboard
            date={date}
            data={data}
            write={storage.write}
            start={start}
            resume={() => navigate("workout")}
            calendar={() => navigate("calendar")}
          />
        )}
        {tab === "workout" && draft && (
          <ActiveWorkout
            key={draft.id}
            draft={draft}
            sessions={data.sessions}
            strengthOptions={strengthOptions}
            onEdit={editDraft}
            onFinish={finish}
            onCancel={async () => {
              if (
                confirm("Zrušit rozpracovaný trénink?") &&
                (await storage.write((d) =>
                  d.draft === draft ? { ...d, draft: null } : d,
                ))
              )
                navigate("plan");
            }}
          />
        )}
        {tab === "plan" && (
          <PlanPage
            workouts={data.workouts}
            onStart={start}
            onSave={async (plan, original) => {
              const saved = await storage.write((d) => {
                if (!original) return { ...d, workouts: [...d.workouts, plan] };
                const latest = d.workouts.find(
                  (workout) => workout.id === original.id,
                );
                if (JSON.stringify(latest) !== JSON.stringify(original))
                  return d;
                return {
                  ...d,
                  workouts: d.workouts.map((workout) =>
                    workout.id === plan.id ? plan : workout,
                  ),
                };
              });
              if (saved) setToast("Plán uložen.");
              else if (original)
                setToast(
                  "Plán se nepodařilo uložit. Zkontroluj aktuální data.",
                );
              return saved;
            }}
          />
        )}
        {tab === "history" && (
          <section className="page-section">
            <p className="eyebrow">ZÁZNAMY A PROGRES</p>
            <h1>Progres</h1>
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
                          .map(describeSet)
                          .join(", ")}
                      </small>
                    ))}
                  </div>
                  <button
                    className="icon-button"
                    aria-label="Smazat záznam"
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
                aria-label="Poznámka"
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
                      aria-label="Smazat měření"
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
          <CalendarPage data={data} date={date} write={storage.write} />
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
                aria-label="Název / popis"
                placeholder="Název / popis"
                value={hs.title}
                onChange={(e) =>
                  setHs((v) => ({ ...v, title: e.target.value }))
                }
              />
              <textarea
                className="field"
                aria-label="Příznaky, omezení, poznámky (bez diagnóz)"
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
                aria-label="Zdroj / poznámka (např. Kalorické tabulky)"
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
                    aria-label="Smazat záznam"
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
        {tab === "more" && <More navigate={navigate} />}
        {tab === "library" && (
          <section className="page-section">
            <h1>Knihovna cviků</h1>
            <div className="panel">
              {Object.entries(exerciseDatabase).map(([id, exercise]) => (
                <details key={id} className="exercise-guide">
                  <summary>
                    <span>{exercise.name}</span>
                  </summary>
                  <p className="muted">{exercise.equipment}</p>
                  <ExerciseGuide exerciseId={id} />
                </details>
              ))}
            </div>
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
                  aria-label="Importovat zálohu"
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
            <button aria-label="Zavřít oznámení" onClick={() => setToast("")}>
              ×
            </button>
          </div>
        )}
      </main>
      <Navigation tab={tab} navigate={navigate} />
    </div>
  );
}
