import {useLanguage} from "../../components/ContentLanguage";
import {useEffect,useMemo,useRef,useState} from "react";
import {Check,ChevronDown} from "lucide-react";
import {importLibraries,loadCatalog,localized,type Catalog} from "../../domain/opensetCatalog";
import {validateOpenSet,type ExerciseLibrary} from "../../domain/opensetValidation";
import {expandOpenSet,recordOpenSet,seconds,emomWindow,amrapWindow,type Actual,type SetStep,type SetQuality} from "../../domain/opensetEngine";
import {appendOpenSetResult,beginOpenSet,cancelOpenSet,finishOpenSet,getActiveOpenSet,importOpenSetWorkout,importOpenSetCollection,installOpenSetLibrary,listOpenSetLibraries,listOpenSetWorkouts,removeOpenSetWorkout,toggleOpenSetFavorite,updateOpenSetWorkout,saveOpenSetTimer,clearOpenSetRest,startEmomClock,startAmrapClock,endAmrapClock,type NativeTimer,type ActiveOpenSet,type StoredWorkout} from "../../domain/opensetStore";
import {prepareOpenSetCollection,chooseOpenSetLibrary as chooseLibrary} from "../../domain/opensetCollections";
import {OpenSetEditor} from "./OpenSetEditor";
import {useBackStep} from "../../domain/useBackStep";
import {AutoPlayer} from "./AutoPlayer";
import {readAutoSettings} from "../../domain/autoSettings";
import type {SessionChoice} from "../../domain/dashboardModel";
import {ExerciseDetail,PlusIcons} from "../library/PlusGuide";
import {AppModal,AppSelect,useAppConfirm} from "../../components/AppDialog";
import {TrainingCatalog} from "./TrainingCatalog";
import {ShareWorkoutDialog} from "./ShareWorkoutDialog";
import {readWorkoutShare,duplicateShareItems,type ShareItem} from "../../domain/workoutShare";
import {workoutGroup} from "../../domain/workoutGroups";
import {workoutKind} from "../../domain/opensetActivity";
import type {Data} from "../../domain/data";
import {availableEquipment,type CatalogGroup} from "../../domain/workoutCatalog";
import {listOpenSetExecutions,type StoredExecution} from "../../domain/opensetStore";
import "./training-manual.css";
type Doc=Record<string,any>;
const title=(w:Doc)=>localized(w.name??w.id??"Trénink");
const dimensionLabels: Record<string, string> = {
  reps: "Opakování", sides: "Strany", rounds: "Kola", load: "Zátěž", duration: "Čas",
  duration_per_side: "Čas na stranu", rest_between_sides: "Pauza mezi stranami",
  tempo: "Tempo", distance: "Vzdálenost", height: "Výška", incline: "Sklon",
  pace: "Tempo pohybu", speed: "Rychlost", power: "Výkon", heart_rate: "Tepová frekvence",
  heart_rate_zone: "Tepová zóna", rpe: "RPE", rir: "RIR", velocity: "Rychlost pohybu",
  calories: "Kalorie", cadence: "Kadence", resistance: "Odpor",
};

function targetValue(target: Doc) {
  switch (target.type) {
    case "fixed": return String(target.value);
    case "range": return target.min + "–" + target.max;
    case "min": return "alespoň " + target.value;
    case "amrap": return "co nejvíce";
    case "max": return "maximum";
    default: return String(target.type);
  }
}

function loadUnit(unit: string, convention: string | undefined) {
  if (convention === "per_hand") return unit + " na jednu činku";
  if (convention === "total") return unit + " celkem";
  return unit;
}

