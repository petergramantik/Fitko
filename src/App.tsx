import { HealthPage } from "./features/health/HealthPage";
import { SettingsPage } from "./features/settings/SettingsPage";
import { ExerciseLibrary } from "./features/library/ExerciseLibrary";
import { useState } from "react";
import { Dashboard } from "./features/today/Dashboard";
import { ProgressPage } from "./features/progress/ProgressPage";
import { NutritionPage } from "./features/nutrition/NutritionPage";
import { CalendarPage } from "./features/calendar/CalendarPage";
import { occurrenceId, projectCalendar } from "./domain/calendar";
import { useToday } from "./domain/useToday";
import { More, Navigation, type Tab } from "./components/Navigation";
import { ActiveWorkout } from "./features/training/ActiveWorkout";
import { confirmed, entered } from "./domain/training";
import { PlanPage } from "./features/training/PlanPage";
import type { Data } from "./domain/data";
import { today, uid } from "./domain/date";
import { useLocalData } from "./storage/useLocalData";
import { Dumbbell } from "lucide-react";
export default function App() {
  const storage = useLocalData();
  const { data } = storage;
  const draft = data.draft;
  const editDraft = (
    update: (current: NonNullable<Data["draft"]>) => NonNullable<Data["draft"]>,
  ) =>
    storage.write((d) => {
      if (!d.draft || d.draft.id !== draft?.id) return d;
      const next = update(d.draft);
      return next === d.draft ? d : { ...d, draft: next };
    });
  const [screen, setTab] = useState<Tab>(draft ? "workout" : "today"),
    [toast, setToast] = useState("");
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
          <ProgressPage data={data} date={date} write={storage.write} />
        )}
        {tab === "calendar" && (
          <CalendarPage data={data} date={date} write={storage.write} />
        )}
        {tab === "health" && (
          <HealthPage storage={storage} date={date} setToast={setToast} />
        )}
        {tab === "nutrition" && (
          <NutritionPage data={data} date={date} write={storage.write} />
        )}
        {tab === "more" && <More navigate={navigate} />}
        {tab === "library" && <ExerciseLibrary />}
        {tab === "settings" && (
          <SettingsPage storage={storage} date={date} setToast={setToast} />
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
