import {AppSelectField} from "../../components/AppDialog";
import {useOpenSetActivity,projectNative,nativeChoices,scheduledDashboardChoices,workoutKind} from "../../domain/opensetActivity";
import { TrainingIcon } from "../../components/TrainingIcon";
import { currentHealth } from "../../engine/currentHealth";
import { useEffect,useState } from "react";
import {loadCatalog,localized,loadExercisePlus,type Catalog} from "../../domain/opensetCatalog";
import {listOpenSetLibraries,type StoredWorkout} from "../../domain/opensetStore";
import {chooseOpenSetLibrary} from "../../domain/opensetCollections";
import {dashboardBody,measurementAge,planRows,workoutOverview,type SessionChoice,type VariantSelection} from "../../domain/dashboardModel";
import type {ExerciseLibrary} from "../../domain/opensetValidation";
import {resolvePlusLocale,type BaseExercise,type PlusLocale} from "../../domain/fitplus";
import {dailySelection,dailyCardKey,dismissDaily,restoreDaily} from "../../domain/dailyTraining";
import type {DailyTrainingDismissal} from "../../domain/data";
import {autoCompatible} from "../../domain/autoEngine";
import {readAutoSettings} from "../../domain/autoSettings";
import {expandOpenSet} from "../../domain/opensetEngine";
import {exerciseTextSections,type ExercisePlanNote} from "../../domain/exerciseText";
import {dayNumber,fmt} from "../../domain/date";
import {workoutGroup,type DailyGroup} from "../../domain/workoutGroups";
import {catalogItems,groupCatalog,defaultFilters} from "../../domain/workoutCatalog";
import {UserRound,CalendarDays,Star,ArrowLeftRight,ChevronDown,Play,X,Undo2} from "lucide-react";
import {
  ClipboardCheck,
} from "lucide-react";
import {
  activityLabel,
  occurrenceStatuses,
  type Occurrence,
} from "../../domain/calendar";
import type { DailyCheckin, Data,Equipment } from "../../domain/data";
import { addDays } from "../../domain/date";
import { recommend } from "../../engine/recommendation";

type Props = {
  date: string;
  data: Data;
  write: (update: (current: Data) => Data) => Promise<boolean>;
  openActivity:(entry:Occurrence)=>void;
  openPlans:()=>void;
  startNative:(entry:Occurrence,choice?:SessionChoice)=>void;
  startLocal:(id:string,choice?:SessionChoice)=>void;
  openProgress:()=>void;openHealth:()=>void;openCalendar:()=>void;
};

