import type {PortableRun} from "./fitkoV2Store.ts";
import {occurrenceId,projectCalendar,type Occurrence} from "./calendar.ts";
import type {Data} from "./data.ts";
import type {Manifest} from "./fitkoV2.ts";
export function portableKind(m:Manifest):Occurrence["kind"]{
 const {category,sport}=m.plan;
 if(["strength","hiit","mobility"].includes(category))return category as "strength"|"hiit"|"mobility";
 if(category==="footwork"||category==="table-tennis"||sport==="table-tennis")return "table-tennis";
 if(sport==="football"||sport==="dive")return sport;
 return "other";
}
function localDate(ms:number){const d=new Date(ms);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");}
export type PortableOccurrence=Occurrence&{portableRef?:PortableRun["calendarOccurrence"];portableRunId?:string};
export function portableOccurrences(runs:PortableRun[]):PortableOccurrence[]{
 return runs.flatMap(r=>{if(r.finishedAt===undefined||!Number.isFinite(r.finishedAt))return [];
 const date=localDate(r.finishedAt),v=r.manifest.plan.variants.find((x:Manifest)=>x.id===r.variantId);
 const rpe=r.feedback.rpe;return [{id:"portable:"+r.id,portableRef:r.calendarOccurrence,portableRunId:r.id,originalDate:date,date,title:r.manifest.plan.name+(v?" · "+v.name:""),kind:portableKind(r.manifest),status:"completed" as const,actualDurationMin:typeof r.durationMin==="number"&&Number.isFinite(r.durationMin)&&r.durationMin>0?r.durationMin:undefined,actualRpe:typeof rpe==="number"&&Number.isFinite(rpe)&&rpe>=0&&rpe<=10?rpe:undefined}];});
}

export function projectWithPortable(data:Pick<Data,"events"|"sessions">,portable:PortableOccurrence[],start:string,end:string):Occurrence[]{
 const base=projectCalendar(data.events,data.sessions,start,end),linked=new Map<string,PortableOccurrence>();for(const p of portable){if(p.portableRef){const key=occurrenceId(p.portableRef.eventId,p.portableRef.originalDate);if(!linked.has(key))linked.set(key,p);}}
 const represented=new Set<string>();const result=base.flatMap(e=>{const p=linked.get(e.id);if(!p||!e.event?.portablePlan)return [e];represented.add(p.id);return p.date>=start&&p.date<=end?[{...e,date:p.date,status:"completed" as const,actualDurationMin:p.actualDurationMin,actualRpe:p.actualRpe,kind:p.kind}]:[];});
 for(const p of portable)if(!represented.has(p.id)&&p.date>=start&&p.date<=end)result.push(p);
 return result.sort((a,b)=>a.date.localeCompare(b.date)||(a.time??"").localeCompare(b.time??"")||a.title.localeCompare(b.title,"cs"));
}
