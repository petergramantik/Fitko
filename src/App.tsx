import { useState } from "react";
import { More, Navigation, type Tab } from "./components/Navigation";
import { ExerciseGuide } from "./components/ExerciseGuide";
import { exerciseDatabase } from "./data/exercises";
import { initial } from "./data/initial";
import type { CalendarEvent, Data, HealthStatus, SetLog } from "./domain/data";
import { fmt, today, uid } from "./domain/date";
import { downloadBackup, useLocalData } from "./storage/useLocalData";
import { validateData, validDate } from "./dataValidation.js";
import {
  Dumbbell,
  Check,
  Download,
  Upload,
  Trash2,
  ChevronRight,
} from "lucide-react";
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
  const [tab, setTab] = useState<Tab>("today"),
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
        : "Dnes bez naplánované aktivity";
  const dayDetail = plannedToday.length
    ? "Dnes: " + plannedToday.map((x) => x.event.title).join(" · ")
    : nextEvent
      ? "Další: " + nextEvent.event.title + " · " + fmt(nextEvent.date)
      : "Přidej aktivitu do kalendáře nebo vyber trénink.";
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
                              aria-label={"Váha, série " + (i + 1)}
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
                              aria-label={"Opakování, série " + (i + 1)}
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
                  aria-label="Poznámka k tréninku"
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
                      <h2>Vyber silový trénink</h2>
                    </div>
                    <span className="icon-tile">
                      <Dumbbell />
                    </span>
                  </div>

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
                      <ExerciseGuide name={e.name} />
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
                          .map((x) => x.weight + " kg × " + x.reps)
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
                aria-label="Poznámka (např. sezónní / mimo zimu)"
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
                    aria-label="Smazat záznam"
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
              {Object.values(exerciseDatabase).map((exercise) => (
                <details key={exercise.id} className="exercise-guide">
                  <summary>
                    <span>{exercise.name}</span>
                  </summary>
                  <p className="muted">{exercise.equipment}</p>
                  <ExerciseGuide name={exercise.name} />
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
