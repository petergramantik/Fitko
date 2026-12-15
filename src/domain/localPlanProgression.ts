import type {Data,MeasuredLoadUnit} from "./data.ts";
import type {StoredPackage,PortableRun} from "./fitkoV2Store.ts";
import type {Manifest} from "./fitkoV2.ts";
import {expandProgram} from "./fitkoV2Program.ts";
import {withEquipment} from "./equipment.ts";
import {progression} from "../engine/progression.ts";
import {getProfile} from "../data/exerciseProfiles.ts";
import {currentHealth} from "../engine/currentHealth.ts";
import {addDays} from "./date.ts";
import {projectWithPortable,portableOccurrences} from "./fitkoActivity.ts";
import {nearDive} from "../engine/diveSpacing.ts";
export type LocalProgression={packageId:string;variantId:string;blockId:string;revision:number;planName:string;exerciseName:string;previousWeight:number;weight:number;unit:MeasuredLoadUnit;target:number;runId:string};
const units=["total","per-hand","assistance","landmine-plates"];
function localDay(ms:number){const d=new Date(ms);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");}
export function localProgression(data:Data,plans:StoredPackage[],runs:PortableRun[],date:string):LocalProgression[]{
 const health=currentHealth(data,date);if(health.ill||health.areas.size||runs.some(r=>r.id==="active")||nearDive(projectWithPortable(data,portableOccurrences(runs),addDays(date,-2),addDays(date,2)),date))return [];
 const recent=runs.filter(r=>r.finishedAt!==undefined&&localDay(r.finishedAt)>=addDays(date,-6)&&localDay(r.finishedAt)<=date).sort((a,b)=>b.finishedAt!-a.finishedAt!);
 const suggestions:LocalProgression[]=[];
 for(const p of plans.filter(p=>!p.archived&&p.manifest.plan.category==="strength")){
  for(const v of p.manifest.plan.variants as Manifest[]){
   const run=recent.find(r=>r.packageId===p.id&&r.variantId===v.id);
   // Exact snapshot revision and block identity only; no guessing from exercise names.
   if(!run||run.manifest.packageId!==p.manifest.packageId||run.manifest.revision!==p.manifest.revision)continue;
   const old=run.manifest.plan.variants.find((x:Manifest)=>x.id===v.id);if(!old)continue;
   const steps=expandProgram(old.blocks);
   for(const block of v.blocks as Manifest[]){
    // Repeated/nested prescriptions need distinct progression logic; do not infer it.
    if(block.type!=="sets"||!block.exerciseId||typeof block.load?.value!=="number")continue;
    const unit=String(block.load.unit).replace(/^kg-/,"") as MeasuredLoadUnit;if(!units.includes(unit)||block.load.unit!=="kg-"+unit)continue;
    const exercise=p.manifest.exercises.find((e:Manifest)=>e.id===block.exerciseId);if(!exercise||getProfile(exercise.libraryId)?.role==="rotator")continue;
    const rows=steps.filter(s=>s.block.id===block.id);
    if(rows.length!==block.sets)continue;
    const values=rows.map(s=>run.results[s.key] as Manifest|undefined);
    if(values.some(x=>!x||x.skipped||x.loadUnit!==block.load.unit||x.weight!==block.load.value||!Number.isSafeInteger(x.reps)||x.rir===undefined||x.techniqueStable!==true))continue;
    const info=block.extensions?.["cz.fitko.legacy"];
    const ex=withEquipment({id:block.id,name:exercise.name,exerciseId:exercise.libraryId,sets:block.sets,reps:String(block.repsMax),...(Array.isArray(info?.availableLoads)&&info.availableLoads.every((n:unknown)=>typeof n==="number"&&Number.isFinite(n)&&n>=0)&&info.availableLoadUnit===unit?{availableLoads:info.availableLoads,availableLoadUnit:unit}:{})},data.equipment??[]);
    const result=progression(ex,values.map(x=>({weight:x!.weight,reps:x!.reps,rir:x!.rir,techniqueStable:x!.techniqueStable,loadUnit:unit})));
    if(result?.weight===undefined||block.load.value<=0||Math.abs(result.weight-block.load.value)/block.load.value>0.10000001)continue;
    suggestions.push({packageId:p.id,variantId:v.id,blockId:block.id,revision:p.manifest.revision,planName:p.manifest.plan.name,exerciseName:exercise.name,previousWeight:block.load.value,weight:result.weight,unit,target:block.repsMax,runId:run.id});
   }
  }
 }
 return suggestions;
}
export function applyLocalProgression(p:StoredPackage,s:LocalProgression):Manifest{
 if(p.id!==s.packageId||p.archived||p.manifest.revision!==s.revision)throw Error("Plán byl mezitím změněn.");
 const m=structuredClone(p.manifest),variant=m.plan.variants.find((v:Manifest)=>v.id===s.variantId),block=variant?.blocks.find((b:Manifest)=>b.id===s.blockId);
 if(!block||block.type!=="sets"||block.load?.unit!=="kg-"+s.unit||block.load.value!==s.previousWeight||!Number.isFinite(s.weight)||s.weight<0||s.previousWeight<=0||Math.abs(s.weight-s.previousWeight)/s.previousWeight>0.10000001||(s.unit==="assistance"?s.weight>=s.previousWeight:s.weight<=s.previousWeight))throw Error("Návrh již neodpovídá plánu.");
 block.load={...block.load,value:s.weight};return m;
}

export function automaticProgressionWeek(data:Data,date:string):string|undefined{
 if(!data.coachAuto)return;
 const state=currentHealth(data,date);
 if(state.ill||state.areas.size||state.checkin?.pain!=="none"||state.checkin.illness!==false||state.checkin.fatigue===undefined||state.checkin.fatigue>=4||state.checkin.sleepHours===undefined||state.checkin.sleepHours<6)return;
 const weekday=new Date(date+"T12:00:00Z").getUTCDay();
 return addDays(date,-((weekday+6)%7));
}
export function reverseLocalProgression(p:StoredPackage,s:LocalProgression):Manifest{
 if(p.id!==s.packageId||p.archived||p.manifest.revision!==s.revision+1)throw Error("Plán byl po změně upraven. Původní zátěž nelze bezpečně vrátit.");
 const m=structuredClone(p.manifest),variant=m.plan.variants.find((v:Manifest)=>v.id===s.variantId),block=variant?.blocks.find((b:Manifest)=>b.id===s.blockId);
 if(!block||block.type!=="sets"||block.load?.unit!=="kg-"+s.unit||block.load.value!==s.weight)throw Error("Cílová zátěž se mezitím změnila.");
 block.load={...block.load,value:s.previousWeight};return m;
}
