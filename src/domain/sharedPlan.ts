import type { Data, Workout, TimedPlan, Ex, TimedStep } from "./data.ts";
import { validateSharedPlan } from "../dataValidation.js";
import {isRegularPlan} from "./planSchedule.ts";
import { uid } from "./date.ts";
import { timedPlans } from "../data/timedRoutines.ts";
export type SharedPlan={type:"strength";plan:Workout}|{type:"timed";plan:TimedPlan};
const metadata=(p:Workout|TimedPlan)=>({id:p.id,name:p.name,regular:p.regular,group:p.group,category:p.category});
const exercise=(e:Ex):Ex=>({id:e.id,name:e.name,sets:e.sets,reps:e.reps,exerciseId:e.exerciseId,plannedName:e.plannedName,availableLoads:e.availableLoads,availableLoadUnit:e.availableLoadUnit,targetWeight:e.targetWeight,targetUnit:e.targetUnit});
const step=(s:TimedStep):TimedStep=>({title:s.title,instruction:s.instruction,seconds:s.seconds,phase:s.phase,round:s.round,exerciseId:s.exerciseId,originalExercise:s.originalExercise&&{exerciseId:s.originalExercise.exerciseId,title:s.originalExercise.title,instruction:s.originalExercise.instruction}});
export function cleanPlan(entry:SharedPlan):SharedPlan {
  if(entry.type==="strength"){const p=entry.plan;return {type:"strength",plan:{...metadata(p),slot:p.slot,rampUp:p.rampUp,varied:p.varied,exercises:p.exercises.map(exercise)}};}
  const p=entry.plan;return {type:"timed",plan:{...metadata(p),kind:p.kind,steps:p.steps.map(step)}};
}
export function encodePlan(entry:SharedPlan){return JSON.stringify({format:"fitko-plan",version:1,...cleanPlan(entry)},null,2);}
export function decodePlan(raw:string):SharedPlan {if(raw.length>1000000)throw Error("Soubor je příliš velký");return cleanPlan(validateSharedPlan(JSON.parse(raw)) as SharedPlan);}
export function addSharedPlan(data:Data,entry:SharedPlan):Data {
  const clean=cleanPlan(entry);
  if(clean.type==="strength")return {...data,workouts:[...data.workouts,{...clean.plan,id:uid(),slot:undefined,regular:isRegularPlan(clean.plan),archived:undefined,exercises:clean.plan.exercises.map(e=>({...e,id:uid()}))}]};
  return {...data,timedPlans:[...timedPlans(data),{...clean.plan,id:uid(),archived:undefined}]};
}
