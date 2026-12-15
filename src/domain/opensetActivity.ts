import {useEffect,useState} from "react";
import {getActiveOpenSet,listOpenSetExecutions,listOpenSetWorkouts,type StoredExecution,type StoredWorkout,type ActiveOpenSet} from "./opensetStore.ts";
import type {Data,OccurrenceRef} from "./data.ts";
import {occurrenceId,projectCalendar,type Occurrence} from "./calendar.ts";
import {isDailyOccurrenceDismissed} from "./dailyTraining.ts";
import {workoutGroup,recommendDuration,type DailyGroup,type GroupContext} from "./workoutGroups.ts";
type Doc=Record<string,any>;
export function workoutKind(w:Doc):Occurrence["kind"]{
 const category=w.app_fitko_category;
 if(["strength","hiit","mobility","table-tennis","football","dive","other"].includes(category))return category;
 const tags=[...(w.sports??[]),...(w.tags??[])].map(String).map(s=>s.toLowerCase().replace(/_/g,"-"));
 if(tags.includes("table-tennis"))return "table-tennis";
 if(tags.includes("football"))return "football";
 if(tags.includes("diving")||tags.includes("dive"))return "dive";
 if(tags.includes("mobility")||tags.includes("stretching"))return "mobility";
 if(tags.includes("hiit"))return "hiit";
 if(tags.some(t=>["strength","resistance","powerlifting","bodybuilding"].includes(t)))return "strength";
 return "other";
}
export const localDay=(iso:string)=>{const d=new Date(iso);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");};
export type NativeOccurrence=Occurrence&{openSetExecutionId?:string;ref?:OccurrenceRef};
export function executionOccurrences(runs:StoredExecution[]):NativeOccurrence[]{
 return runs.map(r=>{
 const d=r.document,date=localDay(d.completed_at),auto=d.app_fitko_auto;
 const elapsed=auto&&typeof auto.activeMs==="number"&&typeof auto.restMs==="number"?auto.activeMs+auto.restMs:Date.parse(d.completed_at)-Date.parse(d.started_at);
 return {id:"openset:"+r.id,openSetExecutionId:r.id,ref:r.calendarOccurrence,date,originalDate:date,title:String(r.workout.name??r.workout.id),kind:workoutKind(r.workout),status:"completed",actualDurationMin:Math.round(elapsed/60000*10)/10,...(typeof d.app_fitko_session_rpe==="number"?{actualRpe:d.app_fitko_session_rpe}:{})};
 });
}
export function projectNative(data:Pick<Data,"events"|"sessions"|"dailyTraining">,native:NativeOccurrence[],start:string,end:string,includeDismissed=false):NativeOccurrence[]{
 const byOccurrence=new Map<string,NativeOccurrence>();
 const oldSessions=new Set(data.sessions.flatMap(s=>s.calendarOccurrence?[occurrenceId(s.calendarOccurrence.eventId,s.calendarOccurrence.originalDate)]:[]));
 const events=data.events.map(e=>{let overrides=e.overrides;for(const run of native){if(run.ref?.eventId!==e.id)continue;const key=occurrenceId(e.id,run.ref.originalDate);if(byOccurrence.has(key)||oldSessions.has(key))continue;byOccurrence.set(key,run);overrides={...overrides,[run.ref.originalDate]:{...overrides?.[run.ref.originalDate],status:"completed",date:run.date,title:overrides?.[run.ref.originalDate]?.title??run.title,actualDurationMin:run.actualDurationMin,actualRpe:run.actualRpe}};}return overrides===e.overrides?e:{...e,overrides};});
 const originals=new Map(data.events.map(e=>[e.id,e])),represented=new Set<string>();
 const out:NativeOccurrence[]=projectCalendar(events,data.sessions,start,end).map(e=>{const run=byOccurrence.get(e.id),event=e.event&&originals.get(e.event.id);if(!run)return {...e,event};represented.add(run.id);return {...e,event,kind:run.kind,openSetExecutionId:run.openSetExecutionId,ref:run.ref};});
 for(const r of native)if(!represented.has(r.id)&&r.date>=start&&r.date<=end)out.push(r);
 return out.map(e=>!includeDismissed&&isDailyOccurrenceDismissed(data,e)?{...e,status:"cancelled" as const}:e).sort((a,b)=>a.date.localeCompare(b.date)||(a.time??"").localeCompare(b.time??"")||a.title.localeCompare(b.title,"cs"));
}
export type NativeChoice={plan:StoredWorkout;kind:Occurrence["kind"];group?:DailyGroup};
export function nativeChoices(plans:StoredWorkout[],runs:StoredExecution[],entries:Occurrence[],date:string,context:GroupContext={}):NativeChoice[]{
 const linked=new Set(entries.filter(e=>e.date===date&&e.status!=="cancelled").flatMap(e=>e.event?.openSetWorkoutId?[e.event.openSetWorkoutId]:[])),last=new Map<string,number>(),done=new Set<string>(),blocked=new Set<string>();
 const groupOf=(p:StoredWorkout)=>workoutGroup(p.document,workoutKind(p.document));
 for(const p of plans)if(linked.has(p.id)){const g=groupOf(p);if(g)blocked.add(g.id);}
 for(const r of runs){
  last.set(r.planId,Math.max(last.get(r.planId)??0,Date.parse(r.document.completed_at)));
  if(localDay(r.document.completed_at)===date){
   done.add(r.planId);
   const p=plans.find(p=>p.id===r.planId),g=p?groupOf(p):undefined,snapshot=workoutGroup(r.workout,workoutKind(r.workout));
   if(g)blocked.add(g.id);if(snapshot)blocked.add(snapshot.id);
  }
 }
 const eligible=plans.filter(p=>p.document.app_fitko_schedule==="regular"&&!linked.has(p.id)&&!done.has(p.id)).sort((a,b)=>(last.get(a.id)??0)-(last.get(b.id)??0)||String(a.document.name).localeCompare(String(b.document.name),"cs")||a.id.localeCompare(b.id));
 let strength=entries.some(e=>e.kind==="strength"&&e.date===date&&e.status!=="cancelled")||runs.some(r=>localDay(r.document.completed_at)===date&&workoutKind(r.workout)==="strength");
 const grouped=new Map<string,StoredWorkout[]>();
 for(const p of eligible){const g=groupOf(p);if(g&&workoutKind(p.document)!=="strength"){const list=grouped.get(g.id)??[];list.push(p);grouped.set(g.id,list);}}
 const out:NativeChoice[]=[],seen=new Set<string>();
 for(const p of eligible){
  const kind=workoutKind(p.document);
  if(kind==="strength"){if(!strength){out.push({plan:p,kind});strength=true;}continue;}
  const g=groupOf(p);
  if(!g){out.push({plan:p,kind});continue;}
  if(seen.has(g.id)||blocked.has(g.id))continue;seen.add(g.id);
  const rec=recommendDuration(g.area,entries,date,context);if(rec.rest)continue;
  const options=grouped.get(g.id)!.sort((a,b)=>groupOf(a)!.minutes-groupOf(b)!.minutes||(last.get(a.id)??0)-(last.get(b.id)??0)||a.id.localeCompare(b.id));
  const plan=rec.short?options[0]:options[options.length-1],chosen=groupOf(plan)!;
  out.push({plan,kind,group:{id:g.id,label:chosen.label,options,minutes:chosen.minutes,reason:rec.reason+(options.length===1?" · K dispozici je jediná varianta":"")}});
 }
 return out;
}
// Calendar-linked plans use the same group rules on Dnes. The calendar
// itself remains authoritative; do not rewrite or cancel its occurrences.
export function scheduledDashboardChoices(plans:StoredWorkout[],runs:StoredExecution[],entries:Occurrence[],date:string,context:GroupContext={},manualIds:ReadonlySet<string>=new Set()){
 const byId=new Map(plans.map(p=>[p.id,p]));
 const info=(p:StoredWorkout)=>workoutGroup(p.document,workoutKind(p.document));
 const linkedPlan=(e:Occurrence)=>e.event?.openSetWorkoutId?byId.get(e.event.openSetWorkoutId):undefined;
 const completed=new Set<string>();
 for(const e of entries)if(e.date===date&&e.status==="completed"){const p=linkedPlan(e),g=p&&info(p);if(g)completed.add(g.id);}
 for(const r of runs)if(localDay(r.document.completed_at)===date){const p=byId.get(r.planId),g=p&&info(p),snapshot=workoutGroup(r.workout,workoutKind(r.workout));if(g)completed.add(g.id);if(snapshot)completed.add(snapshot.id);}
 const remaining:Occurrence[]=[],buckets=new Map<string,{plan:StoredWorkout;entry:Occurrence}[]>();
 const pinnedGroups=new Set<string>();
 for(const e of entries)if(e.date===date&&["planned","confirmed"].includes(e.status)){const p=linkedPlan(e),g=p&&info(p);if(p&&g&&manualIds.has(p.id))pinnedGroups.add(g.id);}
 const pinnedSeen=new Set<string>();
 for(const e of entries)if(e.date===date&&["planned","confirmed"].includes(e.status)){
  const p=linkedPlan(e),g=p&&info(p);
  if(p&&manualIds.has(p.id)){if(!pinnedSeen.has(p.id)){remaining.push(e);pinnedSeen.add(p.id);}continue;}
  if(!p||!g||workoutKind(p.document)==="strength"){remaining.push(e);continue;}
  if(pinnedGroups.has(g.id))continue;
  if(completed.has(g.id))continue;
  const list=buckets.get(g.id)??[];if(!list.some(x=>x.plan.id===p.id))list.push({plan:p,entry:e});buckets.set(g.id,list);
 }
 const groups:{plan:StoredWorkout;group:DailyGroup;links:Map<string,Occurrence>}[]=[];
 for(const [id,list] of buckets){
  const first=info(list[0].plan)!,rec=recommendDuration(first.area,entries,date,context);
  if(rec.rest)continue;
  // A single explicitly scheduled variant stays scheduled; if multiple variants
  // are scheduled, select among them and keep the chosen occurrence reference.
  list.sort((a,b)=>info(a.plan)!.minutes-info(b.plan)!.minutes||a.plan.id.localeCompare(b.plan.id));
  const plan=(rec.short?list[0]:list[list.length-1]).plan,g=info(plan)!;
  groups.push({plan,group:{id,label:g.label,options:list.map(x=>x.plan),minutes:g.minutes,reason:rec.reason+(list.length===1?" · Varianta z kalendáře":"")},links:new Map(list.map(x=>[x.plan.id,x.entry]))});
 }
 return {remaining,groups};
}
export function useOpenSetActivity(){
 const [plans,setPlans]=useState<StoredWorkout[]>([]),[runs,setRuns]=useState<StoredExecution[]>([]),[active,setActive]=useState<ActiveOpenSet>(),[error,setError]=useState(false);
 useEffect(()=>{let mounted=true,seq=0;const refresh=()=>{const n=++seq;void Promise.all([listOpenSetWorkouts(),listOpenSetExecutions(),getActiveOpenSet()]).then(([p,r,a])=>{if(mounted&&n===seq){setPlans(p);setRuns(r);setActive(a);setError(false);}}).catch(()=>{if(mounted&&n===seq)setError(true);});};refresh();window.addEventListener("fitko-openset-changed",refresh);window.addEventListener("focus",refresh);return()=>{mounted=false;window.removeEventListener("fitko-openset-changed",refresh);window.removeEventListener("focus",refresh);};},[]);
 return {plans,runs,active,error,occurrences:executionOccurrences(runs)};
}
