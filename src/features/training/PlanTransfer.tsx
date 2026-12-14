import { useState } from "react";
import { Share2, Download, Copy } from "lucide-react";
import { addSharedPlan, decodePlan, encodePlan, type SharedPlan } from "../../domain/sharedPlan";
import type { Data } from "../../domain/data";
export type PlanWrite=(update:(d:Data)=>Data)=>Promise<boolean>;
export function PlanTransfer({entry,write}:{entry:SharedPlan;write:PlanWrite}){
 const [message,setMessage]=useState("");
 const file=()=>new File([encodePlan(entry)],entry.plan.name.replace(/[^\p{L}\p{N} -]/gu,"_")+".fitko",{type:"application/json"});
 const download=()=>{const f=file();const url=URL.createObjectURL(f);const a=document.createElement("a");a.href=url;a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 const share=async()=>{try{const f=file();if(navigator.canShare?.({files:[f]}))await navigator.share({files:[f],title:entry.plan.name});else download();}catch(e){if(!(e instanceof DOMException&&e.name==="AbortError"))setMessage("Sdílení se nezdařilo. Použij Export.");}};
 return <><div className="workout-actions"><button type="button" className="text-button" onClick={()=>void share()}><Share2 size={16}/> Sdílet plán</button><button type="button" className="text-button" onClick={download}><Download size={16}/> Exportovat plán</button><button type="button" className="text-button" onClick={async()=>{const copy={...entry,plan:{...entry.plan,name:entry.plan.name+" – kopie"}} as SharedPlan;setMessage(await write(d=>addSharedPlan(d,copy))?"Kopie vytvořena.":"Kopii se nepodařilo uložit.");}}><Copy size={16}/> Vytvořit kopii</button></div>{message&&<p role="status">{message}</p>}</>;
}
export function ImportPlan({write}:{write:PlanWrite}){
 const [message,setMessage]=useState("");
 return <div><label className="stack-label">Importovat tréninkový plán (.fitko)<input type="file" accept=".fitko,.json,application/json" onChange={async e=>{const input=e.currentTarget;const f=input.files?.[0];if(!f)return;try{if(f.size>1000000)throw Error("Soubor je příliš velký");const entry=decodePlan(await f.text());if(confirm("Importovat jako nový plán: "+entry.plan.name+"?"))setMessage(await write(d=>addSharedPlan(d,entry))?"Plán importován.":"Import se nepodařilo uložit.");}catch{setMessage("Neplatný nebo nepodporovaný soubor plánu.");}finally{input.value="";}}}/></label>{message&&<p role="status">{message}</p>}</div>;
}
