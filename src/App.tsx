import {activeRun,beginRun,getPackage,listRuns,pendingFullRestore} from "./domain/fitkoV2Store";
import {portableOccurrences,projectWithPortable} from "./domain/fitkoActivity";
import type {Manifest} from "./domain/fitkoV2";
import { isReset, resetLightDay } from "./data/ttReset";
import { HealthPage } from "./features/health/HealthPage";
import { SettingsPage } from "./features/settings/SettingsPage";
import { ExerciseLibrary } from "./features/library/ExerciseLibrary";
import { useEffect, useRef, useState } from "react";
import { consumeLocalBack } from "./domain/useBackStep";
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
import { AppUpdateNotice } from "./components/AppUpdateNotice";
import { ActiveWorkout } from "./features/training/ActiveWorkout";
import {
  archiveModelPlan,
  confirmed,
  entered,
  draftMinutes,
} from "./domain/training";
import { exerciseGuideId } from "./data/exercises";
import { PlanPage } from "./features/training/PlanPage";
import { TimedPlans } from "./features/training/TimedPlans";
import { TimedWorkout } from "./features/training/TimedWorkout";
import {
  allowsMobility,
  timedPlans,
} from "./data/timedRoutines";
import type { Data, TimedDraft } from "./domain/data";
import { addDays, today, uid } from "./domain/date";
import { pauseTimedDraft, recordedTimedSession } from "./domain/timed";
import { useLocalData } from "./storage/useLocalData";
import { Dumbbell } from "lucide-react";
import { EquipmentPage } from "./features/equipment/EquipmentPage";
import { CoachPage } from "./features/coach/CoachPage";
import { currentHealth } from "./engine/currentHealth";
import { timedReadiness } from "./engine/timedReadiness";
import {
  automaticWeeklyProgress,
  nearDive,
  prepareWorkout,
} from "./engine/weekly";
export default function App() {
  const storage = useLocalData();
  const { data } = storage;
  const [interruptedRestore,setInterruptedRestore]=useState(false);
  useEffect(()=>{let alive=true;const refresh=()=>void pendingFullRestore().then(v=>{if(alive)setInterruptedRestore(v);}).catch(()=>{});refresh();window.addEventListener('fitko-portable-changed',refresh);window.addEventListener('focus',refresh);return()=>{alive=false;window.removeEventListener('fitko-portable-changed',refresh);window.removeEventListener('focus',refresh);};},[]);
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
  const timedDraft = data.timedDraft;
  const editDraft = (
    update: (current: NonNullable<Data["draft"]>) => NonNullable<Data["draft"]>,
  ) =>
    storage.write((d) => {
      if (!d.draft || d.draft.id !== draft?.id) return d;
      const next = update(d.draft);
      return next === d.draft ? d : { ...d, draft: next };
    });
  const [activity,setActivity]=useState<Occurrence>();
  const [portableLaunch,setPortableLaunch]=useState(0);
  const [screen, setTab] = useState<Tab>(
      setupCode
        ? "settings"
        : draft
          ? "workout"
          : timedDraft
            ? "timed"
            : "today",
    ),
    [toast, setToast] = useState("");
  const tab =
    (screen === "workout" && !draft) || (screen === "timed" && !timedDraft)
      ? "plan"
      : screen;
  const date = useToday();
  const health = currentHealth(data, date);
  const time = new Date().toTimeString().slice(0, 5);
  const timed = timedReadiness(data, date, time);
  const remainingMoves = timedDraft?.steps.slice(timedDraft.stepIndex);
  const blockedTimed =
    timedDraft &&
    (timed.ill
      ? "Při nemoci se doporučuje odpočinek; při horečce, bolesti na hrudi nebo dušnosti necvič."
      : timedDraft.kind === "hiit"
        ? timed.hiitBlock(
            (remainingMoves ?? []).reduce(
              (sum, step) => sum + step.seconds,
              0,
            ) / 60,
          )
        : remainingMoves?.some((step) => !allowsMobility(step, timed.areas))
          ? "Aktuální zdravotní omezení: zvaž vynechání zatěžujících pohybů."
          : undefined);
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
  const startPortable=async(entry:Occurrence)=>{try{
    if(draft||timedDraft){setToast("Nejprve dokonči rozpracovaný trénink.");navigate(draft?"workout":"timed");return;}
    if(await activeRun()){setPortableLaunch(n=>n+1);navigate("plan");return;}
    const entries=projectWithPortable(data,portableOccurrences(await listRuns()),date,date);const latest=entries.find(e=>e.id===entry.id&&["planned","confirmed"].includes(e.status));
    const ref=latest?.event?.portablePlan;if(!ref||!latest?.event)throw Error("Naplánovaný trénink již není dostupný.");
    const p=await getPackage(ref.packageId);if(!p||p.archived||!p.manifest.plan.variants.some((v:Manifest)=>v.id===ref.variantId))throw Error("Přenosný plán nebo jeho varianta byly odstraněny.");
    if(health.ill||health.areas.size){if(!confirm("Aktivní zdravotní omezení: zvaž úpravu nebo odpočinek. Přesto otevřít plán?"))return;}
    await beginRun(p,ref.variantId,{eventId:latest.event.id,originalDate:latest.originalDate});setPortableLaunch(n=>n+1);navigate("plan");
  }catch(e){setToast(e instanceof Error?e.message:"Přenosný plán nelze otevřít.");}};
  const startLocal=async(packageId:string,variantId:string)=>{try{
    if(await activeRun()){setToast("Máš rozpracovaný trénink. Pokračuj v něm nebo jej výslovně zruš.");setPortableLaunch(n=>n+1);navigate("plan");return;}
    const p=await getPackage(packageId);if(!p||p.archived||!p.manifest.plan.variants.some((v:Manifest)=>v.id===variantId))throw Error("Vybraný plán nebo varianta není dostupná.");
    const warning=health.ill?"Při nemoci se trénink nedoporučuje. Při horečce, bolesti na hrudi nebo dušnosti necvič.":health.areas.size?"Aktivní zdravotní omezení: vynech bolestivé pohyby.":nearDive(projectCalendar(data.events,data.sessions,addDays(date,-1),addDays(date,1)),date)?"Blízký ponor: intenzivní trénink se nedoporučuje.":undefined;
    if(warning&&!confirm(warning+" Přesto otevřít plán?"))return;
    await beginRun(p,variantId);setPortableLaunch(n=>n+1);navigate("plan");
  }catch(e){setToast(e instanceof Error?e.message:"Plán nelze otevřít.");}};
  const start = async (id: string, entry?: Occurrence) => {
    try{if(await activeRun()){setToast("Máš rozpracovaný přenosný trénink.");setPortableLaunch(n=>n+1);navigate("plan");return;}}catch{setToast("Přenosné úložiště nelze ověřit.");}
    if (health.ill && !confirm("Při nemoci se trénink nedoporučuje. Při horečce, bolesti na hrudi nebo dušnosti necvič. Přesto otevřít plán?")) return;
    if (timedDraft) {
      setToast("Máš rozpracovaný nárazový trénink.");
      navigate("timed");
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
    const upcoming = projectCalendar(data.events, data.sessions, addDays(date, -3), addDays(date, 2));
    if (nearDive(upcoming, date, entry?.time, entry?.plannedDurationMin) && !confirm("Blízký ponor: intenzivní trénink se nedoporučuje. Přesto otevřít plán?")) return;
    if (health.areas.size && !confirm("Aktivní zdravotní omezení: zvaž úpravu nebo vynechání zatěžujících cviků. Přesto otevřít plán?")) return;
    const saved = await storage.write((d) => {
      const latestPlan = d.workouts.find((w) => w.id === id);
      if (
        d.draft ||
        d.timedDraft ||
        latestPlan?.archived ||
        !latestPlan?.exercises.length
      )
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
      const prepared = prepareWorkout(latestPlan, d, date);
      const snapshot = prepared.exercises.length ? prepared : latestPlan;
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
  const editTimed = (update: (draft: TimedDraft) => TimedDraft) =>
    storage.write((current) => {
      if (!current.timedDraft || current.timedDraft.id !== timedDraft?.id)
        return current;
      const next = update(current.timedDraft);
      return next === current.timedDraft
        ? current
        : { ...current, timedDraft: next };
    });
  const startTimed = async (planId: string) => {
    try{if(await activeRun()){setToast("Máš rozpracovaný přenosný trénink.");setPortableLaunch(n=>n+1);navigate("plan");return;}}catch{setToast("Přenosné úložiště nelze ověřit.");}
    if (data.draft) {
      setToast("Nejprve dokonči rozpracovaný silový trénink.");
      navigate("workout");
      return;
    }
    if (timedDraft?.planId === planId) {
      navigate("timed");
      return;
    }
    const selected = timedPlans(data).find(p => p.id === planId && !p.archived);
    if (!selected) {setToast("Vybraný trénink nebyl nalezen.");return;}
    // Never open a different saved draft as if it were the selected plan.
    // Replace only after explicit consent, and only in the same successful write.
    if (timedDraft && !confirm("Máš rozpracovaný trénink „"+(timedDraft.name??"časovaný trénink")+"“. Chceš jej zrušit bez uložení a otevřít „"+selected.name+"“?")) {
      setToast("Rozpracovaný trénink zůstává uložený. Pokračovat můžeš z Tréninku.");
      return;
    }
    const caution = health.ill ? "Při nemoci se trénink nedoporučuje. Při horečce, bolesti na hrudi nebo dušnosti necvič." : health.areas.size ? "Aktivní zdravotní omezení: vynech bolestivé pohyby." : selected?.kind === "hiit" ? timed.hiitBlock(selected.steps.reduce((n,s)=>n+s.seconds,0)/60) : undefined;
    const resetCaution = isReset(planId) && !planId.endsWith("-light") && (resetLightDay(data,date) || (planId.includes("-foot") && ![1,4,6].includes(new Date(date+"T12:00:00").getDay()))) ? "Dnes se doporučuje lehká varianta kvůli regeneraci." : undefined;
    if ((caution || resetCaution) && !confirm([caution,resetCaution,"Přesto otevřít trénink?"].filter(Boolean).join("\n"))) return;
    let message = "Trénink se nepodařilo připravit.";
    const saved = await storage.write((current) => {
      if (current.draft || JSON.stringify(current.timedDraft??null)!==JSON.stringify(timedDraft??null)) return current;
      const day = today();
      const plan = timedPlans(current).find(
        (item) => item.id === planId && !item.archived,
      );
      if (!plan) return current;
      const { kind } = plan;
      const steps = plan.steps;
      if (!steps.some((step) => step.phase === "work")) {
        message = "Plán nemá žádný pracovní úsek.";
        return current;
      }
      return {
        ...current,
        timedDraft: {
          id: uid(),
          date: day,
          kind,
          planId,
          name: plan.name,
          category:plan.category,
          group:plan.group,
          regular:plan.regular,
          steps: structuredClone(steps),
          stepIndex: 0,
          remainingMs: steps[0].seconds * 1000,
          elapsedMs: 0,
          completedIntervals: 0,
        },
      };
    });
    if (saved) navigate("timed");
    else setToast(message);
  };

  const finishTimed = async (rpe?: number, note?: string) => {
    if (
      !timedDraft ||
      (rpe !== undefined && (!Number.isInteger(rpe) || rpe < 0 || rpe > 10))
    )
      return;
    const saved = await storage.write((current) => {
      const active = current.timedDraft;
      if (
        !active ||
        active.id !== timedDraft.id ||
        active.stepIndex !== active.steps.length ||
        current.sessions.some((session) => session.id === active.id)
      )
        return current;
      const session = recordedTimedSession(active, rpe);
      return session
        ? {
            ...current,
            timedDraft: null,
            sessions: [...current.sessions, { ...session, note: note ?? session.note }],
          }
        : current;
    });
    if (saved) {
      navigate("history");
      setToast("Aktivita uložena.");
    } else
      setToast(
        "Aktivitu se nepodařilo uložit. Rozpracovaný trénink je dostupný v Tréninku.",
      );
  };
  const screenRef=useRef(screen);
  screenRef.current=screen;
  const activityRef=useRef(activity);
  activityRef.current=activity;
  const navKey=useRef(crypto.randomUUID());
  const applyScreen=(next:Tab,entry?:Occurrence)=>{
    if(screenRef.current==="timed"&&next!=="timed")void editTimed(current=>pauseTimedDraft(current,Date.now()));
    screenRef.current=next;
    if(next==="activity"&&entry){activityRef.current=entry;setActivity(entry);}
    setTab(next);window.scrollTo(0,0);
  };
  const navState=(next:Tab,entry?:Occurrence)=>({fitkoNav:navKey.current,screen:next,...(next==="activity"&&entry?{activity:entry}:{})});
  const navigate = (next: Tab,entry?:Occurrence) => {
    const target=entry??activityRef.current;
    if(screenRef.current!==next || next==="activity"&&entry?.id!==activityRef.current?.id)
      history.pushState(navState(next,target),"");
    applyScreen(next,target);
  };
  const onBackRef=useRef<(event:PopStateEvent)=>void>(()=>{});
  onBackRef.current=(event)=>{
    // A subview can consume Back without losing the underlying navigation entry.
    if(consumeLocalBack()){history.pushState(navState(screenRef.current,activityRef.current),"");return;}
    const state=event.state;
    if(state?.fitkoNav===navKey.current&&state.screen&& !state.anchor){
      const next:Tab=state.screen;
      applyScreen(next,state.activity);
    }else{
      // Keep one in-app entry above the launch boundary. Back at the root stays on Dnes.
      const next:Tab=screenRef.current==="timed"||screenRef.current==="workout"?"plan":"today";
      history.pushState(navState(next),"");applyScreen(next);
    }
  };
  useEffect(()=>{
    // StrictMode effect replay must not add another launch boundary.
    if(history.state?.fitkoNav!==navKey.current){
      history.replaceState({fitkoNav:navKey.current,anchor:true},"");
      history.pushState(navState(screenRef.current,activityRef.current),"");
    }
    const listener=(e:PopStateEvent)=>onBackRef.current(e);
    window.addEventListener("popstate",listener);
    return()=>window.removeEventListener("popstate",listener);
  },[]);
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
        <AppUpdateNotice />
        {interruptedRestore&&tab!=="settings"&&<aside className="panel" role="alert"><p>Předchozí úplná obnova mohla být přerušena. Zkontroluj stav dat, než budeš pokračovat.</p><button className="secondary" onClick={()=>navigate("settings")}>Zkontrolovat obnovu zálohy</button></aside>}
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
            resume={() => navigate(draft ? "workout" : "timed")}
            calendar={() => navigate("calendar")}
            openPlans={()=>{setPortableLaunch(n=>n+1);navigate("plan");}} startPortable={startPortable} startLocal={startLocal}
            startTimed={startTimed}
            openActivity={entry=>navigate("activity",entry)}
          />
        )}
        {tab === "workout" && draft && health.ill && <p className="panel guide-focus" role="status">Při nemoci se doporučuje odpočinek. Při horečce, bolesti na hrudi nebo dušnosti necvič.</p>}
        {tab === "workout" && draft && (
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
            write={storage.write} data={data} date={date} portableLaunch={portableLaunch} consumePortableLaunch={()=>setPortableLaunch(0)} onStartTimed={startTimed} onResume={()=>navigate(draft?"workout":"timed")}
            workouts={data.workouts}
            equipment={data.equipment ?? []}
            areas={health.areas}
            onStart={start}
            timedPlans={
              <TimedPlans
                data={data}
                write={storage.write}
                readiness={timed}
                draft={timedDraft}
                onStart={startTimed}
                onResume={() => navigate("timed")}
              />
            }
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
                  variantPicks: d.variantPicks?.filter((pick) => {
                    if (pick.planId !== plan.id) return true;
                    const before = original.exercises.find(
                      (exercise) => exercise.id === pick.position,
                    );
                    const after = plan.exercises.find(
                      (exercise) => exercise.id === pick.position,
                    );
                    return (
                      before &&
                      after &&
                      exerciseGuideId(before) === exerciseGuideId(after)
                    );
                  }),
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
        {tab === "timed" && timedDraft && (
          <TimedWorkout
            key={timedDraft.id}
            draft={timedDraft}
            blocked={blockedTimed || undefined}
            onEdit={editTimed}
            onSave={finishTimed}
            onDiscard={async () => {
              if (
                timedDraft.elapsedMs &&
                !confirm("Zavřít trénink bez uložení?")
              )
                return;
              if (
                await storage.write((current) =>
                  current.timedDraft?.id === timedDraft.id
                    ? { ...current, timedDraft: null }
                    : current,
                )
              )
                navigate("plan");
            }}
          />
        )}
        {tab === "history" && (
          <ProgressPage data={data} date={date} write={storage.write} onActivity={entry=>navigate("activity",entry)} />
        )}
        {tab === "activity" && activity && <CalendarPage key={activity.id} data={data} date={date} write={storage.write} start={start} startPortable={startPortable} initialOccurrence={activity} onBack={()=>navigate(activity.date<date?"history":"today")}/>}
        {tab === "calendar" && (
          <CalendarPage
            data={data}
            date={date}
            write={storage.write}
            start={start} startPortable={startPortable}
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
