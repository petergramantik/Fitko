import type {StoredExecution} from "./opensetStore.ts";
import type {Point} from "./progress.ts";
import {localDay} from "./opensetActivity.ts";
export type NativeMetric={key:string;dimension:string;unit:string;points:Point[];lowerIsBetter:boolean};
export type NativeExerciseProgress={name:string;metrics:NativeMetric[]};
const metricNames:Record<string,string>={reps:"Opakování",load:"Zátěž",duration:"Doba",duration_per_side:"Doba na stranu",distance:"Vzdálenost",speed:"Rychlost",pace:"Tempo",volume:"Pracovní objem",rpe:"RPE",rir:"RIR",power:"Výkon",heart_rate:"Tepová frekvence"};
export const nativeMetricLabel=(d:string)=>metricNames[d]??d;
function name(value:unknown,fallback:string){if(typeof value==="string")return value;if(value&&typeof value==="object"){const v=value as Record<string,string>;return v.cs??v.en??Object.values(v)[0]??fallback;}return fallback;}
export function nativeProgress(runs:StoredExecution[]){
 const result=new Map<string,NativeExerciseProgress>();
 for(const run of runs){
  const day=localDay(run.document.completed_at),perRun=new Map<string,{exercise:string;metric:NativeMetric;value:number}>();
  for(const set of run.document.set_executions??[]){
   if(set.status==="skipped"||!set.exercise_id)continue;
   const ex=run.library.exercises.find(e=>e.id===set.exercise_id);if(!ex)continue;
   const key=JSON.stringify([run.library.id,ex.id,ex.description,ex.equipment,ex.common_dimensions]),group=result.get(key)??{name:name(ex.name,ex.id),metrics:[]};result.set(key,group);
   function add(dimension:string,unit:string,value:number,sum=false){
    if(!Number.isFinite(value)||value<0)return;
    const metricKey=JSON.stringify([dimension,unit]),lower=dimension==="pace";
    let m=group.metrics.find(m=>m.key===metricKey);if(!m){m={key:metricKey,dimension,unit,points:[],lowerIsBetter:lower};group.metrics.push(m);}
    const k=JSON.stringify([key,metricKey]),previous=perRun.get(k);
    perRun.set(k,{exercise:key,metric:m,value:previous?(sum?previous.value+value:lower?Math.min(value,previous.value):Math.max(value,previous.value)):value});
   }
   const ref=set.set_ref, prescription=run.workout.blocks?.[ref?.block]?.series?.[ref?.series]?.exercises?.[ref?.exercise]?.sets?.[ref?.set];
   const convention=prescription?.app_fitko_record_load??prescription?.app_fitko_load_convention;
   const loadUnit=(unit:string)=>unit==="kg"&&convention==="per_hand"?"kg / činka":unit==="kg"&&convention==="total"?"kg celkem":unit;
   for(const [d,raw] of Object.entries(set.dimensions??{})){
    const a=raw as {value?:unknown;unit?:string;completion?:string};if(typeof a.value==="number")add(d,d==="load"?loadUnit(a.unit??""):a.unit??"",a.value);
   }
   const load=set.dimensions?.load,reps=set.dimensions?.reps;
   if(load?.unit==="kg"&&typeof load.value==="number"&&typeof reps?.value==="number")add("volume",convention==="per_hand"?"kg / činka × op.":convention==="total"?"kg celkem × op.":"kg × op.",load.value*reps.value,true);
  }
  for(const {metric,value} of perRun.values())metric.points.push({date:day,label:day+" · "+String(run.workout.name??run.workout.id),value});
 }
 for(const [key,g] of result){g.metrics=g.metrics.filter(m=>m.points.length);if(!g.metrics.length)result.delete(key);}
 return result;
}
