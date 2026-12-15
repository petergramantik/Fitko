import {activeRun,beginRun,getPackage,listRuns,pendingFullRestore} from "./domain/fitkoV2Store";
import {portableOccurrences,projectWithPortable} from "./domain/fitkoActivity";
import type {Manifest} from "./domain/fitkoV2";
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
import { Dumbbell } from "lucide-react";
import { EquipmentPage } from "./features/equipment/EquipmentPage";
import { currentHealth } from "./engine/currentHealth";
import {nearDive} from "./engine/diveSpacing";
import {automaticCoachProgression} from "./domain/localCoachActions";
export default function App() {
  const storage = useLocalData();
  const { data } = storage;
  const [interruptedRestore,setInterruptedRestore]=useState(false);
  useEffect(()=>{let alive=true;const refresh=()=>void pendingFullRestore().then(v=>{if(alive)setInterruptedRestore(v);}).catch(()=>{});refresh();window.addEventListener('fitko-portable-changed',refresh);window.addEventListener('focus',refresh);return()=>{alive=false;window.removeEventListener('fitko-portable-changed',refresh);window.removeEventListener('focus',refresh);};},[]);
  const [activity,setActivity]=useState<Occurrence>();
  const [portableLaunch,setPortableLaunch]=useState(0);
  const [screen,setTab]=useState<Tab>("today"),[toast,setToast]=useState("");
  const tab=screen;
  const date=useToday(),health=currentHealth(data,date);
  useEffect(()=>{if(!data.coachAuto||storage.issue||interruptedRestore)return;let alive=true,running=false;const refresh=()=>{if(running)return;running=true;void automaticCoachProgression(data,date).then(changed=>{if(alive&&changed)setToast("Trenér upravil cílovou zátěž.");}).catch(()=>{}).finally(()=>{running=false;});};refresh();window.addEventListener("focus",refresh);window.addEventListener("fitko-portable-changed",refresh);return()=>{alive=false;window.removeEventListener("focus",refresh);window.removeEventListener("fitko-portable-changed",refresh);};},[data,date,storage.issue,interruptedRestore]);
  const resumeLocal=()=>{setPortableLaunch(n=>n+1);navigate("plan");};
  async function openLocal(packageId:string,variantId:string,entry?:Occurrence){
    const p=await getPackage(packageId);
    if(!p||p.archived||!p.manifest.plan.variants.some((v:Manifest)=>v.id===variantId))throw Error("Vybraný plán nebo varianta není dostupná.");
    const occurrence=entry?.event?{eventId:entry.event.id,originalDate:entry.originalDate}:undefined;
    const active=await activeRun();
    if(active){
      if(active.packageId===packageId&&active.variantId===variantId&&JSON.stringify(active.calendarOccurrence??null)===JSON.stringify(occurrence??null)){resumeLocal();return;}
      const old=active.manifest.plan.name+" · "+(active.manifest.plan.variants.find((v:Manifest)=>v.id===active.variantId)?.name??"");
      const next=p.manifest.plan.name+" · "+p.manifest.plan.variants.find((v:Manifest)=>v.id===variantId)?.name;
      if(!confirm("Nahradit rozpracovaný trénink "+old+" tréninkem "+next+"? Rozpracovaný průběh bude zrušen.")){setToast("Rozpracovaný trénink zůstává uložený.");return;}
    }
    const warning=health.ill?"Při nemoci se trénink nedoporučuje. Při horečce, bolesti na hrudi nebo dušnosti necvič.":health.areas.size?"Aktivní zdravotní omezení: vynech bolestivé pohyby.":nearDive(projectCalendar(data.events,data.sessions,addDays(date,-1),addDays(date,1)),date)?"Blízký ponor: intenzivní trénink se nedoporučuje.":undefined;
    if(warning&&!confirm(warning+" Přesto otevřít plán?"))return;
    await beginRun(p,variantId,occurrence,active);resumeLocal();
  }
  const startLocal=async(packageId:string,variantId:string)=>{try{await openLocal(packageId,variantId);}catch(e){setToast(e instanceof Error?e.message:"Plán nelze otevřít.");}};
  const startPortable=async(entry:Occurrence)=>{try{
    const entries=projectWithPortable(data,portableOccurrences(await listRuns()),date,date);
    const latest=entries.find(e=>e.id===entry.id&&["planned","confirmed"].includes(e.status));
    const ref=latest?.event?.portablePlan;if(!ref||!latest?.event)throw Error("Naplánovaný trénink již není dostupný.");
    await openLocal(ref.packageId,ref.variantId,latest);
  }catch(e){setToast(e instanceof Error?e.message:"Plán nelze otevřít.");}};
  const screenRef=useRef(screen);
  screenRef.current=screen;
  const activityRef=useRef(activity);
  activityRef.current=activity;
  const navKey=useRef(crypto.randomUUID());
  const applyScreen=(next:Tab,entry?:Occurrence)=>{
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
            openPlans={resumeLocal} startPortable={startPortable} startLocal={startLocal}
            openActivity={entry=>navigate("activity",entry)}
          />
        )}
        {tab === "plan" && <PlanPage portableLaunch={portableLaunch} consumePortableLaunch={()=>setPortableLaunch(0)} startPlan={startLocal}/>}
        {tab === "history" && (
          <ProgressPage data={data} date={date} write={storage.write} onActivity={entry=>navigate("activity",entry)} />
        )}
        {tab === "activity" && activity && <CalendarPage key={activity.id} data={data} date={date} write={storage.write} startPortable={startPortable} initialOccurrence={activity} onBack={()=>navigate(activity.date<date?"history":"today")}/>}
        {tab === "calendar" && (
          <CalendarPage
            data={data}
            date={date}
            write={storage.write}
            startPortable={startPortable}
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
