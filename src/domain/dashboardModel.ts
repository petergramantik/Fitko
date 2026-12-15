import type {ExercisePlanNote} from "./exerciseText.ts";
import type {GroupRecommendation} from "./workoutGroups.ts";
import {bodyTrendSummary} from "./bodyComposition.ts";
import {dayNumber} from "./date.ts";
import {expandOpenSet} from "./opensetEngine.ts";
import {exerciseIdentity} from "./fitplus.ts";
import type {ExerciseLibrary} from "./opensetValidation.ts";
import type {Data,Equipment} from "./data.ts";
type Doc=Record<string,any>;
export type VariantSelection=Record<string,string>;
export type SessionChoice={token:string;variants:VariantSelection;recommendation?:GroupRecommendation;autoPrepareMs?:number};
// Explicitly reviewed bilateral movement alternatives; no broad name-based inference.
const equivalents:Record<string,string[]>={back_squat:["goblet_squat","fitko_landmine_squat","fitko_kb_goblet_squat"],goblet_squat:["back_squat"],bench_press:["dumbbell_bench_press","fedb_incline_dumbbell_press"],fedb_incline_dumbbell_press:["dumbbell_bench_press","bench_press"],dumbbell_bench_press:["bench_press","fedb_incline_dumbbell_press"],romanian_deadlift:["fedb_romanian_deadlift"],fedb_romanian_deadlift:["romanian_deadlift"],fitko_dead_bug:["fitko_bird_dog"],fitko_bird_dog:["fitko_dead_bug"]};
const bilateral=new Set(["back_squat","goblet_squat","fitko_landmine_squat","fitko_kb_goblet_squat","bench_press","dumbbell_bench_press","fedb_incline_dumbbell_press","romanian_deadlift","fedb_romanian_deadlift"]);
const perHand=new Set(["dumbbell_bench_press","fedb_incline_dumbbell_press","romanian_deadlift"]);
function available(id:string,inventory:Equipment[]|undefined){if(!inventory?.length)return true;const have=(kind:Equipment["kind"],n=1)=>inventory.some(e=>e.kind===kind&&e.count>=n),named=(re:RegExp)=>inventory.some(e=>e.count>0&&re.test(e.name.normalize("NFD").replace(/\p{Mark}/gu,"").toLowerCase()));const bench=named(/lavic|bench/),rack=named(/klec|rack|stojan na osu/),bar=have("bar");switch(id){case "back_squat":return bar&&rack;case "bench_press":return bar&&rack&&bench;case "fedb_romanian_deadlift":return bar;case "romanian_deadlift":return have("dumbbell",2);case "dumbbell_bench_press":return have("dumbbell",2)&&bench;case "fedb_incline_dumbbell_press":return have("dumbbell",2)&&named(/polohovatel|sikm|adjustable|incline/);case "goblet_squat":return have("kettlebell")||have("dumbbell");case "fitko_kb_goblet_squat":return have("kettlebell");case "fitko_landmine_squat":return bar&&(have("landmine")||named(/landmine/));default:return false;}}
export function dashboardBody(data:Data,date:string){
 const series=bodyTrendSummary(data,date).series;
 const item=(key:string)=>{const s=series.find(t=>t.key===key);if(!s)return undefined;const prior=s.points.at(-2),delta=prior?Number(s.latest.value.toFixed(1))-Number(prior.value.toFixed(1)):undefined;return {value:s.latest.value,unit:s.unit,date:s.latest.date,trend:delta===undefined?undefined:Math.sign(delta)};};
 const kg=item("muscleKg"),percent=item("musclePercent");
 const measurementDate=series.map(s=>s.latest.date).sort().at(-1);
 return {weight:item("weight"),fat:item("fat"),muscle:kg&&(!percent||kg.date>=percent.date)?kg:percent,measurementDate};
}
export function measurementAge(date:string,measurementDate?:string){
 if(!measurementDate)return "neutral";
 const age=dayNumber(date)-dayNumber(measurementDate);
 return age>30?"bad":age>14?"warn":"neutral";
}
export function planRows(doc:Doc,library:ExerciseLibrary,base:ExerciseLibrary,equipment?:Equipment[]){
 const result:{key:string;exercise:ExerciseLibrary["exercises"][number];sets:Doc[];note?:string;notes:ExercisePlanNote[];alternatives:ExerciseLibrary["exercises"]}[]=[];
 for(const [bi,b] of doc.blocks.entries())for(const [si,s] of b.series.entries())for(const [ei,e] of s.exercises.entries()){
 const ex=library.exercises.find(x=>x.id===e.exercise_id);if(!ex)continue;
 const canonical=base.exercises.find(x=>x.id===ex.id);
 const compatible=canonical&&exerciseIdentity(canonical)===exerciseIdentity(ex);
 const simple=s.execution_mode==="SEQUENTIAL"&&(!s.rounds||s.rounds.type==="fixed"&&s.rounds.value===1)&&e.sets.every((p:Doc)=>p.dimensions.every((d:string)=>["reps","load"].includes(d))&&p.dimensions.includes("reps"));
 const alternatives=compatible&&simple&&bilateral.has(ex.id)?(equivalents[ex.id]??[]).flatMap(id=>{const target=base.exercises.find(x=>x.id===id),local=library.exercises.find(x=>x.id===id);return target&&available(id,equipment)&&(!local||exerciseIdentity(local)===exerciseIdentity(target))?[local??target]:[]}):[];
 const notes:ExercisePlanNote[]=[];
 for(const [label,value] of [["Poznámka k tréninku",doc.note],["Poznámka k bloku",b.note],["Poznámka k sérii",s.note],["Poznámka k cviku",e.note]])if(typeof value==="string"&&value.trim()&&!notes.some(n=>n.text===value))notes.push({label,text:value});
 const perSet=new Map<string,number[]>();
 for(const [i,set] of e.sets.entries())if(typeof set.note==="string"&&set.note.trim()&&!notes.some(n=>n.text===set.note)){const indices=perSet.get(set.note)??[];indices.push(i+1);perSet.set(set.note,indices);}
 for(const [text,indices] of perSet)notes.push({label:"Poznámka – série "+indices.join(", "),text});
 result.push({key:[bi,si,ei].join(":"),exercise:ex,sets:e.sets,note:typeof e.note==="string"?e.note:undefined,notes,alternatives});
 }return result;
}
export function sessionVariant(doc:Doc,library:ExerciseLibrary,base:ExerciseLibrary,variants:VariantSelection,equipment?:Equipment[]){
 const next=structuredClone(doc),rows=planRows(doc,library,base,equipment),definitions=[...library.exercises];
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

export function workoutOverview(doc:Doc,library:ExerciseLibrary){const steps=expandOpenSet(doc,library);const unique=new Set(steps.map(s=>s.exercise.id)).size;if(steps.some(s=>s.mode==="AMRAP"))return unique+" cviků · AMRAP";const d=doc.duration;return d&&typeof d.value==="number"?d.value+" "+d.unit+" · "+unique+" cviků":unique+" cviků · "+steps.length+" sérií / úseků";}
