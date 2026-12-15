import {validateOpenSet,resolveExerciseReferences,type ExerciseLibrary} from "./opensetValidation.ts";
import type {BaseExercise} from "./fitplus.ts";

type Document=Record<string,any>;
export type SetRef={block:number;series:number;exercise:number;set:number};
export type SetStep={key:string;ref:SetRef;round:number;exercise:BaseExercise;prescription:Document;rest?:Document;mode:string;amrapSeconds?:number;instruction?:string;exerciseTitle?:string};
export type Actual={value:number;unit?:string};
export type SetQuality={rir?:number;techniqueStable?:boolean};
export type SetResult={quality?:SetQuality;key:string;status:"skipped"|"partial"|"completed";started_at:string;completed_at:string;dimensions:Record<string,{value:number;unit?:string;completion:"met"|"partial"|"missed"|"not_logged"}>;rpe?:number;rest_actual?:number;feedback?:string};
const fail=(s:string):never=>{throw Error("OpenSet trénink: "+s);};
const MAX_STEPS=4000;
const finite=(n:unknown):n is number=>typeof n==="number"&&Number.isFinite(n);
const positiveInt=(n:unknown):n is number=>finite(n)&&Number.isSafeInteger(n)&&n>0;
const modeSet=new Set(["SEQUENTIAL","CIRCUIT","SUPERSET","INTERVAL","TABATA","LADDER","CLUSTER","FOR_TIME","EMOM","AMRAP"]);
export function expandOpenSet(workout:Document,library:ExerciseLibrary):SetStep[]{
 validateOpenSet(workout);resolveExerciseReferences(workout,library);
 const lookup=new Map(library.exercises.map(e=>[e.id,e])),out:SetStep[]=[];
 for(const [bi,b] of workout.blocks.entries())for(const [si,s] of b.series.entries()){
  const mode=s.execution_mode;
  // Do not silently flatten time-governed modes with no agreed completion rule.
  if(!modeSet.has(mode))fail("Režim zatím není podporovaný: "+mode);
  if(mode==="EMOM"&&(!s.rounds||s.rounds.type!=="fixed"))fail("EMOM vyžaduje pevný počet minut");
  let amrapSeconds:number|undefined;
  if(mode==="AMRAP"){
   if(bi!==workout.blocks.length-1||si!==b.series.length-1)fail("AMRAP musí být poslední série tréninku");
   if(s.rounds&&s.rounds.type!=="amrap")fail("AMRAP nesmí předepisovat pevný počet kol");
   const d=workout.duration;
   amrapSeconds=workout.app_fitko_amrap_seconds??(workout.blocks.length===1&&b.series.length===1&&d?seconds({type:"fixed",...d}):undefined);
   if(!positiveInt(amrapSeconds)||amrapSeconds>7200)fail("AMRAP vyžaduje časový limit 1 až 7200 sekund");
  }
  if(mode!=="AMRAP"&&s.rounds&&s.rounds.type!=="fixed")fail("Počet kol musí být pevný");
  const count=s.exercises.reduce((n:number,e:Document)=>n+e.sets.length,0);
  const rounds=mode==="AMRAP"?Math.min(200,Math.floor((MAX_STEPS-out.length)/count)):s.rounds?.value??1;if(!positiveInt(rounds)||rounds>1000)fail("Neplatný počet kol");
  function add(ei:number,ti:number,round:number){
   if(out.length>=MAX_STEPS)fail("Příliš dlouhý trénink");
   const e=s.exercises[ei],p=e.sets[ti];const ex=lookup.get(e.exercise_id);
   if(!ex)return fail("Neznámý cvik");
   // Set-level rounds are a recorded dimension, not a series repeat count.
   if(p.rounds?.type==="fixed"&&!positiveInt(p.rounds.value))fail("Neplatný počet kol cviku");
   if(mode==="EMOM"&&(p.rest_after??s.rest_after)&&seconds(p.rest_after??s.rest_after)!==0)fail("EMOM používá zbytek minuty jako odpočinek; další pauza není podporována");
   const ref={block:bi,series:si,exercise:ei,set:ti};
   const instruction=[workout.note,b.note,s.note,e.note,p.note].filter((x):x is string=>typeof x==="string"&&x.trim().length>0);
   out.push({key:[bi,si,ei,ti,round].join(":"),ref,round,exercise:ex,prescription:p,rest:p.rest_after??s.rest_after,mode,instruction:[...new Set(instruction)].join("\n"),...(amrapSeconds!==undefined?{amrapSeconds}:{})});
  }
  for(let round=0;round<rounds;round++){
   if(mode==="SEQUENTIAL"||mode==="LADDER"||mode==="CLUSTER"){
    for(const [ei,e] of s.exercises.entries())for(let ti=0;ti<e.sets.length;ti++)add(ei,ti,round);
   }else{
    const max=Math.max(...s.exercises.map((e:Document)=>e.sets.length));
    for(let ti=0;ti<max;ti++)for(const [ei,e] of s.exercises.entries())if(ti<e.sets.length)add(ei,ti,round);
   }
  }
 }
 if(!out.length)fail("Prázdný trénink");return out;
}
export function seconds(value:Document|undefined):number|undefined{
 if(!value||value.type!=="fixed"||!finite(value.value)||value.value<0)return undefined;
 const factor:Record<string,number>={s:1,min:60,h:3600};if(!Object.hasOwn(factor,value.unit))return undefined;
 return value.value*factor[value.unit];
}
function completion(target:Document,actual:number):"met"|"partial"|"missed"|"not_logged"{
 if(target.type==="fixed")return actual===target.value?"met":actual===0?"missed":"partial";
 if(target.type==="range")return actual>=target.min&&actual<=target.max?"met":actual===0?"missed":"partial";
 if(target.type==="min")return actual>=target.value?"met":actual===0?"missed":"partial";
 return "not_logged"; // AMRAP/max require subjective or contextual evaluation.
}
const dates=(start:string,end:string)=>{if(!Number.isFinite(Date.parse(start))||!Number.isFinite(Date.parse(end))||Date.parse(start)>Date.parse(end))fail("Neplatný čas");};
export function recordOpenSet(step:SetStep,input:{started_at:string;completed_at:string;actuals:Record<string,Actual>;skip?:boolean;rpe?:number;rest_actual?:number;feedback?:string;quality?:SetQuality}):SetResult{
 dates(input.started_at,input.completed_at);
 const dimensions:SetResult["dimensions"]={};
 if(input.skip&&Object.keys(input.actuals).length)fail("Přeskočená série nemá skutečné hodnoty");
 for(const [name,a] of Object.entries(input.actuals)){
  if(name==="load"&&!step.prescription.dimensions.includes("load")&&["total","per_hand"].includes(step.prescription.app_fitko_record_load)){
   if(!finite(a.value)||a.value<0||a.unit!=="kg")fail("Neplatná skutečná zátěž v kg");
   dimensions.load={value:a.value,unit:"kg",completion:"not_logged"};continue;
  }
  if(!step.prescription.dimensions.includes(name)||!Object.hasOwn(step.prescription,name))fail("Nepředepsaná dimenze "+name);
  if(!finite(a.value)||a.value<0)fail("Neplatná hodnota "+name);
  const target=step.prescription[name];
  if(a.unit!==target.unit)fail("Neshodná jednotka "+name);
  if(["reps","sides","rounds"].includes(name)&&!Number.isSafeInteger(a.value))fail("Počet musí být celé číslo");
  if(name==="heart_rate_zone"&&(!Number.isInteger(a.value)||a.value<1||a.value>5))fail("Tepová zóna musí být 1 až 5");
  if(["rpe","rir"].includes(name)&&a.value>10)fail("Hodnota musí být od 0 do 10");
  dimensions[name]={value:a.value,...(a.unit!==undefined?{unit:a.unit}:{}),completion:completion(target,a.value)};
 }
 if(input.rpe!==undefined&&(!finite(input.rpe)||input.rpe<0||input.rpe>10))fail("Neplatné RPE");
 if(input.rest_actual!==undefined&&(!finite(input.rest_actual)||input.rest_actual<0))fail("Neplatný odpočinek");
 const q=input.quality;if(q!==undefined&&(!q||typeof q!=="object"||Object.keys(q).some(k=>!["rir","techniqueStable"].includes(k))||q.rir!==undefined&&(!Number.isInteger(q.rir)||q.rir<0||q.rir>10)||q.techniqueStable!==undefined&&typeof q.techniqueStable!=="boolean"||input.skip))fail("Neplatné hodnocení techniky nebo RIR");
 const logged=Object.entries(dimensions).filter(([key])=>step.prescription.dimensions.includes(key)).map(([,value])=>value);
 const status=input.skip?"skipped":logged.length===step.prescription.dimensions.length&&logged.every(x=>x.completion==="met")?"completed":"partial";
 return {key:step.key,status,...(q&&Object.keys(q).length?{quality:q}:{}),started_at:input.started_at,completed_at:input.completed_at,dimensions,...(input.rpe!==undefined?{rpe:input.rpe}:{}),...(input.rest_actual!==undefined?{rest_actual:input.rest_actual}:{}),...(input.feedback?{feedback:input.feedback}:{})};
}
export function completeOpenSet(workout:Document,library:ExerciseLibrary,results:SetResult[],meta:{id:string;started_at:string;completed_at:string;feedback?:string;sessionRpe?:number;amrap?:AmrapClock}){
 dates(meta.started_at,meta.completed_at);
 if(meta.sessionRpe!==undefined&&(!finite(meta.sessionRpe)||meta.sessionRpe<0||meta.sessionRpe>10))fail("Neplatné RPE tréninku");
 if(typeof workout.id!=="string"||!workout.id.trim())fail("Trénink musí mít ID");
 const steps=executionSteps(workout,library,results.length,meta.amrap,meta.started_at,meta.completed_at);
 if(results.length!==steps.length||results.some((r,i)=>r.key!==steps[i].key))fail("Neúplný nebo nesprávně seřazený trénink");
 for(const [i,r] of results.entries()){dates(r.started_at,r.completed_at);if(steps[i].mode==="AMRAP"&&meta.amrap&&(Date.parse(r.started_at)<meta.amrap.startedAt||Date.parse(r.started_at)>=meta.amrap.startedAt+steps[i].amrapSeconds!*1000&&r.status!=="skipped"||Date.parse(r.completed_at)>meta.amrap.endedAt!))fail("Výkon mimo čas AMRAP");if(Date.parse(r.started_at)<Date.parse(meta.started_at)||Date.parse(r.completed_at)>Date.parse(meta.completed_at))fail("Série mimo čas tréninku");}
 const doc={openset_version:"1.2",type:"workout_execution",execution_id:meta.id,workout_ref:{workout_id:workout.id,...(workout.date?{date:workout.date}:{})},started_at:meta.started_at,completed_at:meta.completed_at,set_executions:results.map(({key,quality,...r},i)=>({...r,set_ref:steps[i].ref,exercise_id:steps[i].exercise.id})),summary:{sets_completed:results.filter(r=>r.status==="completed").length,sets_skipped:results.filter(r=>r.status==="skipped").length},...(meta.feedback?{feedback:meta.feedback}:{}),...(meta.sessionRpe!==undefined||meta.amrap!==undefined||results.some(r=>r.quality)?{x_extensions:["app_fitko"]}:{}),...(meta.sessionRpe!==undefined?{app_fitko_session_rpe:meta.sessionRpe}:{}),...(meta.amrap?{app_fitko_amrap:meta.amrap}:{}),...(results.some(r=>r.quality)?{app_fitko_set_quality:results.map(r=>r.quality??null)}:{})};
 return validateOpenSet(doc);
}

