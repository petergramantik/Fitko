import type {PortableRun} from "./fitkoV2Store.ts";
import type {Occurrence} from "./calendar.ts";
import type {Manifest} from "./fitkoV2.ts";
export function portableKind(m:Manifest):Occurrence["kind"]{
 const {category,sport}=m.plan;
 if(["strength","hiit","mobility"].includes(category))return category as "strength"|"hiit"|"mobility";
 if(category==="footwork"||category==="table-tennis"||sport==="table-tennis")return "table-tennis";
 if(sport==="football"||sport==="dive")return sport;
 return "other";
}
function localDate(ms:number){const d=new Date(ms);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");}
export function portableOccurrences(runs:PortableRun[]):Occurrence[]{
 return runs.flatMap(r=>{if(r.finishedAt===undefined||!Number.isFinite(r.finishedAt))return [];
 const date=localDate(r.finishedAt),v=r.manifest.plan.variants.find((x:Manifest)=>x.id===r.variantId);
 const rpe=r.feedback.rpe;return [{id:"portable:"+r.id,originalDate:date,date,title:r.manifest.plan.name+(v?" · "+v.name:""),kind:portableKind(r.manifest),status:"completed" as const,actualDurationMin:typeof r.durationMin==="number"&&Number.isFinite(r.durationMin)&&r.durationMin>0?r.durationMin:undefined,actualRpe:typeof rpe==="number"&&Number.isFinite(rpe)&&rpe>=0&&rpe<=10?rpe:undefined}];});
}
