import {useState,useEffect} from "react";
import type {Data} from "../../domain/data";
import {addDays,fmt} from "../../domain/date";
import {useLocalPlans} from "../../domain/useLocalPlans";
import {usePortableActivity} from "../../domain/usePortableActivity";
import {projectWithPortable} from "../../domain/fitkoActivity";
import {localProgression,type LocalProgression} from "../../domain/localPlanProgression";
import {lastProgressionUndo,type ProgressionUndo} from "../../domain/fitkoV2Store";
import {applyCoachSuggestion,undoCoachSuggestion} from "../../domain/localCoachActions";
import {currentHealth} from "../../engine/currentHealth";
import {loadLabels} from "../../domain/training";
import {localModel,summarizeWeek} from "./localModel";
export function LocalCoach({data,date,write}:{data:Data;date:string;write:(fn:(data:Data)=>Data)=>Promise<boolean>}){
 const local=useLocalPlans(),activity=usePortableActivity(),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[summary,setSummary]=useState("");
 const [undo,setUndo]=useState<ProgressionUndo>();
 useEffect(()=>{let mounted=true;const refresh=()=>void lastProgressionUndo().then(v=>{if(mounted)setUndo(v);}).catch(()=>{});refresh();window.addEventListener("fitko-portable-changed",refresh);return()=>{mounted=false;window.removeEventListener("fitko-portable-changed",refresh);};},[]);
 const start=addDays(date,-6),entries=projectWithPortable(data,activity.occurrences,start,addDays(date,7));
 const completed=entries.filter(e=>e.date<=date&&e.status==="completed"&&e.kind==="strength");
 const future=entries.filter(e=>e.date>=date&&e.status!=="completed"&&e.status!=="cancelled"&&e.kind==="strength");
 const suggestions=local.error||activity.error?[]:localProgression(data,local.plans,activity.runs,date);
 const health=currentHealth(data,date);
 async function apply(s:LocalProgression){setBusy(true);setMessage("");try{
  await applyCoachSuggestion(data,date,s);setMessage("Cílová zátěž byla upravena.");
 }catch(e){setMessage(e instanceof Error?e.message:"Změnu se nepodařilo uložit.");}finally{setBusy(false);}}
 return <section className="page-section"><h1>Trenér</h1>
 <div className="panel"><h2>Naplánované silové tréninky</h2>{future.length?future.map(e=><p key={e.id}>{fmt(e.date)} · {e.title}</p>):<p className="muted">Naplánuj své tréninky v Kalendáři.</p>}</div>
 <div className="panel"><h2>Posledních 7 dní</h2><p>{fmt(start)} až {fmt(date)} · {completed.length} silových tréninků · {Math.round(completed.reduce((n,e)=>n+(e.actualDurationMin??0),0))} zaznamenaných minut</p>{(health.ill||health.areas.size>0)&&<p className="guide-focus">Při nemoci nebo zdravotním omezení zvyšování zátěže odlož.</p>}
 {local.error||activity.error?<p role="alert">Plány nebo výsledky nelze načíst.</p>:!suggestions.length?<p className="muted">Pro zvýšení zátěže musí být ve všech sériích doložena horní hranice opakování, RIR alespoň 2, stabilní technika a vhodná dostupná zátěž. Zatím není ověřený přírůstek do 10 %.</p>:suggestions.map(s=><article key={s.packageId+":"+s.variantId+":"+s.blockId} className="personal-slot"><h3>{s.exerciseName}</h3><p>{s.planName} · {s.previousWeight} → {s.weight} {loadLabels[s.unit]} · {s.target} opakování</p><button disabled={busy} onClick={()=>void apply(s)}>Použít v plánu</button></article>)}{undo&&local.plans.some(p=>p.id===undo.suggestion.packageId&&p.versionToken===undo.versionToken)&&<button disabled={busy||!!activity.active} onClick={async()=>{setBusy(true);try{await undoCoachSuggestion(data);setMessage("Předchozí cílová zátěž byla obnovena.");}catch(e){setMessage(e instanceof Error?e.message:"Změnu nelze vrátit.");}finally{setBusy(false);}}}>Vrátit poslední úpravu</button>}<label className="check-label"><input type="checkbox" checked={data.coachAuto??false} onChange={e=>{const enabled=e.target.checked;void write(d=>({...d,coachAuto:enabled}));}}/> Automaticky použít ověřený přírůstek zátěže</label><p className="muted">Nejvýše jedna změna týdně při příznivém denním stavu, bez aktivního tréninku a s ověřeným přírůstkem do 10 %.</p></div>
 <div className="panel"><h2>Souhrn místní AI</h2><button disabled={busy} onClick={async()=>{setBusy(true);try{const model=localModel();if(!model||await model.availability()==="unavailable")throw Error("Místní AI není dostupná.");setSummary(await summarizeWeek(model,JSON.stringify({pocetSilovychTreninku:completed.length,zaznamenaneMinuty:completed.reduce((n,e)=>n+(e.actualDurationMin??0),0),cvikySNalezenouProgresi:suggestions.length})));}catch(e){setMessage(e instanceof Error?e.message:"Souhrn nelze vytvořit.");}finally{setBusy(false);}}}>Vytvořit souhrn</button>{summary&&<p>{summary}</p>}</div>{message&&<p role="status">{message}</p>}</section>;
}