export type EmomClock={seriesKey:string;startedAt:number};
export const seriesKey=(step:SetStep)=>[step.ref.block,step.ref.series].join(":");
export function emomWindow(step:SetStep,clock:EmomClock|undefined,now:number){
 if(step.mode!=="EMOM"||!clock||clock.seriesKey!==seriesKey(step))return undefined;
 const startsAt=clock.startedAt+step.round*60000,endsAt=startsAt+60000;
 return {startsAt,endsAt,waitMs:Math.max(0,startsAt-now),remainingMs:Math.max(0,endsAt-Math.max(now,startsAt)),overrunMs:Math.max(0,now-endsAt)};
}

export type AmrapClock={seriesKey:string;startedAt:number;endedAt?:number};
export function amrapWindow(step:SetStep|undefined,clock:AmrapClock|undefined,now:number){
 if(!step||step.mode!=="AMRAP"||!clock||clock.seriesKey!==seriesKey(step)||step.amrapSeconds===undefined)return undefined;
 const endsAt=clock.startedAt+step.amrapSeconds*1000;
 return {endsAt,remainingMs:Math.max(0,endsAt-now),expired:now>=endsAt};
}
/** A closed AMRAP is a prefix of the available rounds, not skipped fictional sets. */
export function executionSteps(workout:Document,library:ExerciseLibrary,count:number,clock:AmrapClock|undefined,started:string,completed:string){
 const steps=expandOpenSet(workout,library),first=steps.findIndex(s=>s.mode==="AMRAP");
 if(first<0){if(clock!==undefined)fail("Neočekávaný AMRAP časovač");return steps;}
 if(!clock||typeof clock!=="object"||Object.keys(clock).some(k=>!["seriesKey","startedAt","endedAt"].includes(k))||clock.seriesKey!==seriesKey(steps[first])||!Number.isSafeInteger(clock.startedAt)||!Number.isSafeInteger(clock.endedAt)||clock.startedAt<Date.parse(started)||clock.endedAt!<clock.startedAt||clock.endedAt!>Date.parse(completed)||!Number.isSafeInteger(count)||count<first||count>steps.length)fail("Neukončený nebo neplatný AMRAP");
 return steps.slice(0,count);
}
