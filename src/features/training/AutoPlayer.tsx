import {useLanguage} from "../../components/ContentLanguage";
import {AppSelectField,useAppConfirm} from "../../components/AppDialog";
import {useEffect,useMemo,useRef,useState} from "react";
import {ArrowLeft,BookOpen,Pause,Play,RotateCcw,SkipForward,Volume2,Settings,X} from "lucide-react";
import {autoRemaining,isPauseExercise,type AutoAction} from "../../domain/autoEngine";
import {readAutoSettings,writeAutoSettings,type AutoSettings} from "../../domain/autoSettings";
import {expandOpenSet,type Actual,type SetStep,type SetQuality} from "../../domain/opensetEngine";
import {cancelOpenSet,finishOpenSet,updateAutoSession,type ActiveOpenSet} from "../../domain/opensetStore";
import {localized,loadExercisePlus,type Catalog,type LoadedPlus} from "../../domain/opensetCatalog";
import {resolvePlusLocale} from "../../domain/fitplus";
import {exerciseTextSections} from "../../domain/exerciseText";
import {useBackStep} from "../../domain/useBackStep";
import {PlusGuide} from "../library/PlusGuide";

const clock=(ms:number)=>{const s=Math.max(0,Math.ceil(ms/1000));return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");};

function AutoGuide({step,active,catalog}:{step:SetStep;active:ActiveOpenSet;catalog:Catalog}){
 const {content}=useLanguage();
 const [plus,setPlus]=useState<LoadedPlus>();
 useEffect(()=>{let live=true;void loadExercisePlus({...catalog,library:active.library},step.exercise).then(p=>{if(live)setPlus(p);}).catch(()=>{});return()=>{live=false;};},[step,active.library,catalog]);
 const locale=plus?resolvePlusLocale(plus.manifest,content.language):undefined;
 const sections=exerciseTextSections(content.name(step.exercise),content.description(step.exercise),locale,step.instruction?[{label:"Poznámka k cviku",text:step.instruction}]:[]);
 const extra=locale?sections.filter(s=>s.label==="Základní popis"||s.label==="Poznámka k cviku"):sections;
 return <div className="auto-guide-body">{extra.map((s,i)=><div className="dash-description-section" key={i}>{s.label&&<b>{s.label}</b>}<p>{s.text}</p></div>)}{plus&&<PlusGuide plus={plus}/>} {!sections.length&&<p>Popis zatím není v knihovně dostupný.</p>}</div>;
}
function ManualEntry({step,disabled,onSave}:{step:SetStep;disabled:boolean;onSave:(actuals:Record<string,Actual>,rpe?:number,quality?:SetQuality)=>void}){
 const [values,setValues]=useState<Record<string,string>>({}),[rpe,setRpe]=useState(""),[rir,setRir]=useState(""),[stable,setStable]=useState(false);
 const recordLoad=["total","per_hand"].includes(step.prescription.app_fitko_record_load)&&!step.prescription.dimensions.includes("load");
 return <div className="auto-manual"><p>Proveď cvik a zapiš skutečné hodnoty. Další pauza začne automaticky.</p>
 {step.prescription.dimensions.map((d:string)=>{const p=step.prescription[d];return <label key={d}>{d}: {p.type==="range"?p.min+"–"+p.max:p.value??p.type} {p.unit??""}<input type="number" min="0" step="any" inputMode="decimal" value={values[d]??""} onChange={e=>setValues(v=>({...v,[d]:e.target.value}))}/></label>;})}
 {recordLoad&&<label>Skutečná zátěž ({step.prescription.app_fitko_record_load==="per_hand"?"kg na jednu činku":"kg celkem"})<input type="number" min="0" step="any" value={values.load??""} onChange={e=>setValues(v=>({...v,load:e.target.value}))}/></label>}
 <label>RPE série (volitelné)<input type="number" min="0" max="10" step="any" value={rpe} onChange={e=>setRpe(e.target.value)}/></label>
 {step.prescription.dimensions.includes("reps")&&<><label>RIR (opakování v rezervě, volitelné)<input type="number" min="0" max="10" step="1" value={rir} onChange={e=>setRir(e.target.value)}/></label><label className="check-label"><input type="checkbox" checked={stable} onChange={e=>setStable(e.target.checked)}/> Technika byla stabilní a bez bolesti</label></>}
 <button className="primary" disabled={disabled} onClick={()=>{const actuals:Record<string,Actual>={};for(const d of step.prescription.dimensions){if(values[d]?.trim())actuals[d]={value:Number(values[d]),...(step.prescription[d].unit!==undefined?{unit:step.prescription[d].unit}:{})};}if(recordLoad&&values.load?.trim())actuals.load={value:Number(values.load),unit:"kg"};onSave(actuals,rpe.trim()?Number(rpe):undefined,{...(rir.trim()?{rir:Number(rir)}:{}),...(stable?{techniqueStable:true}:{})});}}>Potvrdit sérii</button></div>;
}
export function AutoPlayer({initial,catalog,onExit,onChange}:{initial:ActiveOpenSet;catalog:Catalog;onExit:()=>void;onChange:()=>Promise<void>}){
 const {content}=useLanguage();
 const name=(step:SetStep|undefined)=>step?content.name(step.exercise):"Konec tréninku";
 const confirmAction=useAppConfirm();
 const [active,setActive]=useState(initial),current=useRef(initial);
 const [running,setRunning]=useState(false),runningRef=useRef(false),busyRef=useRef(false),[busy,setBusy]=useState(false);
 const [guide,setGuide]=useState(false),[settingsOpen,setSettingsOpen]=useState(false),[settings,setSettings]=useState(readAutoSettings),settingsRef=useRef(settings);
 const [error,setError]=useState(""),[note,setNote]=useState(""),[rpe,setRpe]=useState(""),[resume,setResume]=useState(0);
 const resumeRef=useRef(0),last=useRef(0),audio=useRef<AudioContext|undefined>(undefined),live=useRef(true);
 const steps=useMemo(()=>expandOpenSet(initial.workout,initial.library),[initial.workout,initial.library]);
 const state=active.auto!,step=steps[active.results.length],rest=state.phase==="rest"||state.phase==="exercise"&&!!step&&isPauseExercise(step),done=state.phase==="done";
 const following=state.phase==="prepare"||state.phase==="rest"?step:steps[active.results.length+1];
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
  try{const before=current.current,next=await updateAutoSession(before,action);current.current=next;if(live.current){setActive(next);setError("");}
   if(next.auto!.phase==="done"){if(runningRef.current)announce(next);pause();}
   else if(runningRef.current&&(before.auto!.phase!==next.auto!.phase||before.results.length!==next.results.length))announce(next);
   else if(runningRef.current&&settingsRef.current.countdown&&action.type==="tick"&&next.auto!.remainingMs>0&&Math.ceil(next.auto!.remainingMs/1000)<=3&&Math.ceil(before.auto!.remainingMs/1000)>Math.ceil(next.auto!.remainingMs/1000))beep(540);
  }catch(e){if(live.current){pause();setError(e instanceof Error?e.message:String(e));}}finally{busyRef.current=false;if(live.current)setBusy(false);}
 }
 function start(){
  if(busyRef.current||done||guide||settingsOpen)return;
  try{if(settings.sound){audio.current??=new AudioContext();void audio.current.resume().catch(()=>{});}}catch{}
  last.current=performance.now();runningRef.current=true;setRunning(true);setError("");
  const count=state.phase==="prepare"?0:settings.resumeSeconds;
  resumeRef.current=count*1000;setResume(count);
  if(!count)announce(current.current);
 }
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
 const heading=done?"HOTOVO":!running?"POZASTAVENO":resume?"PŘÍPRAVA":state.phase==="prepare"?"PŘÍPRAVA":rest?"ODPOČINEK":state.phase==="manual"?"RUČNÍ ZÁPIS":"CVIČENÍ";
 const timer=resume?resume*1000:state.remainingMs,total=resume?settings.resumeSeconds*1000:state.totalMs;
 const fraction=total?Math.max(0,Math.min(1,timer/total)):0;
 return <section className={"auto-player "+(state.phase==="prepare"||!running||resume?"auto-prepare":rest?"auto-rest":"auto-exercise")} aria-label="Automatický trénink">
 <header className="auto-header"><button type="button" className="icon-button" aria-label="Zpět na Dnes" onClick={exit}><ArrowLeft/></button><div><b>{localized(active.workout.name??active.workout.id)}</b><small>AUTO</small></div><button type="button" className="icon-button" aria-label="Zvuk" aria-pressed={settings.sound} onClick={()=>saveSetting("sound",!settings.sound)}><Volume2/></button><button type="button" className="icon-button" aria-label="Nastavení AUTO" onClick={()=>{pause();setSettingsOpen(true);}}><Settings/></button></header>
 <div className="auto-progress"><span>Úsek {Math.min(active.results.length+1,steps.length)} z {steps.length}</span><span>{remaining.unknown?"Časované části":"Zbývá"} {clock(remaining.ms)}</span><progress max={steps.length} value={active.results.length}/></div>
 {error&&<p role="alert" className="panel">{error}</p>}
 {done?<div className="auto-finish"><h1>Trénink dokončen</h1><p>Aktivní čas {clock(state.activeMs)} · Odpočinek {clock(state.restMs)}</p><p>{active.results.filter(r=>r.status==="completed").length} dokončeno · {active.results.filter(r=>r.status==="skipped").length} přeskočeno</p><label>Poznámka<textarea value={note} onChange={e=>setNote(e.target.value)}/></label><label>RPE tréninku (0–10, volitelné)<input type="number" min="0" max="10" step="any" value={rpe} onChange={e=>setRpe(e.target.value)}/></label><button className="primary" disabled={busy} onClick={async()=>{if(busyRef.current)return;busyRef.current=true;setBusy(true);try{await finishOpenSet(current.current,note,rpe.trim()?Number(rpe):undefined);await onChange();}catch(e){setError(e instanceof Error?e.message:String(e));}finally{busyRef.current=false;setBusy(false);}}}>Uložit trénink</button></div>:<>
 <div className="auto-status">{heading}</div><h1>{state.phase==="rest"?"Pauza":state.phase==="prepare"?"Připrav se":name(step)}</h1>
 {state.phase!=="manual"||resume>0?<div className="auto-clock" role="timer" aria-label={clock(timer)}><svg viewBox="0 0 220 220" aria-hidden="true"><circle cx="110" cy="110" r="97" fill="none" stroke="currentColor" opacity=".16" strokeWidth="7"/><circle cx="110" cy="110" r="97" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeDasharray={String(fraction*609.47)+" 609.47"} transform="rotate(-90 110 110)"/></svg><strong>{clock(timer)}</strong></div>:step&&<ManualEntry key={step.key} step={step} disabled={busy||!running||!!resume} onSave={(actuals,rpe,quality)=>void apply({type:"manual",actuals,rpe,quality})}/>}
 {step&&<button type="button" className="secondary auto-technique" onClick={()=>{pause();setGuide(true);}}><BookOpen/> Technika cviku</button>}
 <div className="auto-next"><small>NÁSLEDUJE</small><b>{state.phase==="exercise"&&step&&Number(step.rest?.value)>0&&following?"Pauza":name(following)}</b></div>
 <div className="auto-controls"><button type="button" disabled={busy||state.phase==="manual"} onClick={()=>{pause();void confirmAction("Spustit aktuální úsek znovu? Dosavadní skutečný čas zůstane zaznamenán.",{accept:"Znovu",danger:false}).then(ok=>{if(ok&&live.current)void apply({type:"restart"});});}}><RotateCcw/><small>Znovu</small></button><button type="button" className="primary auto-play" disabled={!running&&(busy||guide||settingsOpen)} aria-label={running?"Pozastavit trénink":"Pokračovat v tréninku"} onClick={()=>running?pause():start()}>{running?<Pause size={32}/>:<Play size={32}/>}</button><button type="button" disabled={busy} onClick={()=>{pause();void confirmAction("Přeskočit aktuální úsek?",{accept:"Přeskočit"}).then(ok=>{if(ok&&live.current)void apply({type:"skip"});});}}><SkipForward/><small>Další</small></button></div>
 </>}
 <div className="auto-actions">{!done&&<button type="button" className="text-button auto-end" disabled={busy} onClick={()=>{pause();void confirmAction("Ukončit trénink? Neprovedené úseky budou označeny jako přeskočené.",{accept:"Ukončit trénink"}).then(ok=>{if(ok&&live.current)void apply({type:"end"});});}}>Ukončit trénink</button>}<button type="button" className="text-button auto-cancel" disabled={busy} onClick={()=>void discard()}>Zrušit trénink bez uložení</button></div>
 {guide&&step&&<div className="auto-modal" role="dialog" aria-modal="true" aria-label="Technika cviku"><header><h2>{name(step)}</h2><button className="icon-button" aria-label="Zavřít techniku" onClick={()=>setGuide(false)}><X/></button></header><p>Trénink je pozastavený.</p><AutoGuide key={step.key} step={step} active={active} catalog={catalog}/><button className="secondary" onClick={()=>setGuide(false)}>Zavřít techniku</button></div>}
 {settingsOpen&&<div className="auto-modal" role="dialog" aria-modal="true" aria-label="Nastavení AUTO"><header><h2>Nastavení AUTO</h2><button className="icon-button" aria-label="Zavřít nastavení" onClick={()=>setSettingsOpen(false)}><X/></button></header>{([["sound","Zvukové signály"],["voice","České hlasové instrukce"],["vibration","Vibrace"],["wakeLock","Udržet displej aktivní"],["countdown","Odpočet posledních 3 sekund"]] as const).map(([key,label])=><label key={key} className="check-label"><input type="checkbox" checked={settings[key]} onChange={e=>saveSetting(key,e.target.checked)}/>{label}</label>)}<label>Příprava před novým tréninkem<AppSelectField value={settings.prepareSeconds} onChange={e=>saveSetting("prepareSeconds",Number(e.target.value))}>{[0,3,5,10].map(s=><option key={s} value={s}>{s} s</option>)}</AppSelectField></label><label>Příprava při pokračování<AppSelectField value={settings.resumeSeconds} onChange={e=>saveSetting("resumeSeconds",Number(e.target.value))}>{[0,3,5].map(s=><option key={s} value={s}>{s} s</option>)}</AppSelectField></label><p className="muted">Hlas, vibrace a aktivní displej závisejí na podpoře zařízení. Po přerušení se trénink neobnoví sám.</p><button className="primary" onClick={()=>setSettingsOpen(false)}>Hotovo</button></div>}
 </section>;
}
