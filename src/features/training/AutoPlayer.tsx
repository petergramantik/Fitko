import {dimensionLabels,loadUnit,targetValue} from "./setLabels";
import {useLanguage} from "../../components/ContentLanguage";
import {AppSelectField,useAppConfirm} from "../../components/AppDialog";
import {useEffect,useMemo,useRef,useState,type ReactNode} from "react";
import {ArrowLeft,BookOpen,Pause,Play,RotateCcw,SkipForward,Volume2,VolumeX,Settings,X} from "lucide-react";
import {autoRemaining,isPauseExercise,type AutoAction} from "../../domain/autoEngine";
import {readAutoSettings,writeAutoSettings,type AutoSettings} from "../../domain/autoSettings";
import {expandOpenSet,seconds,type Actual,type SetStep,type SetQuality} from "../../domain/opensetEngine";
import {cancelOpenSet,finishOpenSet,updateAutoSession,type ActiveOpenSet} from "../../domain/opensetStore";
import {localized} from "../../domain/opensetCatalog";
import {useBackStep} from "../../domain/useBackStep";
import {ExerciseDetail,PlusIcons} from "../library/PlusGuide";
import "./training-auto.css";

const clock=(ms:number)=>{const s=Math.max(0,Math.ceil(ms/1000));return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");};
const startedKey="fitko-auto-started-v1";

function isReady(initial:ActiveOpenSet){
 const state=initial.auto!;
 if(initial.results.length||state.startedAt!==Date.parse(initial.startedAt)||
    state.remainingMs!==state.totalMs||state.activeMs||state.restMs)return false;
 try{return localStorage.getItem(startedKey)!==initial.token;}catch{return true;}
}

function PlayerDialog({label,onClose,children}:{label:string;onClose:()=>void;children:ReactNode}){
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{
  const dialog=ref.current!;
  dialog.showModal();
  return()=>dialog.close();
 },[]);
 return <dialog ref={ref} className="auto-modal" aria-label={label}
  onKeyDownCapture={e=>{if(e.key==="Escape"&&ref.current?.querySelector('[role="listbox"]'))e.preventDefault();}}
  onCancel={e=>{e.preventDefault();onClose();}}>
  {children}
 </dialog>;
}

