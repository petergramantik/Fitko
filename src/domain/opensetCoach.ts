import {localized} from "./contentLanguage.ts";
import type {BaseExercise} from "./fitplus.ts";
import type {Data} from "./data.ts";
import type {StoredWorkout,StoredExecution} from "./opensetStore.ts";
import {expandOpenSet} from "./opensetEngine.ts";
import {currentHealth} from "../engine/currentHealth.ts";
import {nearDive} from "../engine/diveSpacing.ts";
import {addDays} from "./date.ts";
import {projectNative,executionOccurrences,localDay,workoutKind} from "./opensetActivity.ts";
import {withEquipment} from "./equipment.ts";
const barbell:Record<string,string>={bench_press:"bench",back_squat:"squat",deadlift:"deadlift",fedb_romanian_deadlift:"rdl-barbell",barbell_row:"row"};
export type NativeSuggestion={planId:string;token:string;runId:string;block:number;series:number;exercise:number;exerciseName:string;previousKg:number;nextKg:number};
export function nativeSuggestions(data:Data,plans:StoredWorkout[],runs:StoredExecution[],date:string,active:boolean,display?:(e:BaseExercise)=>string):NativeSuggestion[]{
 const health=currentHealth(data,date);
 if(active||health.ill||health.areas.size||nearDive(projectNative(data,executionOccurrences(runs),addDays(date,-2),addDays(date,2)),date))return [];
 const output:NativeSuggestion[]=[];
 for(const p of plans){
  if(workoutKind(p.document)!=="strength"||p.document.library?.id!=="fitko-catalog")continue;
  const run=runs.filter(r=>r.planId===p.id).sort((a,b)=>b.document.completed_at.localeCompare(a.document.completed_at))[0];
  if(!run||localDay(run.document.completed_at)<addDays(date,-6)||localDay(run.document.completed_at)>date||JSON.stringify(run.workout)!==JSON.stringify(p.document))continue;
  const quality=run.document.app_fitko_set_quality;if(!Array.isArray(quality))continue;
  const steps=expandOpenSet(run.workout,run.library),groups=new Map<string,number[]>();
  steps.forEach((s,i)=>{const k=[s.ref.block,s.ref.series,s.ref.exercise].join(":");const g=groups.get(k)??[];g.push(i);groups.set(k,g);});
  for(const rows of groups.values()){
   const first=steps[rows[0]],oldId=barbell[first.exercise.id];if(!oldId||first.mode!=="SEQUENTIAL")continue;
   const load=first.prescription.load;if(load?.type!=="fixed"||load.unit!=="kg"||!(load.value>0))continue;
   const source=p.document.blocks[first.ref.block].series[first.ref.series];
   if(source.rounds&&source.rounds.value!==1)continue;
   if(!rows.every(i=>{
    const s=steps[i],actual=run.document.set_executions[i],q=quality[i],reps=s.prescription.reps,kg=s.prescription.load;
    const target=reps?.type==="fixed"?reps.value:reps?.type==="range"?reps.max:undefined;
    return Number.isInteger(target)&&target>0&&kg?.type==="fixed"&&kg.unit==="kg"&&kg.value===load.value&&actual?.status!=="skipped"&&actual?.dimensions?.load?.unit==="kg"&&actual.dimensions.load.value===load.value&&Number.isInteger(actual.dimensions.reps?.value)&&actual.dimensions.reps.value>=target&&q?.techniqueStable===true&&Number.isInteger(q.rir)&&q.rir>=2;
   }))continue;
   const equipment=withEquipment({id:"native",name:oldId,exerciseId:oldId,sets:rows.length,reps:"1"},data.equipment??[]);
   if(equipment.availableLoadUnit!=="total")continue;
   const next=equipment.availableLoads?.filter(n=>n>load.value&&n<=load.value*1.1+1e-8).sort((a,b)=>a-b)[0];
   if(next===undefined)continue;
   output.push({planId:p.id,token:p.token,runId:run.id,block:first.ref.block,series:first.ref.series,exercise:first.ref.exercise,exerciseName:display?.(first.exercise)??(localized(first.exercise.name)||first.exercise.id),previousKg:load.value,nextKg:next});
  }
 }
 return output;
}
export function revisedNativeWorkout(p:StoredWorkout,s:NativeSuggestion){
 if(p.id!==s.planId||p.token!==s.token||!(s.nextKg>s.previousKg)||s.nextKg>s.previousKg*1.1+1e-8)throw Error("Návrh již neodpovídá plánu");
 const doc=structuredClone(p.document),e=doc.blocks[s.block]?.series[s.series]?.exercises[s.exercise];
 if(!e||!e.sets.every((set:Record<string,any>)=>set.load?.type==="fixed"&&set.load.unit==="kg"&&set.load.value===s.previousKg))throw Error("Zátěž se mezitím změnila");
 for(const set of e.sets)set.load.value=s.nextKg;
 return doc;
}

/** Automatic application is explicitly opt-in and requires two independent,
 * unchanged, recent performances on different days. Manual suggestions keep
 * their existing, separately confirmed policy. No changes after today's run. */
export function automaticNativeRevision(data:Data,plan:StoredWorkout,runs:StoredExecution[],date:string,active:boolean){
 if(!data.coachAuto||active)return {document:plan.document,suggestions:[] as NativeSuggestion[]};
 const related=runs.filter(r=>r.planId===plan.id).sort((a,b)=>b.document.completed_at.localeCompare(a.document.completed_at));
 const [latest,prior]=related;
 if(!latest||!prior||localDay(latest.document.completed_at)>=date||localDay(latest.document.completed_at)===localDay(prior.document.completed_at))return {document:plan.document,suggestions:[] as NativeSuggestion[]};
 const suggestions=nativeSuggestions(data,[plan],runs,date,false);
 const previous=nativeSuggestions(data,[plan],runs.filter(r=>r.id!==latest.id),date,false);
 const confirmed=suggestions.filter(s=>previous.some(p=>p.block===s.block&&p.series===s.series&&p.exercise===s.exercise&&p.previousKg===s.previousKg&&p.nextKg===s.nextKg)&&plan.document.blocks[s.block].series[s.series].exercises[s.exercise].sets.length>=2);
 let document=plan.document;
 for(const s of confirmed)document=revisedNativeWorkout({...plan,document},s);
 return {document,suggestions:confirmed};
}
