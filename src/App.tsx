import {useAppConfirm} from "./components/AppDialog";
import {openSetRecovery,beginOpenSet,getActiveOpenSet,listOpenSetWorkouts,listOpenSetLibraries,listOpenSetExecutions} from "./domain/opensetStore";
import {addDaily} from "./domain/dailyTraining";
import {localized,loadCatalog} from "./domain/opensetCatalog";
import {executionOccurrences,projectNative,workoutKind} from "./domain/opensetActivity";
import { HealthPage } from "./features/health/HealthPage";
import { ExerciseLibrary } from "./features/library/ExerciseLibrary";
import { useEffect, useRef, useState } from "react";
import { consumeLocalBack } from "./domain/useBackStep";
import { Dashboard } from "./features/today/Dashboard";
import { ProgressPage } from "./features/progress/ProgressPage";
import { NutritionPage } from "./features/nutrition/NutritionPage";
import { CalendarPage } from "./features/calendar/CalendarPage";
import {
  projectCalendar,
  type Occurrence,
} from "./domain/calendar";
import { useToday } from "./domain/useToday";
import { More, Navigation, type Tab } from "./components/Navigation";
import { AppUpdateNotice } from "./components/AppUpdateNotice";
import { PlanPage } from "./features/training/PlanPage";
import { addDays } from "./domain/date";
import { LocalCoach } from "./features/coach/LocalCoach";
import { LocalSettings } from "./features/settings/LocalSettings";
import { useLocalData } from "./storage/useLocalData";
import { Dumbbell,Bell,Plus } from "lucide-react";
import type {SessionChoice} from "./domain/dashboardModel";
import { EquipmentPage } from "./features/equipment/EquipmentPage";
import { currentHealth } from "./engine/currentHealth";
import {nearDive} from "./engine/diveSpacing";
export default function App() {
 const confirmAction=useAppConfirm();
  const storage = useLocalData();
  const { data } = storage;
  const [interruptedRestore,setInterruptedRestore]=useState(false);
  useEffect(()=>{let alive=true;const refresh=()=>void openSetRecovery().then(v=>{if(alive)setInterruptedRestore(!!v);}).catch(()=>{});refresh();window.addEventListener('fitko-openset-changed',refresh);window.addEventListener('focus',refresh);return()=>{alive=false;window.removeEventListener('fitko-openset-changed',refresh);window.removeEventListener('focus',refresh);};},[]);
  const [activity,setActivity]=useState<Occurrence>();
  const [screen,setTab]=useState<Tab>("today"),[toast,setToast]=useState("");
  const tab=screen;const [quick,setQuick]=useState(false);const labels:Record<Tab,string>={today:"Dnes",plan:"Trénink",calendar:"Kalendář",history:"Progres",more:"Více",activity:"Aktivita",health:"Zdraví",nutrition:"Výživa",library:"Knihovna",equipment:"Vybavení",coach:"Trenér",settings:"Nastavení"};
  const date=useToday(),health=currentHealth(data,date);
  const resumeLocal=()=>navigate("plan");
  async function openLocal(id:string,entry?:Occurrence,choice?:SessionChoice){
    const p=(await listOpenSetWorkouts()).find(x=>x.id===id);if(!p)throw Error("Trénink není dostupný.");
    if(choice&&choice.token!==p.token)throw Error("Trénink se změnil, znovu zvol varianty.");
    const active=await getActiveOpenSet();
    if(active){if(active.planId===id&&(!entry||active.calendarOccurrence?.eventId===entry.event?.id&&active.calendarOccurrence?.originalDate===entry.originalDate)&&!choice){resumeLocal();return;}throw Error("Nejprve dokonči nebo zruš rozpracovaný trénink.");}
    const warning=health.ill?"Při nemoci se trénink nedoporučuje. Při horečce, bolesti na hrudi nebo dušnosti necvič.":health.areas.size?"Aktivní zdravotní omezení: vynech bolestivé pohyby.":nearDive(projectCalendar(data.events,data.sessions,addDays(date,-1),addDays(date,1)),date)?"Blízký ponor: intenzivní trénink se nedoporučuje.":undefined;
    if(warning&&!await confirmAction(warning+" Přesto otevřít plán?",{title:"Zdravotní upozornění",accept:"Přesto otevřít"}))return;
    const exerciseChoice=choice&&Object.keys(choice.variants).length?choice:undefined;
    if(exerciseChoice&&(health.ill||health.areas.size))throw Error("Při zdravotním omezení není automatická nabídka variant dostupná.");
    const c=await loadCatalog(),libs=[c.library,...await listOpenSetLibraries()];
    const library=libs.find(l=>l.id===p.document.library?.id&&l.version===p.document.library?.version);
    if(!library)throw Error("Knihovna tréninku není dostupná.");
    const expectedRaw=localStorage.getItem("fitko-data-v1");
    // Only allow automation when the current UI data matches the persisted data.
    const safeAuto=!!data.coachAuto&&!storage.issue&&storage.matchesPersisted(expectedRaw);
    const opened=await beginOpenSet(p,library,entry?.event?{eventId:entry.event.id,originalDate:entry.originalDate}:undefined,safeAuto&&!exerciseChoice&&choice?.autoPrepareMs===undefined?{data,date,expectedRaw}:undefined,exerciseChoice?{base:c.library,variants:exerciseChoice.variants,equipment:data.equipment}:undefined,choice?.recommendation,choice?.autoPrepareMs);
    if(!choice&&JSON.stringify(opened.workout)!==JSON.stringify(p.document))setToast("Automatická progrese navrhla zátěž pro tento trénink. Do plánu se uloží až po dokončení.");
    resumeLocal();
  }
  const startLocal=async(id:string,choice?:SessionChoice)=>{try{await openLocal(id,undefined,choice);}catch(e){setToast(e instanceof Error?e.message:"Trénink nelze otevřít.");}};
  const startNative=async(entry:Occurrence,choice?:SessionChoice)=>{try{
    const latest=projectNative(data,executionOccurrences(await listOpenSetExecutions()),date,date).find(e=>e.id===entry.id&&["planned","confirmed"].includes(e.status));
    if(!latest?.event?.openSetWorkoutId)throw Error("Naplánovaný trénink již není dostupný.");
    await openLocal(latest.event.openSetWorkoutId,latest,choice);
  }catch(e){setToast(e instanceof Error?e.message:"Trénink nelze otevřít.");}};
  async function addOnToday(id:string){
    try{
      const [plans,runs,catalog,libs]=await Promise.all([listOpenSetWorkouts(),listOpenSetExecutions(),loadCatalog(),listOpenSetLibraries()]);
      const p=plans.find(p=>p.id===id);if(!p)throw Error("Trénink již není dostupný.");
      const native=executionOccurrences(runs),kind=workoutKind(p.document),library=[catalog.library,...libs].find(l=>l.id===p.document.library?.id&&l.version===p.document.library?.version);
      if(runs.some(r=>r.planId===id&&native.some(n=>n.openSetExecutionId===r.id&&n.date===date))){setToast("Tento trénink je dnes již absolvovaný.");return;}
      const saved=await storage.write(current=>addDaily(current,date,p,kind,localized(p.document.name??p.document.id),projectNative(current,native,date,date,true),plans,q=>workoutKind(q.document),crypto.randomUUID(),library));
      if(saved)setToast("Trénink přidán na Dnes.");
    }catch(e){setToast(e instanceof Error?e.message:"Trénink nelze přidat.");}
  }
  const screenRef=useRef(screen);
  screenRef.current=screen;
  const activityRef=useRef(activity);
  activityRef.current=activity;
  const navKey=useRef(crypto.randomUUID());
  const applyScreen=(next:Tab,entry?:Occurrence)=>{
    screenRef.current=next;
    if(next==="activity"&&entry){activityRef.current=entry;setActivity(entry);}
    setTab(next);setQuick(false);window.scrollTo(0,0);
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
      const next:Tab="today";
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
    <div className="app-shell" onInvalidCapture={e=>{e.preventDefault();const field=e.target as HTMLInputElement;setToast(field.validationMessage||"Zkontroluj vyplněnou hodnotu.");field.focus();}}>
      <a href="#main" className="skip-link">
        Přeskočit na obsah
      </a>
      <header className="topbar">
        <div className="brand-mark">
          <Dumbbell size={20} />
        </div>
        <div>
          <div className="brand">Fitko · {labels[tab]}</div>
        </div>
        <div className="dash-header-actions"><button className="icon-button" aria-label="Denní stav a upozornění" onClick={()=>{navigate("today");requestAnimationFrame(()=>{const el=document.querySelector<HTMLDetailsElement>(".dash-status");if(el){el.open=true;el.scrollIntoView({block:"start"});}});}}><Bell size={20}/></button><button className="icon-button dash-add" aria-label="Rychlé přidání" aria-expanded={quick} onClick={()=>setQuick(v=>!v)}><Plus size={22}/></button></div>
      </header>
      <main id="main">
        <AppUpdateNotice />{quick&&<div className="panel dash-quick"><h2>Rychlé přidání</h2><button className="secondary" onClick={()=>navigate("plan")}>Trénink</button><button className="secondary" onClick={()=>navigate("history")}>Měření těla</button><button className="secondary" onClick={()=>navigate("calendar")}>Aktivita</button><button className="secondary" onClick={()=>navigate("health")}>Zdravotní záznam</button></div>}
        {interruptedRestore&&tab!=="settings"&&<aside className="panel" role="alert"><p>Předchozí úplná obnova mohla být přerušena. Zkontroluj stav dat, než budeš pokračovat.</p><button className="secondary" onClick={()=>navigate("settings")}>Zkontrolovat obnovu zálohy</button></aside>}
        {storage.issue && (
          <p className="panel" role="alert">
            {storage.issue}
          </p>
        )}
        {toast && (
          <div className="toast" role="status">
            {toast}
            <button aria-label="Zavřít oznámení" onClick={() => setToast("")}>
              ×
            </button>
          </div>
        )}
        {tab === "today" && (
          <Dashboard
            date={date}
            data={data}
            write={storage.write}
            openPlans={resumeLocal} startNative={startNative} startLocal={startLocal}
            openActivity={entry=>navigate("activity",entry)} openProgress={()=>navigate("history")} openHealth={()=>navigate("health")} openCalendar={()=>navigate("calendar")}
          />
        )}
        {tab === "plan" && <PlanPage startPlan={startLocal} addToday={addOnToday} onExit={()=>navigate("today")} data={data} date={date}/>}
        {tab === "history" && (
          <ProgressPage data={data} date={date} write={storage.write} onActivity={entry=>navigate("activity",entry)} />
        )}
        {tab === "activity" && activity && <CalendarPage key={activity.id} data={data} date={date} write={storage.write} startNative={startNative} initialOccurrence={activity} onBack={()=>navigate(activity.date<date?"history":"today")}/>}
        {tab === "calendar" && (
          <CalendarPage
            data={data}
            date={date}
            write={storage.write}
            startNative={startNative}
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
        {tab === "coach" && <LocalCoach data={data} date={date} write={storage.write}/>}
        {tab === "settings" && <LocalSettings storage={storage} date={date}/>}

      </main>
      <Navigation tab={tab} navigate={navigate} />
    </div>
  );
}
