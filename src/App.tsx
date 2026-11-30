import { HealthPage } from "./features/health/HealthPage";
import { SettingsPage } from "./features/settings/SettingsPage";
import { ExerciseLibrary } from "./features/library/ExerciseLibrary";
import { useEffect, useState } from "react";
import { Dashboard } from "./features/today/Dashboard";
import { ProgressPage } from "./features/progress/ProgressPage";
import { NutritionPage } from "./features/nutrition/NutritionPage";
import { CalendarPage } from "./features/calendar/CalendarPage";
import {
  occurrenceId,
  projectCalendar,
  type Occurrence,
} from "./domain/calendar";
import { useToday } from "./domain/useToday";
import { More, Navigation, type Tab } from "./components/Navigation";
import { ActiveWorkout } from "./features/training/ActiveWorkout";
import {
  archiveModelPlan,
  confirmed,
  entered,
  draftMinutes,
} from "./domain/training";
import { PlanPage } from "./features/training/PlanPage";
import type { Data } from "./domain/data";
import { addDays, today, uid } from "./domain/date";
import { useLocalData } from "./storage/useLocalData";
import { Dumbbell } from "lucide-react";
import { EquipmentPage } from "./features/equipment/EquipmentPage";
import { CoachPage } from "./features/coach/CoachPage";
import { currentHealth } from "./engine/currentHealth";
import {
  automaticWeeklyProgress,
  nearDive,
  prepareWorkout,
} from "./engine/weekly";
export default function App() {
  const storage = useLocalData();
  const { data } = storage;
  const [setupCode, setSetupCode] = useState(
    () => /^#setup=(.+)$/.exec(location.hash)?.[1],
  );
  useEffect(() => {
    if (setupCode && location.hash.startsWith("#setup=")) {
      const clean = new URL(location.href);
      clean.hash = "";
      if (clean.searchParams.get("setup") === "1")
        clean.searchParams.delete("setup");
      history.replaceState(history.state, "", clean);
    }
  }, [setupCode]);
  const draft = data.draft;
  const editDraft = (
    update: (current: NonNullable<Data["draft"]>) => NonNullable<Data["draft"]>,
  ) =>
    storage.write((d) => {
      if (!d.draft || d.draft.id !== draft?.id) return d;
      const next = update(d.draft);
      return next === d.draft ? d : { ...d, draft: next };
    });
  const [screen, setTab] = useState<Tab>(
      setupCode ? "settings" : draft ? "workout" : "today",
    ),
    [toast, setToast] = useState("");
  const tab = screen === "workout" && !draft ? "plan" : screen;
  const date = useToday();
  const health = currentHealth(data, date);
  useEffect(() => {
    if (automaticWeeklyProgress(data, date) !== data)
      void storage.write((current) => automaticWeeklyProgress(current, date));
  }, [data, date, storage.write]);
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
  const start = async (id: string, entry?: Occurrence) => {
    if (health.ill) {
      setToast("Při zaznamenané nemoci je silový trénink pozastavený.");
      return;
    }
    if (draft) {
      if (
        entry &&
        entry.id !==
          occurrenceId(
            draft.calendarOccurrence?.eventId ?? "",
            draft.calendarOccurrence?.originalDate ?? "",
          )
      )
        setToast("Nejprve dokonči rozpracovaný trénink.");
      navigate("workout");
      return;
    }
    const plan = data.workouts.find((w) => w.id === id);
    if (plan?.archived) {
      setToast("Modelový plán je v archivu.");
      return;
    }
    if (!plan?.exercises.length) {
      setToast("Plán nemá žádný cvik.");
      return;
    }
    if (!prepareWorkout(plan, data, date).exercises.length) {
      setToast(
        "Pro aktuální omezení nebo dostupné vybavení chybí vhodné cviky.",
      );
      return;
    }
    let blocked = "";
    const saved = await storage.write((d) => {
      const latestPlan = d.workouts.find((w) => w.id === id);
      if (d.draft || latestPlan?.archived || !latestPlan?.exercises.length)
        return d;
      const date = today();
      const candidates = projectCalendar(
        d.events,
        d.sessions,
        date,
        date,
      ).filter(
        (known) =>
          known.kind === "strength" &&
          known.event?.workoutId === id &&
          (known.status === "planned" || known.status === "confirmed"),
      );
      const linked = entry
        ? candidates.find((known) => known.id === entry.id)
        : candidates.length === 1
          ? candidates[0]
          : undefined;
      if (entry && !linked) return d;
      const upcoming = projectCalendar(
        d.events,
        d.sessions,
        addDays(date, -3),
        addDays(date, 2),
      );
      if (
        latestPlan.slot &&
        nearDive(upcoming, date, linked?.time, linked?.plannedDurationMin)
      ) {
        blocked = "Blízký ponor. Posilování přesuň mimo doporučený odstup.";
        return d;
      }
      const snapshot = prepareWorkout(latestPlan, d, date);
      if (!snapshot.exercises.length) {
        blocked =
          "Sestavu teď nelze zahájit. Zkontroluj zdravotní stav a vybavení.";
        return d;
      }
      return {
        ...d,
        draft: {
          id: uid(),
          date,
          startedAt: Date.now(),
          calendarOccurrence: linked?.event && {
            eventId: linked.event.id,
            originalDate: linked.originalDate,
          },
          workout: structuredClone(snapshot),
          logs: {},
          note: "",
        },
      };
    });
    if (saved) navigate("workout");
    else if (blocked) setToast(blocked);
    else if (entry)
      setToast("Aktivita se mezitím změnila. Zkontroluj kalendář.");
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
            durationMin: draft.durationMin ?? draftMinutes(draft, Date.now()),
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
        {tab === "workout" && draft && health.ill && (
          <section className="page-section">
            <h1>Trénink je pozastavený</h1>
            <p>
              V dnešním stavu je zaznamenaná nemoc. Rozpracované série máš
              uložené.
            </p>
            <button className="secondary" onClick={() => navigate("health")}>
              Otevřít zdraví
            </button>
            <button className="text-button" onClick={finish}>
              Uložit potvrzené série
            </button>
          </section>
        )}
        {tab === "workout" && draft && !health.ill && (
          <ActiveWorkout
            key={draft.id}
            draft={draft}
            sessions={data.sessions}
            equipment={data.equipment ?? []}
            restrictedAreas={health.areas}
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
            onArchive={async (id, archived) => {
              const saved = await storage.write((current) =>
                archiveModelPlan(current, id, archived),
              );
              if (saved)
                setToast(
                  archived
                    ? "Modelový plán je v archivu."
                    : "Modelový plán je zpět v Tréninku.",
                );
            }}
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
          <ProgressPage data={data} date={date} write={storage.write} />
        )}
        {tab === "calendar" && (
          <CalendarPage
            data={data}
            date={date}
            write={storage.write}
            start={start}
          />
        )}
        {tab === "health" && (
          <HealthPage storage={storage} date={date} setToast={setToast} />
        )}
        {tab === "nutrition" && (
          <NutritionPage data={data} date={date} write={storage.write} />
        )}
        {tab === "more" && <More navigate={navigate} />}
        {tab === "library" && <ExerciseLibrary />}
        {tab === "equipment" && (
          <EquipmentPage data={data} write={storage.write} />
        )}
        {tab === "coach" && (
          <CoachPage
            data={data}
            date={date}
            write={storage.write}
            start={start}
          />
        )}
        {tab === "settings" && (
          <SettingsPage
            storage={storage}
            date={date}
            setToast={setToast}
            setupCode={setupCode}
            onSetupDone={() => setSetupCode(undefined)}
          />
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