function Checkin({
  date,
  existing,
  write,
}: {
  date: string;
  existing?: DailyCheckin;
  write: Props["write"];
}) {
  const [sleep, setSleep] = useState(existing?.sleepHours?.toString() ?? "");
  const [fatigue, setFatigue] = useState(existing?.fatigue?.toString() ?? "");
  const [pain, setPain] = useState<NonNullable<DailyCheckin["pain"]> | "">(
    existing?.pain ?? "",
  );
  const [area, setArea] = useState<NonNullable<DailyCheckin["painArea"]> | "">(
    existing?.painArea ?? "",
  );
  const [illness, setIllness] = useState(
    existing?.illness === undefined ? "" : String(existing.illness),
  );
  const [message, setMessage] = useState("");

  return (
    <form
      className="panel"
      onSubmit={async (event) => {
        event.preventDefault();
        const current: DailyCheckin = {
          date,
          sleepHours: sleep === "" ? undefined : Number(sleep),
          fatigue: fatigue === "" ? undefined : Number(fatigue),
          pain: pain || undefined,
          painArea:
            pain === "stable" || pain === "worse"
              ? area || undefined
              : undefined,
          illness: illness === "" ? undefined : illness === "true",
        };
        if (
          [sleep, fatigue, pain, illness].every((value) => value === "") ||
          (current.sleepHours !== undefined &&
            (!Number.isFinite(current.sleepHours) ||
              current.sleepHours < 0 ||
              current.sleepHours > 24))
        ) {
          setMessage("Vyplň alespoň jeden údaj a zkontroluj délku spánku.");
          return;
        }
        const saved = await write((data) => ({
          ...data,
          checkins: [
            ...(data.checkins ?? []).filter((entry) => entry.date !== date),
            current,
          ],
        }));
        if (saved) setMessage("Denní stav uložen.");
      }}
    >
      <div className="panel-head">
        <h2>Denní stav</h2>
        <ClipboardCheck size={20} aria-hidden="true" />
      </div>
      <div className="form-grid">
        <label>
          Spánek (h)
          <input
            type="number"
            min="0"
            max="24"
            step="any"
            inputMode="decimal"
            placeholder="Neuvedeno"
            value={sleep}
            onChange={(event) => setSleep(event.target.value)}
          />
        </label>
        <label>
          Únava
          <AppSelectField
            value={fatigue}
            onChange={(event) => setFatigue(event.target.value)}
          >
            <option value="">Neuvedena</option>
            <option value="1">1 · nízká</option>
            <option value="2">2 · mírná</option>
            <option value="3">3 · střední</option>
            <option value="4">4 · vysoká</option>
            <option value="5">5 · velmi vysoká</option>
          </AppSelectField>
        </label>
        <label>
          Bolest
          <AppSelectField
            value={pain}
            onChange={(event) => setPain(event.target.value as typeof pain)}
          >
            <option value="">Neuvedena</option>
            <option value="none">Bez bolesti</option>
            <option value="stable">Přítomná, nezhoršuje se</option>
            <option value="worse">Nová nebo horší</option>
          </AppSelectField>
        </label>
        {(pain === "stable" || pain === "worse") && (
          <label>
            Oblast bolesti
            <AppSelectField
              value={area}
              onChange={(event) => setArea(event.target.value as typeof area)}
            >
              <option value="">Neuvedena</option>
              <option value="shoulder">Rameno</option>
              <option value="back">Záda</option>
              <option value="lower">Dolní končetiny</option>
              <option value="other">Jinde</option>
            </AppSelectField>
          </label>
        )}
        <label>
          Nemoc
          <AppSelectField
            value={illness}
            onChange={(event) => setIllness(event.target.value)}
          >
            <option value="">Neuvedena</option>
            <option value="false">Bez příznaků</option>
            <option value="true">Mám příznaky</option>
          </AppSelectField>
        </label>
      </div>
      <button className="secondary" type="submit">
        Uložit denní stav
      </button>
      {message && (
        <p className="muted" role="status">
          {message}
        </p>
      )}
    </form>
  );
}