function ManualEntry({step,disabled,onSave}:{step:SetStep;disabled:boolean;onSave:(actuals:Record<string,Actual>,rpe?:number,quality?:SetQuality)=>void}){
 const [values,setValues]=useState<Record<string,string>>({}),[rpe,setRpe]=useState(""),[rir,setRir]=useState(""),[stable,setStable]=useState(false);
 const recordLoad=["total","per_hand"].includes(step.prescription.app_fitko_record_load)&&!step.prescription.dimensions.includes("load");
 return <div className="auto-manual"><p>Proveď cvik a zapiš skutečné hodnoty. Další pauza začne automaticky.</p>
 {step.prescription.dimensions.map((d:string)=>{
  const target=step.prescription[d];
  const unit=d==="load"&&target.unit?loadUnit(target.unit,step.prescription.app_fitko_load_convention):target.unit;
  const label=(dimensionLabels[d]??d)+(unit?" ("+unit+")":"");
  return <label key={d}>{label} · cíl {targetValue(target)}
   <input aria-label={label} type="number" min="0" step="any" inputMode="decimal" value={values[d]??""} onChange={e=>setValues(v=>({...v,[d]:e.target.value}))}/>
  </label>;
 })}
 {recordLoad&&<label>Skutečná zátěž ({step.prescription.app_fitko_record_load==="per_hand"?"kg na jednu činku":"kg celkem"})<input type="number" min="0" step="any" value={values.load??""} onChange={e=>setValues(v=>({...v,load:e.target.value}))}/></label>}
 <label>RPE série (volitelné)<input type="number" min="0" max="10" step="any" value={rpe} onChange={e=>setRpe(e.target.value)}/></label>
 {step.prescription.dimensions.includes("reps")&&<><label>RIR (opakování v rezervě, volitelné)<input type="number" min="0" max="10" step="1" value={rir} onChange={e=>setRir(e.target.value)}/></label><label className="check-label"><input type="checkbox" checked={stable} onChange={e=>setStable(e.target.checked)}/> Technika byla stabilní a bez bolesti</label></>}
 <button className="primary" disabled={disabled} onClick={()=>{const actuals:Record<string,Actual>={};for(const d of step.prescription.dimensions){if(values[d]?.trim())actuals[d]={value:Number(values[d]),...(step.prescription[d].unit!==undefined?{unit:step.prescription[d].unit}:{})};}if(recordLoad&&values.load?.trim())actuals.load={value:Number(values.load),unit:"kg"};onSave(actuals,rpe.trim()?Number(rpe):undefined,{...(rir.trim()?{rir:Number(rir)}:{}),...(stable?{techniqueStable:true}:{})});}}>Potvrdit sérii</button></div>;
}
export function AutoPlayer({initial,onExit,onChange}:{initial:ActiveOpenSet;onExit:()=>void;onChange:()=>Promise<void>}){
 const {content}=useLanguage();
 const confirmAction=useAppConfirm();
 const [active,setActive]=useState(initial),current=useRef(initial);
 const [ready,setReady]=useState(()=>isReady(initial));
 const [running,setRunning]=useState(false),runningRef=useRef(false),busyRef=useRef(false),[busy,setBusy]=useState(false);
 const [guide,setGuide]=useState(false),[settingsOpen,setSettingsOpen]=useState(false),[settings,setSettings]=useState(readAutoSettings),settingsRef=useRef(settings);
 const [error,setError]=useState(""),[note,setNote]=useState(""),[rpe,setRpe]=useState(""),[resume,setResume]=useState(0);
 const resumeRef=useRef(0),last=useRef(0),audio=useRef<AudioContext|undefined>(undefined),live=useRef(true);
 const summaryTitle=useRef<HTMLHeadingElement>(null);
 const steps=useMemo(()=>expandOpenSet(initial.workout,initial.library),[initial.workout,initial.library]);
 const state=active.auto!,step=steps[active.results.length],rest=state.phase==="rest"||state.phase==="exercise"&&!!step&&isPauseExercise(step),done=state.phase==="done";
 const name=(step:SetStep|undefined)=>step?content.name(step.exercise,active.library.id):"Konec tréninku";
 const following=state.phase==="prepare"||state.phase==="rest"?step:steps[active.results.length+1];
 const nextIsRest=(state.phase==="exercise"||state.phase==="manual")&&!!step&&!!following&&(seconds(step.rest)??0)>0;
 const remaining=autoRemaining(steps,active.results.length,state);
 function beep(freq:number=680){try{if(!settingsRef.current.sound||!audio.current||audio.current.state!=="running")return;const a=audio.current,o=a.createOscillator(),g=a.createGain();o.frequency.value=freq;g.gain.setValueAtTime(.055,a.currentTime);g.gain.exponentialRampToValueAtTime(.001,a.currentTime+.17);o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+.18);}catch{}}
 function speak(text:string){try{if(!settingsRef.current.voice||!("speechSynthesis" in window))return;const u=new SpeechSynthesisUtterance(text);u.lang=content.language==="cs"?"cs-CZ":"en-US";const voice=speechSynthesis.getVoices().find(v=>v.lang.toLowerCase().startsWith(content.language));if(!voice)return;u.voice=voice;speechSynthesis.cancel();speechSynthesis.speak(u);}catch{}}
 function announce(next:ActiveOpenSet){
  const phase=next.auto!.phase,step=steps[next.results.length];
  beep(phase==="done"?480:phase==="rest"?450:850);
  try{if(settingsRef.current.vibration)navigator.vibrate?.(120);}catch{}
  const english=content.language==="en";
  if(phase==="done")return speak(english?"Workout complete":"Trénink dokončen");
  const prefix=phase==="rest"?(english?"Rest. Next: ":"Odpočinek. Následuje "):
   phase==="prepare"?(english?"Get ready. ":"Připrav se. "):"";
  speak(prefix+name(step));
 }
 function pause(){runningRef.current=false;resumeRef.current=0;setRunning(false);setResume(0);try{if("speechSynthesis" in window)speechSynthesis.cancel();}catch{}}
 async function apply(action:AutoAction){
  if(busyRef.current)return;busyRef.current=true;setBusy(true);
  try{const before=current.current,next=await updateAutoSession(before,action);current.current=next;if(live.current){setActive(next);if(action.type==="skip")setReady(false);setError("");}
   if(next.auto!.phase==="done"){if(runningRef.current)announce(next);pause();}
   else if(runningRef.current&&(before.auto!.phase!==next.auto!.phase||before.results.length!==next.results.length))announce(next);
   else if(runningRef.current&&settingsRef.current.countdown&&action.type==="tick"&&next.auto!.remainingMs>0&&Math.ceil(next.auto!.remainingMs/1000)<=3&&Math.ceil(before.auto!.remainingMs/1000)>Math.ceil(next.auto!.remainingMs/1000))beep(540);
  }catch(e){if(live.current){pause();setError(e instanceof Error?e.message:String(e));}}finally{busyRef.current=false;if(live.current)setBusy(false);}
 }
 function start(){
  if(busyRef.current||done||guide||settingsOpen||document.visibilityState!=="visible")return;
  if(ready){
   // Keep the first start across a reload even before the first persisted tick.
   try{localStorage.setItem(startedKey,current.current.token);}catch{}
   setReady(false);
  }
  try{if(settings.sound){audio.current??=new AudioContext();void audio.current.resume().catch(()=>{});}}catch{}
  last.current=performance.now();runningRef.current=true;setRunning(true);setError("");
  const count=ready||state.phase==="prepare"?0:settings.resumeSeconds;
  resumeRef.current=count*1000;setResume(count);
  if(!count)announce(current.current);
 }
 useEffect(()=>{if(done)summaryTitle.current?.focus();},[done]);
 useEffect(()=>{live.current=true;return()=>{live.current=false;runningRef.current=false;try{speechSynthesis.cancel();void audio.current?.close();audio.current=undefined;}catch{}};},[]);
 useEffect(()=>{
  if(!running)return;
  const interval=window.setInterval(()=>{
   if(!runningRef.current||busyRef.current)return;
   if(document.visibilityState!=="visible"){pause();return;}
   const now=performance.now(),delta=Math.floor(now-last.current);
   if(delta<950)return;last.current=now;
   // A delayed callback means the foreground interval was interrupted. Never
   // turn a background or suspended time gap into recorded exercise.
   if(delta>2000){pause();setError("Časovač byl přerušen. Pokračuj ručně.");return;}
   if(resumeRef.current>0){resumeRef.current=Math.max(0,resumeRef.current-delta);setResume(Math.ceil(resumeRef.current/1000));if(!resumeRef.current)announce(current.current);else if(settingsRef.current.countdown)beep(540);return;}
   void apply({type:"tick",ms:delta});
  },200);
  return()=>window.clearInterval(interval);
 },[running,content]);
 useEffect(()=>{const hidden=()=>{if(document.visibilityState!=="visible")pause();};document.addEventListener("visibilitychange",hidden);window.addEventListener("pagehide",pause);return()=>{document.removeEventListener("visibilitychange",hidden);window.removeEventListener("pagehide",pause);};},[]);
 useEffect(()=>{
  if(!running||!settings.wakeLock)return;let cancelled=false;let lock:{release:()=>Promise<void>}|undefined;
  const api=(navigator as Navigator&{wakeLock?:{request:(type:"screen")=>Promise<{release:()=>Promise<void>}>}}).wakeLock;
  if(api)void api.request("screen").then(l=>{if(cancelled)void l.release().catch(()=>{});else lock=l;}).catch(()=>{});
  return()=>{cancelled=true;void lock?.release().catch(()=>{});};
 },[running,settings.wakeLock]);
 function saveSetting<K extends keyof AutoSettings>(key:K,value:AutoSettings[K]){const next={...settingsRef.current,[key]:value};settingsRef.current=next;setSettings(next);if(!writeAutoSettings(next))setError("Nastavení se nepodařilo uložit.");}
 function exit(){pause();onExit();}
 async function discard(){pause();if(busyRef.current||!await confirmAction("Zrušit celý trénink bez uložení? Všechny rozpracované výsledky budou zahozeny.",{title:"Zrušit trénink?",accept:"Zrušit trénink"} )||busyRef.current||!live.current)return;busyRef.current=true;setBusy(true);try{await cancelOpenSet(current.current);await onChange();onExit();}catch(e){setError(e instanceof Error?e.message:String(e));}finally{busyRef.current=false;if(live.current)setBusy(false);}}
 useBackStep(true,()=>{if(guide)setGuide(false);else if(settingsOpen)setSettingsOpen(false);else if(runningRef.current)pause();else exit();});
 const heading=ready?"Připraveno":!running?"Pozastaveno":resume||state.phase==="prepare"?"Příprava":rest?"Odpočinek":state.phase==="manual"?"Ruční zápis":"Cvičení";
 const timer=resume?resume*1000:state.remainingMs,total=resume?settings.resumeSeconds*1000:state.totalMs;
 const fraction=total?Math.max(0,Math.min(1,timer/total)):0;
 const PlayIcon=running?Pause:Play;
 const playLabel=running?"Pozastavit":ready?"Spustit":"Pokračovat";
 async function confirmSection(action:AutoAction,message:string,accept:string){
  pause();
  if(await confirmAction(message,{accept,danger:false})&&live.current)await apply(action);
 }
 return <section className={"auto-player "+(state.phase==="prepare"||!running||resume?"auto-prepare":rest?"auto-rest":"auto-exercise")} aria-label="Automatický trénink">
  <header className="auto-header">
   <button type="button" className="icon-button" aria-label="Zpět na Dnes" onClick={exit}><ArrowLeft size={20}/></button>
   <div><b>{localized(active.workout.name??active.workout.id)}</b><small>AUTO</small></div>
   <button type="button" className="icon-button" aria-label="Zvuk" aria-pressed={settings.sound} onClick={()=>saveSetting("sound",!settings.sound)}>
    {settings.sound?<Volume2 size={20}/>:<VolumeX size={20}/>}
   </button>
   <button type="button" className="icon-button" aria-label="Nastavení AUTO" onClick={()=>{pause();setSettingsOpen(true);}}><Settings size={20}/></button>
  </header>
  <div className="auto-progress">
   <span>Úsek {Math.min(active.results.length+1,steps.length)} z {steps.length}</span>
   <span>{remaining.unknown?"Časované části":"Zbývá"} {clock(remaining.ms)}</span>
   <progress aria-label="Průběh tréninku" max={steps.length} value={active.results.length}/>
  </div>
  {error&&<p role="alert" className="panel">{error}</p>}
  {done?<div className="auto-finish">
   <h1 ref={summaryTitle} tabIndex={-1}>Trénink dokončen</h1>
   <p>Aktivní čas {clock(state.activeMs)} · Odpočinek {clock(state.restMs)}</p>
   <p>{active.results.filter(r=>r.status==="completed").length} dokončeno · {active.results.filter(r=>r.status==="skipped").length} přeskočeno</p>
   <label>Poznámka<textarea value={note} onChange={e=>setNote(e.target.value)}/></label>
   <label>RPE tréninku (0–10, volitelné)<input type="number" min="0" max="10" step="any" value={rpe} onChange={e=>setRpe(e.target.value)}/></label>
   <button className="primary" disabled={busy} onClick={async()=>{if(busyRef.current)return;busyRef.current=true;setBusy(true);try{await finishOpenSet(current.current,note,rpe.trim()?Number(rpe):undefined);await onChange();}catch(e){setError(e instanceof Error?e.message:String(e));}finally{busyRef.current=false;setBusy(false);}}}>Uložit trénink</button>
   <div className="auto-actions">
    <button type="button" className="text-button auto-cancel" disabled={busy} onClick={()=>void discard()}>Zrušit bez uložení</button>
   </div>
  </div>:<div className="auto-workout">
   <div className="auto-stage">
    <div className="auto-status" role="status">{heading}</div>
    <div className="auto-exercise-heading">
     <h1>{state.phase==="rest"?"Pauza":state.phase==="prepare"?"Připrav se":name(step)}</h1>
     {step&&state.phase!=="rest"&&state.phase!=="prepare"&&<PlusIcons exercise={step.exercise} libraryId={active.library.id}/>}
    </div>
    {(state.phase!=="manual"||resume>0)&&<div className="auto-clock" role="timer" aria-label={clock(timer)}>
     <svg viewBox="0 0 220 220" aria-hidden="true">
      <circle cx="110" cy="110" r="104" fill="none" stroke="currentColor" opacity=".16" strokeWidth="8"/>
      {fraction>0&&<circle cx="110" cy="110" r="104" pathLength="100" fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" strokeDasharray={`${fraction*100} 100`} transform="rotate(-90 110 110)"/>}
     </svg>
     <strong>{clock(timer)}</strong>
    </div>}
    {state.phase==="manual"&&step&&<div hidden={resume>0}>
     <ManualEntry key={step.key} step={step} disabled={busy||!running||!!resume} onSave={(actuals,rpe,quality)=>void apply({type:"manual",actuals,rpe,quality})}/>
    </div>}
   </div>
   <div className="auto-side">
    {step&&<button type="button" className="secondary auto-technique" onClick={()=>{pause();setGuide(true);}}><BookOpen size={18}/> Technika cviku</button>}
    <div className="auto-next">
     <small>Následuje</small>
     <b>{nextIsRest?"Pauza":name(following)}</b>
     {following&&!nextIsRest&&<PlusIcons exercise={following.exercise} libraryId={active.library.id}/>}
    </div>
    <div className="auto-controls">
     <button type="button" disabled={busy||state.phase==="manual"} onClick={()=>void confirmSection({type:"restart"},"Spustit aktuální úsek znovu? Dosavadní skutečný čas zůstane zaznamenán.","Znovu")}>
      <RotateCcw size={19}/><span>Znovu</span>
     </button>
     <button type="button" className="primary auto-play" disabled={!running&&(busy||guide||settingsOpen)} onClick={()=>running?pause():start()}>
      <PlayIcon size={20}/><span>{playLabel}</span>
     </button>
     <button type="button" disabled={busy} onClick={()=>void confirmSection({type:"skip"},"Přeskočit aktuální úsek? Dosavadní skutečný čas zůstane zaznamenán.","Přeskočit")}>
      <SkipForward size={19}/><span>Přeskočit</span>
     </button>
    </div>
    <div className="auto-actions">
     <button type="button" className="text-button auto-end" disabled={busy} onClick={()=>void confirmSection({type:"end"},"Přejít k souhrnu dosavadního výkonu? Neprovedené úseky budou označeny jako přeskočené. Trénink se uloží až po potvrzení v souhrnu.","Přejít k souhrnu")}>Přejít k souhrnu</button>
     <button type="button" className="text-button auto-cancel" disabled={busy} onClick={()=>void discard()}>Zrušit bez uložení</button>
    </div>
   </div>
  </div>}
  {guide&&step&&<PlayerDialog label="Technika cviku" onClose={()=>setGuide(false)}>
   <header>
    <div><h2>{name(step)}</h2><PlusIcons exercise={step.exercise} libraryId={active.library.id}/></div>
    <button type="button" className="icon-button" aria-label="Zavřít techniku" onClick={()=>setGuide(false)}><X/></button>
   </header>
   <p>{ready?"Trénink je připravený.":"Trénink je pozastavený."}</p>
   <div className="auto-guide-body">
    <ExerciseDetail key={step.key} exercise={step.exercise} libraryId={active.library.id} notes={step.instruction?[{label:"Poznámka k cviku",text:step.instruction}]:[]}/>
   </div>
   <button type="button" className="secondary" onClick={()=>setGuide(false)}>Zavřít techniku</button>
  </PlayerDialog>}
  {settingsOpen&&<PlayerDialog label="Nastavení AUTO" onClose={()=>setSettingsOpen(false)}>
   <header><h2>Nastavení AUTO</h2><button type="button" className="icon-button" aria-label="Zavřít nastavení" onClick={()=>setSettingsOpen(false)}><X/></button></header>
   {([["sound","Zvukové signály"],["voice","České hlasové instrukce"],["vibration","Vibrace"],["wakeLock","Udržet displej aktivní"],["countdown","Odpočet posledních 3 sekund"]] as const).map(([key,label])=>
    <label key={key} className="check-label"><input type="checkbox" checked={settings[key]} onChange={e=>saveSetting(key,e.target.checked)}/>{label}</label>)}
   <label>Příprava před novým tréninkem<AppSelectField aria-label="Příprava před novým tréninkem" value={settings.prepareSeconds} onChange={e=>saveSetting("prepareSeconds",Number(e.target.value))}>{[0,3,5,10].map(s=><option key={s} value={s}>{s} s</option>)}</AppSelectField></label>
   <label>Příprava při pokračování<AppSelectField aria-label="Příprava při pokračování" value={settings.resumeSeconds} onChange={e=>saveSetting("resumeSeconds",Number(e.target.value))}>{[0,3,5].map(s=><option key={s} value={s}>{s} s</option>)}</AppSelectField></label>
   <p className="muted">Hlas, vibrace a aktivní displej závisejí na podpoře zařízení. Po přerušení se trénink neobnoví sám.</p>
   <button type="button" className="primary" onClick={()=>setSettingsOpen(false)}>Hotovo</button>
  </PlayerDialog>}
 </section>;
}
