import {bodyTrendSummary} from "./bodyComposition.ts";
import {expandOpenSet} from "./opensetEngine.ts";
import {exerciseIdentity} from "./fitplus.ts";
import type {ExerciseLibrary} from "./opensetValidation.ts";
import type {Data} from "./data.ts";
type Doc=Record<string,any>;
export type VariantSelection=Record<string,string>;
export type SessionChoice={token:string;variants:VariantSelection};
// Explicitly reviewed bilateral movement alternatives; no broad name-based inference.
const equivalents:Record<string,string[]>={back_squat:["goblet_squat","fitko_landmine_squat","fitko_kb_goblet_squat"],goblet_squat:["back_squat"],bench_press:["dumbbell_bench_press","fedb_incline_dumbbell_press"],fedb_incline_dumbbell_press:["dumbbell_bench_press","bench_press"],dumbbell_bench_press:["bench_press","fedb_incline_dumbbell_press"],romanian_deadlift:["fedb_romanian_deadlift"],fedb_romanian_deadlift:["romanian_deadlift"],fitko_dead_bug:["fitko_bird_dog"],fitko_bird_dog:["fitko_dead_bug"]};
const bilateral=new Set(["back_squat","goblet_squat","fitko_landmine_squat","fitko_kb_goblet_squat","bench_press","dumbbell_bench_press","fedb_incline_dumbbell_press","romanian_deadlift","fedb_romanian_deadlift"]);
const perHand=new Set(["dumbbell_bench_press","fedb_incline_dumbbell_press","romanian_deadlift"]);
export function dashboardBody(data:Data,date:string){
 const series=bodyTrendSummary(data,date).series;
 const item=(key:string)=>{const s=series.find(t=>t.key===key);if(!s)return undefined;const prior=s.points.at(-2),delta=prior?Number((s.latest.value-prior.value).toFixed(4)):undefined;return {value:s.latest.value,unit:s.unit,date:s.latest.date,trend:delta===undefined?undefined:Math.sign(delta)};};
 const kg=item("muscleKg"),percent=item("musclePercent");
 return {weight:item("weight"),fat:item("fat"),muscle:kg&&(!percent||kg.date>=percent.date)?kg:percent};
}
export function planRows(doc:Doc,library:ExerciseLibrary,base:ExerciseLibrary){
 const result:{key:string;exercise:ExerciseLibrary["exercises"][number];sets:Doc[];alternatives:ExerciseLibrary["exercises"]}[]=[];
 for(const [bi,b] of doc.blocks.entries())for(const [si,s] of b.series.entries())for(const [ei,e] of s.exercises.entries()){
 const ex=library.exercises.find(x=>x.id===e.exercise_id);if(!ex)continue;
 const canonical=base.exercises.find(x=>x.id===ex.id);
 const compatible=canonical&&exerciseIdentity(canonical)===exerciseIdentity(ex);
 const simple=s.execution_mode==="SEQUENTIAL"&&(!s.rounds||s.rounds.type==="fixed"&&s.rounds.value===1)&&e.sets.every((p:Doc)=>p.dimensions.every((d:string)=>["reps","load"].includes(d))&&p.dimensions.includes("reps"));
 const alternatives=compatible&&simple&&bilateral.has(ex.id)?(equivalents[ex.id]??[]).flatMap(id=>{const target=base.exercises.find(x=>x.id===id),local=library.exercises.find(x=>x.id===id);return target&&(!local||exerciseIdentity(local)===exerciseIdentity(target))?[local??target]:[]}):[];
 result.push({key:[bi,si,ei].join(":"),exercise:ex,sets:e.sets,alternatives});
 }return result;
}
export function sessionVariant(doc:Doc,library:ExerciseLibrary,base:ExerciseLibrary,variants:VariantSelection){
 const next=structuredClone(doc),rows=planRows(doc,library,base),definitions=[...library.exercises];
 for(const [key,id] of Object.entries(variants)){
  const row=rows.find(r=>r.key===key),target=row?.alternatives.find(e=>e.id===id);if(!row||!target)throw Error("Varianta cviku již není dostupná");
  const [bi,si,ei]=key.split(":").map(Number),entry=next.blocks[bi].series[si].exercises[ei];
  entry.exercise_id=id;delete entry.note;
  entry.sets=entry.sets.map((set:Doc)=>({dimensions:["reps"],reps:structuredClone(set.reps),...(set.rest_after?{rest_after:structuredClone(set.rest_after)}:{}),app_fitko_record_load:perHand.has(id)?"per_hand":"total"}));
  if(!definitions.some(e=>e.id===id))definitions.push(target);
 }
 const used=new Set(next.blocks.flatMap((b:Doc)=>b.series.flatMap((s:Doc)=>s.exercises.map((e:Doc)=>e.exercise_id))));
 // Snapshot only: do not install or overwrite a library under an existing version.
 const snapshot={...library,exercises:definitions.filter(e=>used.has(e.id)).map(e=>{const copy={...e} as typeof e & Doc;for(const k of ["progressions","regressions","variations"])if(Array.isArray(copy[k]))copy[k]=copy[k].filter((id:string)=>used.has(id));return copy;})};
 if(Object.keys(variants).length)next.x_extensions=[...new Set([...(next.x_extensions??[]),"app_fitko"])];
 expandOpenSet(next,snapshot);return {document:next,library:snapshot};
}