function Trend({trend,reverse=false}:{trend?:number;reverse?:boolean}){return trend===undefined?null:<span className={"dash-trend "+(trend===0?"neutral":(reverse?trend>0:trend<0)?"good":"bad")} aria-label={trend>0?"Stoupá":trend<0?"Klesá":"Beze změny"}>{trend>0?"↑":trend<0?"↓":"–"}</span>}
const equipmentLabels:Record<string,string>={dumbbell:"Jednoručky",bench:"Lavice",barbell:"Velká činka",kettlebell:"Kettlebell",cable:"Kladka",bodyweight:"Vlastní váha",band:"Guma",rack:"Stojan",landmine:"Landmine",none:"Bez vybavení"};
const equipmentLabel=(exercise:BaseExercise)=>exercise.equipment?.length?exercise.equipment.map(e=>equipmentLabels[e]??e).join(", "):"Bez vybavení";
const number=(n:number)=>n.toLocaleString("cs-CZ",{maximumFractionDigits:1});
export function BriefExercise({exercise,library,catalog,notes}:{exercise:BaseExercise;library:ExerciseLibrary;catalog?:Catalog;notes:ExercisePlanNote[]}){
 const [guide,setGuide]=useState<PlusLocale>();
 useEffect(()=>{let alive=true;setGuide(undefined);if(catalog){void loadExercisePlus({...catalog,library},exercise).then(plus=>{if(alive&&plus)setGuide(resolvePlusLocale(plus.manifest,"cs"));}).catch(()=>{});}return()=>{alive=false;};},[exercise,library,catalog]);
 const sections=exerciseTextSections(localized(exercise.name),localized(exercise.description),guide,notes);
 return <div className="dash-exercise-description">{sections.length?sections.map((s,i)=><div className="dash-description-section" key={i}>{s.label&&<b>{s.label}</b>}<p>{s.text}</p></div>):<p>Popis zatím není v knihovně dostupný.</p>}</div>;
}
function WorkoutCard({plan:recommended,library:defaultLibrary,base,heading,disabled,restricted,equipment,start,group,libraryFor,date,catalog,remove}:{plan:StoredWorkout;library?:ExerciseLibrary;base?:ExerciseLibrary;heading:string;disabled:boolean;restricted:boolean;equipment?:Equipment[];start:(plan:StoredWorkout,choice?:SessionChoice)=>void;group?:DailyGroup;libraryFor?:(p:StoredWorkout)=>ExerciseLibrary|undefined;date?:string;catalog?:Catalog;remove?:()=>void}){
 const [selectedId,setSelectedId]=useState<string>();
 const [expanded,setExpanded]=useState<{token:string;key:string}>();
 const [menu,setMenu]=useState<{token:string;key:string}>();
 const plan=group?.options.find(p=>p.id===selectedId)??recommended;
 const library=group?libraryFor?.(plan):defaultLibrary;
 const [selection,setSelection]=useState<{token:string;values:VariantSelection}>({token:plan.token,values:{}});
 const variants=selection.token===plan.token?selection.values:{};
 const setVariants=(update:VariantSelection|((v:VariantSelection)=>VariantSelection))=>setSelection(s=>({token:plan.token,values:typeof update==="function"?update(s.token===plan.token?s.values:{}):update}));
 const duration=group?workoutGroup(plan.document,workoutKind(plan.document))?.minutes:undefined;
 const rows=library&&base?planRows(plan.document,library,base,equipment):[];
 const compatible=(()=>{try{return !!library&&autoCompatible(expandOpenSet(plan.document,library));}catch{return false;}})();
 const sessionChoice=():SessionChoice=>({token:plan.token,variants,...(group&&date?{recommendation:{groupId:group.id,recommendedWorkoutId:recommended.document.id??recommended.id,selectedWorkoutId:plan.document.id??plan.id,reason:group.reason,date}}:{})});
 return <article className="panel dash-workout"><div className="dash-workout-topline"><span className="dash-workout-label">{heading}</span>{remove&&<button type="button" className="dash-remove" aria-label={"Odebrat z dnešních tréninků: "+(group?.label??localized(plan.document.name??plan.document.id))} onClick={remove}><X size={18}/></button>}</div><details><summary><div className="dash-workout-head"><div><h2>{group?.label??localized(plan.document.name??plan.document.id)}</h2><small>{group?`${duration??group.minutes} min · ${plan.id===recommended.id?"Doporučeno":"Ručně zvoleno"}`:library?workoutOverview(plan.document,library):"Načítání cviků…"}</small></div><TrainingIcon kind={workoutKind(plan.document)} size={35}/><ChevronDown size={18}/></div></summary>
 {group&&<div className="dash-duration-options"><p className="muted">{group.reason}</p>{group.options.length>1&&<div role="group" aria-label="Délka tréninku">{group.options.map(p=><button type="button" key={p.id} aria-pressed={p.id===plan.id} className={p.id===plan.id?"primary":"secondary"} onClick={()=>{setSelectedId(p.id);setSelection({token:p.token,values:{}});setExpanded(undefined);setMenu(undefined);}}>{workoutGroup(p.document,workoutKind(p.document))?.minutes} min{p.id===recommended.id?" · doporučeno":""}</button>)}</div>}</div>}
 <div className="dash-exercises">{rows.map((r,i)=>{const selected=r.alternatives.find(a=>a.id===variants[r.key])??r.exercise;const changed=selected.id!==r.exercise.id;const first=r.sets[0],p=first?.reps??first?.duration??first?.duration_per_side;const prescription=p?(p.type==="range"?p.min+"–"+p.max:p.value??p.type)+(p.unit?" "+p.unit:""):"";const uniform=r.sets.every(s=>JSON.stringify(s)===JSON.stringify(first));const isOpen=expanded?.token===plan.token&&expanded?.key===r.key;const menuOpen=!restricted&&menu?.token===plan.token&&menu?.key===r.key;return <div className="dash-exercise-item" key={r.key}><div className="dash-exercise"><button type="button" className="dash-exercise-toggle" aria-expanded={isOpen} onClick={()=>setExpanded(isOpen?undefined:{token:plan.token,key:r.key})}><small>{i+1}.</small><span><b className={changed?"dash-changed":undefined}>{localized(selected.name)}</b><small>{r.sets.length} × {uniform?prescription:"různé cíle"}{changed?" · zátěž zadáš ručně":""}</small></span><ChevronDown size={16} aria-hidden="true"/></button>{!restricted&&r.alternatives.length>0&&<button type="button" className="dash-variant dash-variant-button" aria-label={"Varianty cviku "+(i+1)} aria-expanded={menuOpen} onClick={()=>setMenu(menuOpen?undefined:{token:plan.token,key:r.key})}><ArrowLeftRight size={17} aria-hidden="true"/></button>}</div>{menuOpen&&<div className="dash-variant-menu" role="group" aria-label={"Výběr varianty cviku "+(i+1)}><small>VARIANTY CVIKU</small>{[r.exercise,...r.alternatives].map((option,j)=>{const checked=selected.id===option.id;return <button type="button" key={option.id} aria-pressed={checked} className="dash-variant-option" onClick={()=>{setVariants(v=>{const next={...v};if(j)next[r.key]=option.id;else delete next[r.key];return next;});setMenu(undefined);}}><span><b>{localized(option.name)}</b><small>{j===0?"Výchozí cvik · ":""}{equipmentLabel(option)}</small></span><span className="dash-variant-check" aria-hidden="true">{checked?"✓":"○"}</span></button>;})}</div>}{isOpen&&library&&<BriefExercise key={selected.id} exercise={selected} library={library.exercises.some(e=>e.id===selected.id)?library:base??library} catalog={catalog} notes={changed?[]:r.notes}/>}</div>})}
 {Object.keys(variants).length>0&&<><p className="muted">Varianty platí jen pro tento trénink. Ověř dostupné vybavení a vhodnost pohybu.</p><button className="text-button" onClick={()=>{setVariants({});setMenu(undefined);}}>Obnovit výchozí cviky</button></>}</div></details><div className="dash-start-actions"><button className="primary" disabled={disabled||!library||restricted&&Object.keys(variants).length>0} onClick={()=>start(plan,Object.keys(variants).length||group&&date?sessionChoice():undefined)}><Play size={17}/> Zahájit trénink</button>{compatible&&<button className="secondary dash-auto-start" disabled={disabled||!library||restricted&&Object.keys(variants).length>0} onClick={()=>start(plan,{...sessionChoice(),autoPrepareMs:readAutoSettings().prepareSeconds*1000})}>AUTO</button>}</div></article>;
}
export function Dashboard({date,data,write,openActivity,openPlans,startNative,startLocal,openProgress,openHealth,openCalendar}:Props) {
 const native=useOpenSetActivity(),[catalog,setCatalog]=useState<Catalog>(),[libs,setLibs]=useState<ExerciseLibrary[]>([]),[loadError,setLoadError]=useState(false),[checkOpen,setCheckOpen]=useState(false);
 useEffect(()=>{let alive=true,seq=0;const refresh=()=>{const n=++seq;void Promise.all([loadCatalog(),listOpenSetLibraries()]).then(([c,l])=>{if(alive&&n===seq){setCatalog(c);setLibs([c.library,...l]);setLoadError(false);}}).catch(()=>{if(alive&&n===seq)setLoadError(true);});};refresh();window.addEventListener("fitko-openset-changed",refresh);return()=>{alive=false;window.removeEventListener("fitko-openset-changed",refresh);};},[]);
 const entries=projectNative(data,native.occurrences,addDays(date,-7),addDays(date,366));
 const rawEntries=projectNative(data,native.occurrences,addDays(date,-7),addDays(date,366),true);
 const daily=dailySelection(data,date),hidden=new Set(daily.dismissed.map(d=>d.key)),manualIds=new Set(daily.manualIds);
 const checkin=data.checkins?.find(e=>e.date===date),recommendation=recommend(data,entries,date,checkin),health=currentHealth(data,date);
 const caution=!!recommendation.caution||/Ponech rezervu|Zvaž lehčí|Doplň denní stav/.test(recommendation.title);
 const context={checkin,ill:health.ill,areas:health.areas};
 const choices=nativeChoices(native.plans,native.runs,rawEntries,date,context).filter(({plan,kind})=>!hidden.has(dailyCardKey(plan,kind,true))),todayEntries=entries.filter(e=>e.date===date&&e.status!=="cancelled");
 const scheduled=scheduledDashboardChoices(native.plans,native.runs,rawEntries,date,context,manualIds);
 const planFor=(entry:Occurrence)=>native.plans.find(p=>p.id===entry.event?.openSetWorkoutId);
 const entryKey=(entry:Occurrence)=>{const p=planFor(entry);return p?dailyCardKey(p,workoutKind(p.document)):"occurrence:"+entry.id;};
 const pending=scheduled.remaining.filter(e=>!hidden.has(entryKey(e))&&todayEntries.some(t=>t.id===e.id)),groups=scheduled.groups.filter(({plan})=>!hidden.has(dailyCardKey(plan,workoutKind(plan.document)))),completed=todayEntries.filter(e=>e.status==="completed");
 const dismiss=(key:string,label:string)=>{const item:DailyTrainingDismissal={key,label,occurrenceIds:rawEntries.filter(e=>e.date===date&&["planned","confirmed"].includes(e.status)&&entryKey(e)===key).map(e=>e.id)};void write(current=>dismissDaily(current,date,item));};
 const removePlan=(p:StoredWorkout,rotation=false)=>{const kind=workoutKind(p.document),g=workoutGroup(p.document,kind);dismiss(dailyCardKey(p,kind,rotation),g?.label??localized(p.document.name??p.document.id));};
 const body=dashboardBody(data,date),problemTitles=[...new Set([...(health.ill?["Nemoc"]:[]),...data.health.filter(h=>h.active&&h.startDate<=date&&(!h.endDate||h.endDate>=date)&&h.kind!=="illness").map(h=>h.title),...(checkin?.pain==="stable"||checkin?.pain==="worse"?[{shoulder:"Rameno",back:"Záda",lower:"Dolní končetiny",other:"Bolest"}[checkin.painArea??"other"]]:[])])];
 const nextSport=entries.find(e=>e.date>=date&&["planned","confirmed"].includes(e.status)&&["table-tennis","match","football","dive","other"].includes(e.kind));
 const weekStart=addDays(date,-(((dayNumber(date)+3)%7+7)%7)),week=entries.filter(e=>e.status==="completed"&&e.date>=weekStart&&e.date<=date);
 const minutes=(k:string[])=>{const measured=week.filter(e=>k.includes(e.kind)&&e.actualDurationMin!==undefined);return measured.length?number(measured.reduce((n,e)=>n+(e.actualDurationMin??0),0))+" min":"—";};
 const fatigue=checkin?.fatigue,sleep=checkin?.sleepHours,sleepMinutes=sleep===undefined?undefined:Math.round(sleep*60),fatigueLabel=fatigue===undefined?"Nezadáno":fatigue<=2?"Nízká únava":fatigue===3?"Střední únava":"Vysoká únava";
 const problemKnown=problemTitles.length>0||checkin?.pain==="none"&&checkin?.illness===false;
 const libraryFor=(p:StoredWorkout)=>{try{return catalog?chooseOpenSetLibrary(p.document,libs,catalog.library):undefined}catch{return undefined}};
 const favorites=groupCatalog(catalogItems(native.plans.filter(p=>p.favorite===true),native.runs,data,date,libraryFor),{...defaultFilters,favorite:true},new Set(),{});
 const restricted=health.ill||health.areas.size>0;
 return <section className="page-section dashboard dash-v31">
 <details className={"dash-status "+(health.ill?"critical":caution?"caution":"ok")}><summary>{health.ill?"Nemoc – doporučen odpočinek":health.areas.size?"Zdravotní omezení":recommendation.title==="Doplň denní stav"?"Doplň denní stav":caution?recommendation.title:recommendation.title==="Silový trénink je dnes zaznamenaný"?recommendation.title:"Bez zjištěného omezení"}<ChevronDown size={17}/></summary><p>{recommendation.details}</p>{recommendation.source&&<p><a href={recommendation.source} target="_blank" rel="noreferrer">Zdroj doporučení</a></p>}<button className="text-button" onClick={()=>setCheckOpen(true)}>Doplnit denní stav</button></details>
 <div className="dash-tiles">
 <button className="dash-tile" onClick={openProgress}><span className="dash-tile-heading">Já <UserRound size={15}/></span><span className="dash-weight">{body.weight?number(body.weight.value):"—"} <small>kg</small><Trend trend={body.weight?.trend}/></span><span className="dash-metric"><small>Tuk</small><span>{body.fat?number(body.fat.value)+" "+body.fat.unit:"—"} <Trend trend={body.fat?.trend}/></span></span><span className="dash-metric"><small>Svaly</small><span>{body.muscle?number(body.muscle.value)+" "+body.muscle.unit:"—"} <Trend reverse trend={body.muscle?.trend}/></span></span><small className={"dash-measurement-date "+measurementAge(date,body.measurementDate)}>{body.measurementDate?dayNumber(date)-dayNumber(body.measurementDate)===0?"Měření dnes":dayNumber(date)-dayNumber(body.measurementDate)===1?"Měření včera":"Měření "+fmt(body.measurementDate):"Bez měření"}</small></button>
 <button className="dash-tile" onClick={()=>setCheckOpen(v=>!v)}><span className="dash-tile-heading">Spánek<span className={"dash-dot "+(sleep===undefined||fatigue===undefined?"neutral":sleep<6||fatigue>=4?"bad":fatigue===3?"warn":"good")}/></span><span className="dash-weight">{sleepMinutes===undefined?"—":Math.floor(sleepMinutes/60)+" h "+sleepMinutes%60+" m"}</span><span className="dash-fatigue"><span className="dash-metric"><small>Únava</small><b>{fatigue===undefined?"—":fatigue+"/5"}</b></span><span className="dash-fatigue-bar">{[1,2,3,4,5].map(n=><i key={n} className={fatigue!==undefined&&n<=fatigue?fatigue<=2?"good":fatigue===3?"warn":"bad":""}/>)}</span><small>{fatigueLabel}</small></span></button>
 <button className="dash-tile" onClick={openHealth}><span className="dash-tile-heading">Problémy<span className={"dash-dot "+(health.ill?"bad":problemTitles.length?"warn":problemKnown?"good":"neutral")}/></span><b className="dash-tile-value">{problemTitles.length?problemTitles.length===1?problemTitles[0]:problemTitles.length+" problémy":problemKnown?"Žádné":"Nezadáno"}</b><small>{problemTitles.length>1?problemTitles.join(" · "):problemTitles.length?"Aktivní omezení":problemKnown?"Bez omezení":"Doplň denní stav"}</small></button>
 <button className="dash-tile" onClick={()=>nextSport?openActivity(nextSport):openCalendar()}><span className="dash-tile-heading">Další sport <CalendarDays size={15}/></span><b className="dash-tile-value">{nextSport?activityLabel(nextSport.kind):"Nic v plánu"}</b><small>{nextSport?[nextSport.date===date?"Dnes":nextSport.date===addDays(date,1)?"Zítra":fmt(nextSport.date),nextSport.time,nextSport.plannedDurationMin===undefined?undefined:nextSport.plannedDurationMin+" min"].filter(Boolean).join(" · "):"Kalendář"}</small></button></div>
 {checkOpen&&<Checkin key={date} date={date} existing={checkin} write={write}/>}
 {(native.error||loadError)&&<p role="status">Některá místní data nelze načíst. Otevři Trénink nebo zkontroluj zálohy.</p>}
 {native.active&&<article className="panel dash-workout"><span className="dash-workout-label">ROZPRACOVANÝ TRÉNINK</span><h2>{localized(native.active.workout.name??native.active.workout.id)}</h2><p>{native.active.results.length} zaznamenaných sérií / úseků</p><button className="primary" onClick={openPlans}>Pokračovat v tréninku</button></article>}
 {!native.active&&pending.map(entry=>{const p=native.plans.find(p=>p.id===entry.event?.openSetWorkoutId);return p?<WorkoutCard key={entry.id+":"+p.token} plan={p} library={libraryFor(p)} base={catalog?.library} catalog={catalog} heading={manualIds.has(p.id)?"RUČNĚ PŘIDÁNO":"NAPLÁNOVANÝ TRÉNINK"} remove={()=>removePlan(p)} disabled={false} restricted={restricted} equipment={data.equipment} start={(_plan,choice)=>startNative(entry,choice)}/>:<article className="panel daily-activity" key={entry.id}><div className="dash-workout-topline"><span className="dash-workout-label">NAPLÁNOVANÁ AKTIVITA</span><button type="button" className="dash-remove" aria-label={"Odebrat z dnešních tréninků: "+entry.title} onClick={()=>dismiss(entryKey(entry),entry.title)}><X size={18}/></button></div><div className="daily-activity-head"><div><h2>{entry.title}</h2><small>{[entry.time,entry.plannedDurationMin===undefined?undefined:entry.plannedDurationMin+" min",occurrenceStatuses[entry.status]].filter(Boolean).join(" · ")}</small></div><TrainingIcon kind={entry.kind} size={35}/></div><button className="secondary activity-open" onClick={()=>openActivity(entry)}>Otevřít aktivitu <ChevronDown size={16}/></button></article>})}
 {!native.active&&groups.map(({plan,group,links})=><WorkoutCard key={date+":calendar:"+group.id} plan={plan} library={libraryFor(plan)} base={catalog?.library} catalog={catalog} heading="NAPLÁNOVANÝ TRÉNINK" remove={()=>removePlan(plan)} disabled={false} restricted={restricted} equipment={data.equipment} group={group} libraryFor={libraryFor} date={date} start={(selected,choice)=>{const entry=links.get(selected.id);if(entry)startNative(entry,choice);}}/>)}
 {!native.active&&choices.map(({plan,group})=><WorkoutCard key={date+":"+(group?.id??plan.id+":"+plan.token)} plan={plan} library={libraryFor(plan)} base={catalog?.library} catalog={catalog} heading="PRAVIDELNÝ TRÉNINK" remove={()=>removePlan(plan,true)} disabled={false} restricted={restricted} equipment={data.equipment} group={group} libraryFor={libraryFor} date={date} start={(selected,choice)=>startLocal(selected.id,choice)}/>)}
 {!native.active&&!pending.length&&!groups.length&&!choices.length&&<article className="panel dash-workout"><span className="dash-workout-label">DNEŠNÍ TRÉNINK</span><h2>{health.ill?"Odpočinek":"Volný den"}</h2><p className="muted">Žádný další pravidelný trénink není vybrán.</p><button className="secondary" onClick={openPlans}>Otevřít tréninky</button></article>}
 {daily.dismissed.length>0&&<details className="panel dash-removed"><summary><Undo2 size={19} aria-hidden="true"/><b>Odebrané tréninky</b><small>{daily.dismissed.length}</small><ChevronDown size={17} aria-hidden="true"/></summary>{daily.dismissed.map(d=><div className="dash-removed-row" key={d.key}><span>{d.label}</span><button type="button" className="secondary" disabled={!!native.active} onClick={()=>void write(current=>restoreDaily(current,date,d.key))}><Undo2 size={15} aria-hidden="true"/>Obnovit</button></div>)}</details>}
 <details className="panel dash-favorites"><summary><Star size={19}/><b>Oblíbené tréninky</b><small>{favorites.length}</small><ChevronDown size={17}/></summary>{favorites.length?<div className="dash-favorite-grid">{favorites.map(g=>{const p=g.selected.plan;return <button key={g.key} disabled={!!native.active} className="dash-favorite" onClick={()=>startLocal(p.id)}><TrainingIcon kind={workoutKind(p.document)} size={28}/><b>{g.label}</b><small>{g.selected.minutes!==undefined?g.selected.minutes+" min · ": ""}{libraryFor(p)?workoutOverview(p.document,libraryFor(p)!):"Knihovna není dostupná"}</small><small>Spustit <Play size={13}/></small></button>;})}</div>:<p className="muted">Označ trénink hvězdičkou v sekci Trénink.</p>}</details>
 <h2 className="dash-week-title">TENTO TÝDEN</h2><div className="dash-week"><button onClick={openProgress}><TrainingIcon kind="strength" size={23}/><b>{week.filter(e=>e.kind==="strength").length}</b><small>Posilovna</small></button><button onClick={openProgress}><TrainingIcon kind="table-tennis" size={23}/><b>{minutes(["table-tennis","match"])}</b><small>Stolní tenis</small></button><button onClick={openProgress}><TrainingIcon kind="hiit" size={23}/><b>{minutes(["hiit","mobility","football"])}</b><small>Kondice / mobilita</small></button></div>
 {completed.length>0&&<details className="panel"><summary>Absolvováno ({completed.length})</summary>{completed.map(e=><p key={e.id}>{e.title} · {activityLabel(e.kind)}</p>)}</details>}
 </section>;
}
