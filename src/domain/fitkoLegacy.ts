import type {Ex,TimedPlan,Workout} from "./data.ts";
import type {Manifest} from "./fitkoV2.ts";
export function legacyStrengthBlocks(ex:Ex,exerciseId:string,repetitionUnit?:string,defaultLoad?:string,perSide=false):Manifest[]{
 const target=ex.reps.trim(),match=/^(\d+)\s*(?:[-–—]\s*(\d+))?$/.exec(target);
 const base={id:crypto.randomUUID(),title:ex.name,phase:"work",exerciseId,instruction:"Původní cíl: "+ex.sets+" × "+ex.reps+(perSide?" na každou stranu":"")};
 const unit=ex.targetUnit??defaultLoad;
 const load=unit==="bodyweight"||unit==="unmeasured"?{unit}:["total","per-hand","assistance","landmine-plates"].includes(unit??"")&&ex.targetWeight!==undefined?{unit:"kg-"+unit,value:ex.targetWeight}:undefined;
 const ext={"cz.fitko.legacy":{originalExerciseId:ex.id,originalTarget:ex.reps,originalSets:ex.sets,perSide,repetitionUnit:repetitionUnit??"reps",...(ex.availableLoads?{availableLoads:ex.availableLoads,availableLoadUnit:ex.availableLoadUnit}:{}),...(ex.targetWeight!==undefined?{targetWeight:ex.targetWeight,targetUnit:ex.targetUnit}:{})}};
 if(match&&!repetitionUnit&&!perSide&&Number(match[1])>=1&&Number(match[2]??match[1])<=10000&&Number(match[1])<=Number(match[2]??match[1]))return [{...base,type:"sets",sets:ex.sets,repsMin:Number(match[1]),repsMax:Number(match[2]??match[1]),...(load?{load}:{}),extensions:ext}];
 // Preserve non-numeric, time-based and per-side prescription without inventing target units or a timer.
 return [{...base,type:"repeat",repeatCount:ex.sets,extensions:ext,blocks:[{...base,id:crypto.randomUUID(),type:"manual",extensions:ext,instruction:"Jedna série: "+target+(perSide?" na každou stranu":"")+(repetitionUnit==="seconds"?" (čas v sekundách)":repetitionUnit==="steps"?" (kroky)":"")+(ex.targetWeight!==undefined?" · plánovaná zátěž "+ex.targetWeight+" ("+(unit??"původní jednotka")+")":"")}]}];
}
export function legacyTimedBlocks(plan:TimedPlan,exerciseIds:(string|undefined)[]):Manifest[]{return plan.steps.map((s,i)=>({id:crypto.randomUUID(),type:"timed",title:s.title,phase:s.phase,durationSec:s.seconds,instruction:s.instruction,...(exerciseIds[i]?{exerciseId:exerciseIds[i]}:{}),...(s.round!==undefined?{extensions:{"cz.fitko.legacy":{round:s.round}}}:{})}));}
export function legacyKind(p:Workout|TimedPlan){return "exercises" in p?"strength":p.category==="footwork"||p.id.startsWith("tt-reset-foot")?"footwork":p.category==="table-tennis"||p.id.startsWith("tt-reset-bh")?"table-tennis":p.kind;}
