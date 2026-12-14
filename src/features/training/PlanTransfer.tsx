import { useState } from "react";
import { Share2, Download, Copy } from "lucide-react";
import { addSharedPlan, type SharedPlan } from "../../domain/sharedPlan";
import type { Data } from "../../domain/data";
import { migrateLegacyPlan } from "./legacyMigration";
export type PlanWrite=(update:(d:Data)=>Data)=>Promise<boolean>;
export function PlanTransfer({entry,write}:{entry:SharedPlan;write:PlanWrite}){
 const [message,setMessage]=useState(""),[busy,setBusy]=useState(false),[prepared,setPrepared]=useState<{key:string;file:File}>();
 const key=JSON.stringify(entry);
 const ready=prepared?.key===key?prepared.file:undefined;
 async function file(){return new File([await migrateLegacyPlan(entry.plan)],entry.plan.name.replace(/[^\p{L}\p{N} -]/gu,"_")+".fitko",{type:"application/zip"});}
 function download(f:File){const url=URL.createObjectURL(f);const a=document.createElement("a");a.href=url;a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 async function prepare(exportOnly:boolean){setBusy(true);setMessage("");try{const f=await file();if(exportOnly){download(f);setMessage("Balíček FITKO 2.0 připraven ke stažení.");}else{setPrepared({key,file:f});setMessage("Balíček připraven. Nyní jej můžeš sdílet.");}}catch(e){setMessage(e instanceof Error?e.message:"Balíček nelze vytvořit.");}finally{setBusy(false);}}
 async function share(){if(!ready){await prepare(false);return;}try{if(navigator.canShare?.({files:[ready]}))await navigator.share({files:[ready],title:entry.plan.name});else download(ready);}catch(e){if(!(e instanceof DOMException&&e.name==="AbortError"))setMessage("Sdílení se nezdařilo. Použij Export.");}}
 return <><div className="workout-actions"><button type="button" className="text-button" disabled={busy} onClick={()=>void share()}><Share2 size={16}/> {ready?"Odeslat balíček":"Sdílet plán"}</button><button type="button" className="text-button" disabled={busy} onClick={()=>void prepare(true)}><Download size={16}/> Exportovat plán</button><button type="button" className="text-button" disabled={busy} onClick={async()=>{const copy={...entry,plan:{...entry.plan,name:entry.plan.name+" – kopie"}} as SharedPlan;setMessage(await write(d=>addSharedPlan(d,copy))?"Kopie vytvořena.":"Kopii se nepodařilo uložit.");}}><Copy size={16}/> Vytvořit kopii</button></div><p className="muted">Sdílení a export vytvářejí samostatný balíček FITKO 2.0 včetně dostupné techniky a ikony. Adaptivní sestava se přenáší jako aktuální snímek.</p>{busy&&<p role="status">Připravuji balíček…</p>}{message&&<p role="status">{message}</p>}</>;
}
