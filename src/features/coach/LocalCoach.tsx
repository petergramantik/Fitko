import {useState} from "react";
import type {Data} from "../../domain/data";
import {addDays,fmt} from "../../domain/date";
import {useOpenSetActivity,projectNative} from "../../domain/opensetActivity";
import {currentHealth} from "../../engine/currentHealth";
import {localModel,summarizeWeek} from "./localModel";
export function LocalCoach({data,date}:{data:Data;date:string;write:(fn:(data:Data)=>Data)=>Promise<boolean>}){
 const activity=useOpenSetActivity(),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[summary,setSummary]=useState("");
 const start=addDays(date,-6),entries=projectNative(data,activity.occurrences,start,addDays(date,7));
 const completed=entries.filter(e=>e.date<=date&&e.status==="completed"&&e.kind==="strength"),future=entries.filter(e=>e.date>=date&&e.status!=="completed"&&e.status!=="cancelled"&&e.kind==="strength");
 const health=currentHealth(data,date);
 return <section className="page-section"><h1>Trenér</h1><div className="panel"><h2>Naplánované silové tréninky</h2>{future.length?future.map(e=><p key={e.id}>{fmt(e.date)} · {e.title}</p>):<p>Naplánuj své tréninky v Kalendáři.</p>}</div><div className="panel"><h2>Posledních 7 dní</h2><p>{fmt(start)} až {fmt(date)} · {completed.length} silových tréninků · {Math.round(completed.reduce((n,e)=>n+(e.actualDurationMin??0),0))} zaznamenaných minut</p>{(health.ill||health.areas.size>0)&&<p className="guide-focus">Při nemoci nebo zdravotním omezení zvyšování zátěže odlož.</p>}<p className="muted">Automatické zvyšování zátěže je při přestavbě pozastavené; nejprve je nutné ověřit nativní záznamy OpenSet.</p></div><div className="panel"><h2>Souhrn místní AI</h2><button disabled={busy||activity.error} onClick={async()=>{setBusy(true);setMessage("");try{const model=localModel();if(!model||await model.availability()==="unavailable")throw Error("Místní AI není dostupná.");setSummary(await summarizeWeek(model,JSON.stringify({pocetSilovychTreninku:completed.length,zaznamenaneMinuty:completed.reduce((n,e)=>n+(e.actualDurationMin??0),0)})));}catch(e){setMessage(e instanceof Error?e.message:"Souhrn nelze vytvořit.");}finally{setBusy(false);}}}>Vytvořit souhrn</button>{summary&&<p>{summary}</p>}{message&&<p role="status">{message}</p>}</div></section>;
}