function SetEntry({step, active, totalSteps, busy, onSave, onTimer}: {
  step: SetStep;
  active: ActiveOpenSet;
  totalSteps?: number;
  busy: boolean;
  onSave: (actuals: Record<string, Actual>, skip: boolean, start: string, rpe?: number, quality?: SetQuality) => void;
  onTimer: (timer: NativeTimer | undefined) => void;
}) {
  const {content} = useLanguage();
  const heading = useRef<HTMLHeadingElement>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [start] = useState(() => new Date().toISOString());
  const [rpe, setRpe] = useState("");
  const [rir, setRir] = useState("");
  const [stable, setStable] = useState(false);
  const [now, setNow] = useState(Date.now);
  const {prescription} = step;
  const dimensions: string[] = prescription.dimensions;
  const timingDimension = prescription.duration !== undefined ? "duration"
    : prescription.duration_per_side !== undefined ? "duration_per_side" : undefined;
  const timingTarget = timingDimension ? prescription[timingDimension] : undefined;
  const recordLoad = ["total", "per_hand"].includes(prescription.app_fitko_record_load)
    && !dimensions.includes("load");
  const duration = seconds(timingTarget);
  const timer = active.timer?.key === step.key ? active.timer : undefined;
  const remainingAt = (time: number) => {
    if (!timer) return (duration ?? 0) * 1000;
    if (timer.deadline === undefined) return timer.remainingMs;
    return Math.max(0, Math.min(timer.remainingMs, timer.deadline - time));
  };
  const remaining = remainingAt(now);
  const running = timer?.deadline !== undefined && remaining > 0;
  const setNumber = active.results.length + 1;
  const hasReps = dimensions.includes("reps");
  const rating = [
    rpe && "RPE " + rpe,
    rir && "RIR " + rir,
    stable && "stabilní technika",
  ].filter(Boolean).join(" · ");

  useEffect(() => {
    const element = heading.current;
    if (!element) return;
    if (setNumber > 1) element.focus({preventScroll: true});
    const top = element.getBoundingClientRect().top;
    if (top < 0 || top > window.innerHeight / 3) {
      element.closest(".manual-set")?.scrollIntoView({block: "start"});
    }
  }, [setNumber, step.key]);

  useEffect(() => {
    if (timer?.deadline === undefined) return;
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 200);
    return () => clearInterval(id);
  }, [timer?.deadline]);

  const pause = () => onTimer({key: step.key, remainingMs: remainingAt(Date.now())});
  useBackStep(running, pause);

  function updateValue(dimension: string, value: string) {
    setValues(current => ({...current, [dimension]: value}));
  }

  function applyTime() {
    if (duration === undefined || !timingDimension) return;
    const remainingMs = remainingAt(Date.now());
    const elapsed = Math.max(0, duration - remainingMs / 1000);
    const unit = timingTarget.unit;
    const unitSeconds = unit === "h" ? 3600 : unit === "min" ? 60 : 1;
    updateValue(timingDimension, String(Math.round(elapsed / unitSeconds * 1000) / 1000));
    onTimer({key: step.key, remainingMs});
  }

  function save(skip: boolean) {
    if (skip) {
      onSave({}, true, start);
      return;
    }
    const actuals: Record<string, Actual> = {};
    for (const dimension of dimensions) {
      const raw = values[dimension];
      if (!raw?.trim()) continue;
      const {unit} = prescription[dimension];
      actuals[dimension] = {value: Number(raw), ...(unit !== undefined ? {unit} : {})};
    }
    if (recordLoad && values.load?.trim()) actuals.load = {value: Number(values.load), unit: "kg"};
    onSave(actuals, false, start, rpe.trim() ? Number(rpe) : undefined, {
      ...(rir.trim() ? {rir: Number(rir)} : {}),
      ...(stable ? {techniqueStable: true} : {}),
    });
  }

  return <div className="panel manual-set">
    <p className="manual-set__progress">
      Série {setNumber}{totalSteps !== undefined && step.mode !== "AMRAP" && " ze " + totalSteps}
      {step.mode !== "SEQUENTIAL" && step.mode !== "EMOM" && " · kolo " + (step.round + 1)}
    </p>
    <h2 ref={heading} tabIndex={-1}>{content.name(step.exercise, active.library.id)}</h2>
    <PlusIcons exercise={step.exercise} libraryId={active.library.id}/>
    <p className="manual-set__target"><span>Cíl</span>{" "}
      <strong>{dimensions.map(dimension => {
        const target = prescription[dimension];
        const value = targetValue(target);
        if (dimension === "reps") return value + " opakování";
        if (dimension === "load" && target.unit) {
          return value + " " + loadUnit(target.unit, prescription.app_fitko_load_convention);
        }
        return (dimensionLabels[dimension] ?? dimension) + " " + value + (target.unit ? " " + target.unit : "");
      }).join(" · ")}</strong>
    </p>
    <div className="manual-set__fields">
      {dimensions.map(dimension => {
        const {unit} = prescription[dimension];
        const displayUnit = dimension === "load" && unit
          ? loadUnit(unit, prescription.app_fitko_load_convention) : unit;
        const integer = ["reps", "sides", "rounds", "heart_rate_zone"].includes(dimension);
        return <label key={dimension} className="stack-label">
          {dimensionLabels[dimension] ?? dimension}{displayUnit && " (" + displayUnit + ")"}
          <input type="number" inputMode={integer ? "numeric" : "decimal"} min="0" step={integer ? "1" : "any"}
            value={values[dimension] ?? ""} onChange={event => updateValue(dimension, event.target.value)}/>
        </label>;
      })}
      {recordLoad && <label className="stack-label">
        Zátěž ({loadUnit("kg", prescription.app_fitko_record_load)}), volitelné
        <input type="number" min="0" step="any" inputMode="decimal" value={values.load ?? ""}
          onChange={event => updateValue("load", event.target.value)}/>
      </label>}
    </div>
    {timingDimension === "duration_per_side" && <p className="muted">
      Do výsledku zapiš skutečnou dobu na stranu a samostatně počet provedených stran.
      {duration !== undefined && duration > 0 && " Časovač měří jednu stranu. Pro druhou stranu ho můžeš resetovat a spustit znovu."}
    </p>}
    {duration !== undefined && duration > 0 && <div className="manual-set__timer">
      <p role="timer">{Math.ceil(remaining / 1000)} s</p>
      <div>
        <button className="secondary" disabled={busy || remaining <= 0}
          onClick={running ? pause : () => onTimer({key: step.key, remainingMs: remaining, deadline: Date.now() + remaining})}>
          {running ? "Pozastavit časovač" : timer && remaining > 0 ? "Pokračovat v časovači" : "Spustit časovač"}
        </button>
        <button className="secondary" disabled={busy || !timer} onClick={applyTime}>Vyplnit naměřený čas</button>
        <button className="text-button" disabled={busy || !timer} onClick={() => onTimer(undefined)}>Reset časovače</button>
      </div>
    </div>}
    <details className="manual-set__rating">
      <summary>
        <span>Hodnocení série <span>· {rating || "volitelné"}</span></span>
        <ChevronDown size={16} aria-hidden="true"/>
      </summary>
      <div className="manual-set__fields">
        <label className="stack-label">RPE série (0–10, volitelné)
          <input type="number" inputMode="decimal" min="0" max="10" step="any" value={rpe}
            onChange={event => setRpe(event.target.value)}/>
        </label>
        {hasReps && <label className="stack-label">RIR (opakování v rezervě, volitelné)
          <input type="number" inputMode="numeric" min="0" max="10" step="1" value={rir}
            onChange={event => setRir(event.target.value)}/>
        </label>}
      </div>
      {hasReps && <label className="manual-set__check">
        <input type="checkbox" checked={stable} onChange={event => setStable(event.target.checked)}/>
        Technika byla stabilní a bez bolesti
      </label>}
    </details>
    {step.instruction && <div className="dash-description-section manual-set__note">
      <b>Poznámka k cviku</b><p>{step.instruction}</p>
    </div>}
    {step.rest && <p className="muted">Odpočinek po sérii · {targetValue(step.rest)} {step.rest.unit}</p>}
    <div className="manual-set__actions">
      <button className="primary" disabled={busy} onClick={() => save(false)}>
        <Check size={16} aria-hidden="true"/>Potvrdit sérii
      </button>
      <button className="text-button" disabled={busy} onClick={() => save(true)}>Přeskočit sérii</button>
    </div>
    <div className="manual-set__detail">
      <ExerciseDetail exercise={step.exercise} libraryId={active.library.id}/>
    </div>
  </div>;
}
export function OpenSetPlans({startPlan,onExit,addToday,data,date}:{startPlan?:(id:string,choice?:SessionChoice)=>Promise<void>;onExit?:()=>void;addToday?:(id:string)=>Promise<void>;data:Data;date:string}){
 const {content}=useLanguage();
 const confirmAction=useAppConfirm();
 const [runs,setRuns]=useState<StoredExecution[]>([]),[share,setShare]=useState<{title:string;selected:ShareItem;all:ShareItem[]}>();
 const [catalog,setCatalog]=useState<Catalog>(),[libs,setLibs]=useState<ExerciseLibrary[]>([]),[plans,setPlans]=useState<StoredWorkout[]>([]),[active,setActive]=useState<ActiveOpenSet>(),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 const [advanced,setAdvanced]=useState(false);
 const [preview,setPreview]=useState<{doc:Doc;items?:{document:Doc;library:ExerciseLibrary}[];duplicates?:number}>();
 const [note,setNote]=useState(""),[sessionRpe,setSessionRpe]=useState(""),[now,setNow]=useState(Date.now());
 useEffect(()=>{if(active?.restUntil===undefined&&!active?.workout.blocks.some((b:Doc)=>b.series.some((s:Doc)=>["FOR_TIME","EMOM","AMRAP"].includes(s.execution_mode))))return;const id=setInterval(()=>setNow(Date.now()),250);return()=>clearInterval(id);},[active?.restUntil,active?.workout]);
 const [editor,setEditor]=useState<{item?:StoredWorkout;library:ExerciseLibrary}>(),[newLibrary,setNewLibrary]=useState("");
 const refresh=async()=>{const [c,l,p,a,r]=await Promise.all([loadCatalog(),listOpenSetLibraries(),listOpenSetWorkouts(),getActiveOpenSet(),listOpenSetExecutions()]);setRuns(r);setCatalog(c);setLibs([c.library,...l.filter(x=>x.id!==c.library.id||x.version!==c.library.version)]);setPlans(p);setActive(a);};
 useEffect(()=>{void refresh().catch(e=>setError(e.message));const f=()=>void refresh().catch(e=>setError(e.message));window.addEventListener("fitko-openset-changed",f);return()=>window.removeEventListener("fitko-openset-changed",f);},[]);
 async function act(fn:()=>Promise<unknown>){setBusy(true);setError("");try{await fn();await refresh();}catch(e){setError(e instanceof Error?e.message:String(e));}finally{setBusy(false);}}
 const steps=useMemo(()=>active?expandOpenSet(active.workout,active.library):[],[active]);
 const step=active&&active.amrap?.endedAt===undefined?steps[active.results.length]:undefined;
 const amrap=step&&active?amrapWindow(step,active.amrap,now):undefined;
 const emom=step&&active?emomWindow(step,active.emom,now):undefined;
 const totalSteps=steps.some(s=>s.mode==="AMRAP")?undefined:steps.length;
 useEffect(()=>{
  if(active&&!active.auto)window.scrollTo(0,0);
 },[active?.startedAt,active?.results.length,active?.amrap?.endedAt]);
 if(editor)return <OpenSetEditor key={editor.item?.token??"new"} initial={editor.item?.document} library={editor.library} busy={busy} onCancel={()=>setEditor(undefined)} onSave={async d=>{if(editor.item)await updateOpenSetWorkout(editor.item,d,editor.library);else await importOpenSetWorkout(d,editor.library);setEditor(undefined);await refresh();}}/>;
 if(active?.auto&&catalog)return <AutoPlayer key={active.startedAt+":"+active.planId} initial={active} onExit={onExit??(()=>{})} onChange={refresh}/>;
 if(active&&catalog)return <section className="page-section training-session">
  <div className="training-session-heading">
   <h1>{title(active.workout)}</h1>
   <p>{active.results.length}{totalSteps===undefined?"":" / "+totalSteps} sérií</p>
  </div>
  {steps.some(s=>s.mode==="FOR_TIME")&&<p>Uplynulý čas tréninku: {Math.max(0,Math.floor((now-Date.parse(active.startedAt))/1000))} s</p>}{error&&<p role="alert">{error}</p>}{active.amrap&&active.amrap.endedAt===undefined&&<div className="panel"><h2>AMRAP</h2>{amrap&&<p role="timer">{Math.ceil(amrap.remainingMs/1000)} s</p>}{amrap?.expired&&<p role="status">Čas vypršel. Ukonči okruh, případně zapiš skutečný rozpracovaný výkon.</p>}<button disabled={busy} onClick={()=>{void confirmAction("Ukončit AMRAP bez doplňování neprovedených sérií?",{title:"Ukončit AMRAP?",accept:"Ukončit AMRAP"}).then(ok=>{if(ok)void act(()=>endAmrapClock(active));});}}>Ukončit AMRAP</button></div>}{step&&active.restUntil&&active.restUntil>now?<div className="panel"><h2>Odpočinek</h2><p role="timer">{Math.ceil((active.restUntil-now)/1000)} s</p><button disabled={busy} onClick={()=>void act(()=>clearOpenSetRest(active))}>Přeskočit pauzu</button></div>:step?.mode==="AMRAP"&&!amrap?<div className="panel"><h2>AMRAP</h2><p>Časový limit {step.amrapSeconds} s. Proveď tolik kvalitních kol, kolik zvládneš.</p><button disabled={busy} onClick={()=>void act(()=>startAmrapClock(active))}>Spustit AMRAP</button></div>:step?.mode==="EMOM"&&!emom?<div className="panel"><h2>EMOM</h2><p>Každé kolo začíná v nové minutě. Zapisuj skutečné hodnoty, zbytek minuty odpočívej.</p><button className="primary" disabled={busy} onClick={()=>void act(()=>startEmomClock(active))}>Spustit EMOM</button></div>:emom&&emom.waitMs>0?<div className="panel"><h2>Další minuta EMOM</h2><p role="timer">{Math.ceil(emom.waitMs/1000)} s</p></div>:step?<>{emom&&<div className="panel"><b>EMOM · minuta {step.round+1}</b><p role="timer">{Math.ceil(emom.remainingMs/1000)} s</p>{emom.overrunMs>0&&<p role="status">Minuta vypršela. Zaznamenej pouze skutečně provedený výkon, nebo sérii přeskoč.</p>}</div>}<SetEntry totalSteps={totalSteps} key={step.key} step={step} active={active} busy={busy} onTimer={timer=>void act(()=>saveOpenSetTimer(active,timer))} onSave={(actuals,skip,start,rpe,quality)=>void act(async()=>{await appendOpenSetResult(active,recordOpenSet(step,{actuals,skip,rpe,quality,started_at:emom?new Date(Math.max(Date.parse(start),emom.startsAt)).toISOString():amrap&&active.amrap?new Date(Math.max(Date.parse(start),active.amrap.startedAt)).toISOString():start,completed_at:new Date().toISOString()}));})}/></>:<div className="panel"><label>Poznámka<textarea value={note} onChange={e=>setNote(e.target.value)}/></label><label>RPE tréninku (0–10, volitelné)<input type="number" min="0" max="10" step="any" value={sessionRpe} onChange={e=>setSessionRpe(e.target.value)}/></label><button className="primary" disabled={busy||!!active.amrap&&active.amrap.endedAt===undefined} onClick={()=>void act(()=>finishOpenSet(active,note,sessionRpe.trim()?Number(sessionRpe):undefined))}>Dokončit trénink</button></div>}<button disabled={busy} onClick={()=>{void confirmAction("Zrušit celý trénink bez uložení? Všechny rozpracované výsledky budou zahozeny.",{title:"Zrušit trénink?",accept:"Zrušit trénink"}).then(ok=>{if(ok)void act(async()=>{await cancelOpenSet(active);onExit?.();});});}}>Zrušit trénink</button></section>;
 const libraryFor=(p:StoredWorkout)=>{try{return catalog?chooseLibrary(p.document,libs,catalog.library):undefined;}catch{return undefined;}};
 const showShare=(g:CatalogGroup)=>{try{
 const p=g.selected.plan,library=libraryFor(p);if(!library)throw Error("Knihovna cviků není dostupná.");
 const group=workoutGroup(p.document,workoutKind(p.document));
 const all=plans.filter(q=>q.id===p.id||group&&workoutGroup(q.document,workoutKind(q.document))?.id===group.id).map(q=>{const l=libraryFor(q);if(!l)throw Error("Některá varianta nemá dostupnou knihovnu cviků.");return {document:q.document,library:l};});
 setShare({title:g.label,selected:{document:p.document,library},all});
 }catch(e){setError(e instanceof Error?e.message:String(e));}};
 const creation=<div className="training-create">
  {catalog&&libs.length>1&&<details className="training-library-choice"><summary>Knihovna nového tréninku</summary><AppSelect label="Knihovna nového tréninku" value={newLibrary} onChange={setNewLibrary} options={[{value:"",label:"Výchozí Fitko"},...libs.filter(l=>l.id!==catalog.library.id||l.version!==catalog.library.version).map(l=>({value:JSON.stringify([l.id,l.version]),label:localized(l.name,content.language)+" · "+l.version}))]}/></details>}
  <div className="training-top-actions">{catalog&&<button className="primary" disabled={busy} onClick={()=>setEditor({library:libs.find(l=>JSON.stringify([l.id,l.version])===newLibrary)??catalog.library})} aria-label="Nový trénink">+ Nový trénink</button>}<label className="secondary file-button">Importovat<input aria-label="Importovat OpenSet JSON" type="file" accept=".json,application/json" disabled={!catalog||busy} onChange={e=>{const f=e.target.files?.[0];e.target.value="";if(f&&catalog)void act(async()=>{if(f.size>20*1024**2)throw Error("Soubor je příliš velký");const raw=JSON.parse(await f.text()),shared=readWorkoutShare(raw);if(shared){const items=duplicateShareItems(shared,plans,p=>{try{return chooseLibrary(p.document,libs,catalog.library);}catch{return undefined;}});setPreview({doc:{name:f.name,type:"workout"},items,duplicates:shared.length-items.length});return;}const doc=validateOpenSet(raw);if(doc.type==="exercise_library")setPreview({doc});else setPreview({doc,items:prepareOpenSetCollection(doc,await importLibraries(doc,libs),catalog.library)});});}}/></label></div>
 </div>;
 return <section className="page-section training-v33"><h1 className="sr-only">OpenSet tréninky</h1>{!preview&&error&&<p role="alert">{error}</p>}
 {preview&&<AppModal title="Náhled importu" onClose={()=>{if(!busy)setPreview(undefined);}}>
  <b>{title(preview.doc)}</b>
  {error&&<p role="alert">{error}</p>}
  <p>{preview.doc.type==="exercise_library"?preview.doc.exercises.length+" cviků":(preview.items?.length??0)+" tréninků"}</p>{!!preview.duplicates&&<p>{preview.duplicates} již uložených tréninků bude vynecháno.</p>}{preview.items?.map((item,i)=>{const needed=[...new Set(expandOpenSet(item.document,item.library).flatMap(s=>s.exercise.equipment??[]))].filter(e=>!["none","bodyweight","body_weight"].includes(e));const have=availableEquipment(data.equipment??[]);const missing=needed.filter(e=>!have.has(e));return <div key={i}><b>{title(item.document)}</b>{missing.length>0&&<p className="muted">Ověř vybavení: {missing.join(", ")}</p>}</div>;})}<button className="primary" disabled={busy||preview.items?.length===0} onClick={()=>void act(async()=>{if(preview.items)await importOpenSetCollection(preview.items);else await installOpenSetLibrary(preview.doc);setPreview(undefined);setAdvanced(false);window.scrollTo(0,0);})}>Potvrdit import</button><button className="text-button" disabled={busy} onClick={()=>setPreview(undefined)}>Zrušit</button></AppModal>}
 {catalog&&<TrainingCatalog creation={creation} advanced={advanced} setAdvanced={setAdvanced} data={data} date={date} plans={plans} runs={runs} catalog={catalog} libraryFor={libraryFor} busy={busy} start={(p,auto)=>void act(()=>startPlan?startPlan(p.id,auto?{token:p.token,variants:{},autoPrepareMs:readAutoSettings().prepareSeconds*1000}:undefined):beginOpenSet(p,chooseLibrary(p.document,libs,catalog.library),undefined,undefined,undefined,undefined,auto?readAutoSettings().prepareSeconds*1000:undefined))} favorite={p=>void act(()=>toggleOpenSetFavorite(p))} addToday={addToday?p=>void act(()=>addToday(p.id)):undefined} edit={p=>{const l=libraryFor(p);if(l)setEditor({item:p,library:l});else setError("Knihovna cviků není dostupná.");}} remove={p=>void confirmAction("Odstranit tento trénink? Historie absolvovaných tréninků zůstane zachována.",{title:"Odstranit trénink?",accept:"Odstranit"}).then(ok=>{if(ok)void act(()=>removeOpenSetWorkout(p.id));})} share={showShare}/>}
 {share&&<ShareWorkoutDialog {...share} onClose={()=>setShare(undefined)}/>}</section>;
}
