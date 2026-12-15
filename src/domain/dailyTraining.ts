import type {Data,DailyTrainingSelection,DailyTrainingDismissal,CalendarEvent} from "./data.ts";
import type {Occurrence} from "./calendar.ts";
import type {StoredWorkout} from "./opensetStore.ts";
import {workoutGroup} from "./workoutGroups.ts";
import {seconds,expandOpenSet} from "./opensetEngine.ts";
import type {ExerciseLibrary} from "./opensetValidation.ts";

export function dailySelection(data:Pick<Data,"dailyTraining">,date:string):DailyTrainingSelection{
 return data.dailyTraining?.find(d=>d.date===date)??{date,dismissed:[],manualIds:[]};
}
function writeSelection(data:Data,selection:DailyTrainingSelection):Data{
 return {...data,dailyTraining:[...(data.dailyTraining??[]).filter(d=>d.date!==selection.date),selection].sort((a,b)=>a.date.localeCompare(b.date))};
}
export function dailyCardKey(plan:StoredWorkout,kind:string,rotation=false){
 const group=workoutGroup(plan.document,kind);
 return rotation&&kind==="strength"?"rotation:strength":group&&kind!=="strength"?"group:"+group.id:"plan:"+plan.id;
}
export function dismissDaily(data:Data,date:string,item:DailyTrainingDismissal){
 const s=dailySelection(data,date);
 return writeSelection(data,{...s,dismissed:[...s.dismissed.filter(d=>d.key!==item.key),{...item,occurrenceIds:[...new Set(item.occurrenceIds)]}]});
}
export function restoreDaily(data:Data,date:string,key:string){
 const s=dailySelection(data,date);
 if(!s.dismissed.some(d=>d.key===key))return data;
 return writeSelection(data,{...s,dismissed:s.dismissed.filter(d=>d.key!==key)});
}
export function isDailyOccurrenceDismissed(data:Pick<Data,"dailyTraining">,entry:Occurrence){
 return entry.status!=="completed"&&dailySelection(data,entry.date).dismissed.some(d=>d.occurrenceIds.includes(entry.id));
}
export function plannedMinutes(plan:StoredWorkout,library?:ExerciseLibrary){
 const manual=plan.document.app_fitko_catalog?.minutes;
 if(typeof manual==="number"&&Number.isFinite(manual)&&manual>0&&manual<=1440)return {minutes:Math.ceil(manual),estimated:false};
 const d=plan.document.duration;
 const explicit=d&&seconds({type:"fixed",...d});
 if(explicit&&Number.isFinite(explicit))return {minutes:Math.max(1,Math.ceil(explicit/60)),estimated:false};
 if(library)try{
  const steps=expandOpenSet(plan.document,library);let total=0;
  for(const [i,s] of steps.entries()){
   const work=seconds(s.prescription.duration);
   if(work===undefined||s.prescription.dimensions.length!==1||s.prescription.dimensions[0]!=="duration")throw Error("Unknown work time");
   total+=work;
   if(i<steps.length-1&&s.rest){const rest=seconds(s.rest);if(rest===undefined)throw Error("Unknown rest");total+=rest;}
  }
  if(total>0)return {minutes:Math.max(1,Math.ceil(total/60)),estimated:false};
 }catch{}
 return {minutes:60,estimated:true};
}
export function addDaily(data:Data,date:string,plan:StoredWorkout,kind:Occurrence["kind"],title:string,entries:Occurrence[],plans:StoredWorkout[],kindOf:(p:StoredWorkout)=>string,eventId:string,library?:ExerciseLibrary):Data{
 const s=dailySelection(data,date),key=dailyCardKey(plan,kind);
 const group=workoutGroup(plan.document,kind);
 const related=(p:StoredWorkout)=>p.id===plan.id||!!group&&workoutGroup(p.document,kindOf(p))?.id===group.id;
 if(entries.some(e=>e.date===date&&e.status==="completed"&&e.event?.openSetWorkoutId===plan.id))return data;
 const existing=entries.find(e=>e.date===date&&["planned","confirmed"].includes(e.status)&&e.event?.openSetWorkoutId===plan.id);
 const duration=plannedMinutes(plan,library);
 const event:CalendarEvent={id:eventId,title,kind:kind==="hiit"||kind==="mobility"?"other":kind,date,openSetWorkoutId:plan.id,durationMin:duration.minutes,intensity:"moderate",recurrence:"none",note:duration.estimated?"Ručně přidáno na Dnes. Délka je výchozí odhad (60 min).":"Ručně přidáno na Dnes."};
 const manualIds=[...s.manualIds.filter(id=>!plans.some(p=>p.id===id&&related(p))&&id!==plan.id),plan.id];
 const dismissed=s.dismissed.filter(d=>d.key!==key&&!(kind==="strength"&&d.key==="rotation:strength")&&!(existing&&d.occurrenceIds.includes(existing.id)));
 return writeSelection({...data,events:existing?data.events:[...data.events,event]},{...s,manualIds,dismissed});
}
