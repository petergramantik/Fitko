import {recordOpenSet,seconds,type Actual,type SetStep,type SetResult,type SetQuality} from "./opensetEngine.ts";

export type AutoPhase="prepare"|"exercise"|"rest"|"manual"|"done";
export type AutoState={phase:AutoPhase;remainingMs:number;totalMs:number;startedAt:number;activeMs:number;restMs:number};
export type AutoAction={type:"tick";ms:number}|{type:"skip"}|{type:"restart"}|{type:"manual";actuals:Record<string,Actual>;skip?:boolean;rpe?:number;quality?:SetQuality}|{type:"end"};
const validMs=(n:unknown):n is number=>typeof n==="number"&&Number.isSafeInteger(n)&&n>=0;
const durationMs=(step:SetStep)=>{const s=seconds(step.prescription.duration);return step.prescription.dimensions.length===1&&step.prescription.dimensions[0]==="duration"&&s!==undefined&&s>0?Math.round(s*1000):undefined;};
export function isPauseExercise(step:SetStep){const name=step.exercise.name,labels=typeof name==="string"?[name]:Object.values(name);return [step.exercise.id,...labels].some(n=>/^(?:pauza|odpočinek|rest|pause|break)$/iu.test(n.trim()));}
export function autoCompatible(steps:SetStep[]){
 return steps.length>0&&steps.every(s=>!["EMOM","AMRAP","FOR_TIME"].includes(s.mode)&&(!s.rest||seconds(s.rest)!==undefined))&&steps.some(s=>durationMs(s)!==undefined||(seconds(s.rest)??0)>0);
}
export function initialAutoState(steps:SetStep[],now:number,prepareMs=5000):AutoState{
 if(!autoCompatible(steps)||!validMs(prepareMs)||prepareMs>60000)throw Error("Trénink není kompatibilní s AUTO.");
 const state:AutoState={phase:"prepare",remainingMs:prepareMs,totalMs:prepareMs,startedAt:now,activeMs:0,restMs:0};
 return prepareMs?state:nextPhase(steps,0,state,now);
}
function nextPhase(steps:SetStep[],index:number,state:AutoState,now:number):AutoState{
 const step=steps[index],ms=step?durationMs(step):undefined;
 return {...state,phase:!step?"done":ms!==undefined?"exercise":"manual",remainingMs:ms??0,totalMs:ms??0,startedAt:now};
}
function afterResult(steps:SetStep[],results:SetResult[],state:AutoState,now:number):AutoState{
 const rest=results.length<steps.length&&results.at(-1)?.status!=="skipped"?(seconds(steps[results.length-1].rest)??0)*1000:0;
 return rest>0?{...state,phase:"rest",totalMs:Math.round(rest),remainingMs:Math.round(rest),startedAt:now}:nextPhase(steps,results.length,state,now);
}
function recordTimed(step:SetStep,state:AutoState,now:number,skip:boolean){
 const target=step.prescription.duration,elapsed=state.totalMs-state.remainingMs;
 const value=state.remainingMs===0?target.value:elapsed/(seconds(target)!*1000)*target.value;
 return recordOpenSet(step,{actuals:skip?{}:{duration:{value,unit:target.unit}},skip,started_at:new Date(state.startedAt).toISOString(),completed_at:new Date(now).toISOString()});
}
export function validateAutoState(value:unknown,steps:SetStep[],count:number,sessionStart:number,now:number):AutoState{
 if(!value||typeof value!=="object"||!autoCompatible(steps))throw Error("Neplatný AUTO stav.");
 const s=value as AutoState;
 if(!["prepare","exercise","rest","manual","done"].includes(s.phase)||!validMs(s.remainingMs)||!validMs(s.totalMs)||s.remainingMs>s.totalMs||!validMs(s.startedAt)||s.startedAt<sessionStart||s.startedAt>now||!validMs(s.activeMs)||!validMs(s.restMs)||s.activeMs+s.restMs>now-sessionStart+2000)throw Error("Neplatný AUTO čas.");
 const step=steps[count];
 if(s.phase==="prepare"&&(count!==0||s.totalMs>60000)||s.phase==="exercise"&&(!step||s.totalMs!==durationMs(step)||s.remainingMs===0)||s.phase==="manual"&&(!step||durationMs(step)!==undefined||s.totalMs!==0)||s.phase==="rest"&&(!step||count===0||s.totalMs!==Math.round((seconds(steps[count-1].rest)??0)*1000)||s.remainingMs===0)||s.phase==="done"&&(count!==steps.length||s.totalMs!==0))throw Error("Neplatná AUTO fáze.");
 return {phase:s.phase,remainingMs:s.remainingMs,totalMs:s.totalMs,startedAt:s.startedAt,activeMs:s.activeMs,restMs:s.restMs};
}
export function advanceAuto(steps:SetStep[],previous:SetResult[],state:AutoState,action:AutoAction,now:number){
 let s={...state},results=[...previous];const step=steps[results.length];
 const record=(r:SetResult)=>{results.push(r);s=afterResult(steps,results,s,now);};
 const endRest=()=>{const last=results.at(-1);if(last)results[results.length-1]={...last,rest_actual:(s.totalMs-s.remainingMs)/1000};s=nextPhase(steps,results.length,s,now);};
 if(s.phase==="done")return {auto:s,results};
 if(action.type==="tick"){
  if(!validMs(action.ms)||action.ms>2000)throw Error("Neplatný přírůstek AUTO času.");
  if(s.phase==="manual"){s.activeMs+=action.ms;return {auto:s,results};}
  const elapsed=Math.min(s.remainingMs,action.ms);s.remainingMs-=elapsed;
  if(s.phase==="rest"||s.phase==="exercise"&&step&&isPauseExercise(step))s.restMs+=elapsed;else if(s.phase==="exercise")s.activeMs+=elapsed;
  if(s.remainingMs===0){
   if(s.phase==="prepare")s=nextPhase(steps,results.length,s,now);
   else if(s.phase==="rest")endRest();
   else if(step)record(recordTimed(step,s,now,false));
  }
 }else if(action.type==="skip"){
  if(s.phase==="prepare")s=nextPhase(steps,results.length,s,now);
  else if(s.phase==="rest")endRest();
  else if(step&&s.phase==="exercise")record(recordTimed(step,s,now,s.remainingMs===s.totalMs));
  else if(step)record(recordOpenSet(step,{actuals:{},skip:true,started_at:new Date(s.startedAt).toISOString(),completed_at:new Date(now).toISOString()}));
 }else if(action.type==="restart"){
  if(s.phase!=="exercise"&&s.phase!=="rest"&&s.phase!=="prepare")throw Error("Tento úsek nelze restartovat.");
  // Time actually spent is retained; only the current interval's countdown resets.
  s={...s,remainingMs:s.totalMs,startedAt:now};
 }else if(action.type==="manual"){
  if(!step||s.phase!=="manual")throw Error("Tento úsek se nezapisuje ručně.");
  record(recordOpenSet(step,{actuals:action.actuals,skip:action.skip,rpe:action.rpe,quality:action.quality,started_at:new Date(s.startedAt).toISOString(),completed_at:new Date(now).toISOString()}));
 }else if(action.type==="end"){
  if(s.phase==="rest")endRest();
  if(s.phase==="exercise"&&steps[results.length]&&s.remainingMs<s.totalMs)results.push(recordTimed(steps[results.length],s,now,false));
  for(let i=results.length;i<steps.length;i++)results.push(recordOpenSet(steps[i],{actuals:{},skip:true,started_at:new Date(now).toISOString(),completed_at:new Date(now).toISOString()}));
  s=nextPhase(steps,results.length,s,now);
 }
 return {auto:s,results};
}
export function autoRemaining(steps:SetStep[],count:number,state:AutoState){
 let ms=state.remainingMs,unknown=state.phase==="manual";
 for(let i=count;i<steps.length;i++){
  if(i!==count||state.phase!=="exercise"&&state.phase!=="manual"){const d=durationMs(steps[i]);if(d===undefined)unknown=true;else ms+=d;}
  if(i<steps.length-1)ms+=(seconds(steps[i].rest)??0)*1000;
 }
 return {ms,unknown};
}
