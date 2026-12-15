import type {Data,Draft,TimedDraft,Workout,TimedPlan,LoadUnit} from "./data.ts";
import type {Manifest} from "./fitkoV2.ts";
import {decodeFitkoV2,encodeFitkoV2} from "./fitkoV2.ts";
import type {PortableRun,LocalPlanMigrationJournal} from "./fitkoV2Store.ts";
import {expandProgram} from "./fitkoV2Program.ts";
import {confirmed,entered,draftMinutes} from "./training.ts";
import {pauseTimedDraft} from "./timed.ts";
import type {SourcePlan} from "./localPlanMigration.ts";
const loadUnit=(unit:LoadUnit|undefined)=>unit==="bodyweight"||unit==="unmeasured"?unit:unit?"kg-"+unit:undefined;
function createdAt(date:string,now:number,startedAt?:number){const d=new Date(date+"T12:00:00").getTime();return Math.max(0,Math.min(now,startedAt??(Number.isFinite(d)?d:now)));}
function base(manifest:Manifest,archive:Blob,variant:Manifest,packageId:string,date:string,now:number,startedAt?:number):PortableRun{
 return {id:"active",packageId,variantId:variant.id,manifest,archive,createdAt:createdAt(date,now,startedAt),index:0,remaining:0,results:{},reps:"",weight:"",feedback:{}};
}
/** The active archive is the exact exercise snapshot, not an edited current plan.
 * Original progress stays private in the run record (never in a shareable plan).
 */
export function projectStrengthDraft(draft:Draft,manifest:Manifest,archive:Blob,packageId:string,now:number):PortableRun{
 const variant=manifest.plan.variants[0],run=base(manifest,archive,variant,packageId,draft.date,now,draft.startedAt);
 const steps=expandProgram(variant.blocks),positions=new Map<string,number>();
 const originalIds=new Set(draft.workout.exercises.map(e=>e.id));
 let index=-1;
 for(let i=0;i<steps.length;i++){
  const step=steps[i],id=step.block.extensions?.["cz.fitko.legacy"]?.originalExerciseId;
  if(typeof id!=="string"||!originalIds.has(id))throw Error("Nelze přiřadit sérii původního cviku.");
  const n=positions.get(id)??0;positions.set(id,n+1);
  const set=draft.logs[id]?.[n];
  if(set&&confirmed(set)){
   run.results[step.key]={reps:set.reps,weight:set.weight,rir:set.rir,techniqueStable:set.techniqueStable,...(loadUnit(set.loadUnit)?{loadUnit:loadUnit(set.loadUnit)}:{})};
  }else if(draft.skipped?.includes(id)&&!set){
   run.results[step.key]={skipped:true};
  }else if(index===-1){
   index=i;
   if(set&&entered(set)){run.reps=set.reps>0?String(set.reps):"";run.weight=set.weightEntered||set.weight>0?String(set.weight):"";run.rir=set.rir;run.techniqueStable=set.techniqueStable;}
  }
 }
 for(const [id,sets] of Object.entries(draft.logs))if(sets.some((s,n)=>entered(s)&&n>=(positions.get(id)??0)))throw Error("Některé zapsané série nejsou ve snímku tréninku.");
 run.index=index===-1?steps.length:index;
 run.durationMin=draft.durationMin??draftMinutes(draft,now);
 run.calendarOccurrence=draft.calendarOccurrence;
 if(draft.rpe!==undefined)run.feedback.rpe=draft.rpe;
 if(draft.note)run.feedback.note=draft.note.slice(0,10000);
 run.migrationProgress={strength:structuredClone(draft)};
 return run;
}
export function projectTimedDraft(draft:TimedDraft,manifest:Manifest,archive:Blob,packageId:string,now:number):PortableRun{
 const paused=pauseTimedDraft(draft,now),variant=manifest.plan.variants[0],steps=expandProgram(variant.blocks);
 if(steps.length!==draft.steps.length||steps.some((s,i)=>s.block.type!=="timed"||s.block.durationSec!==draft.steps[i].seconds||s.block.title!==draft.steps[i].title))throw Error("Převod změnil průběh časovaného tréninku.");
 const run=base(manifest,archive,variant,packageId,draft.date,now);
 run.index=paused.stepIndex;run.remaining=Math.ceil(paused.remainingMs/1000);
 // The old record only stores aggregate completion/time, not per-interval results.
 // Do not fabricate individual completed intervals or elapsed seconds.
 if(paused.elapsedMs>0)run.durationMin=Math.max(0.1,Math.round(paused.elapsedMs/6000)/10);
 run.migrationProgress={timed:structuredClone(paused)};
 return run;
}
export async function prepareActiveDraft(data:Pick<Data,"draft"|"timedDraft">,journal:LocalPlanMigrationJournal,convert:(p:SourcePlan)=>Promise<Blob>,now=Date.now()):Promise<PortableRun|undefined>{
 if(data.draft&&data.timedDraft)throw Error("Existují dva rozpracované tréninky. Převod nelze bezpečně dokončit.");
 const d=data.draft,t=data.timedDraft;
 if(!d&&!t)return;
 const p:Workout|TimedPlan=d?{...d.workout,exercises:d.workout.exercises.map(e=>({...e,sets:Math.max(d.setCounts?.[e.id]??e.sets,d.logs[e.id]?.length??0)}))}:{id:t!.planId??"timed-"+t!.kind,name:t!.name??(t!.kind==="hiit"?"HIIT":"Mobilita"),kind:t!.kind,category:t!.category,regular:t!.regular,group:t!.group,steps:t!.steps};
 let archive=await convert(p);
 const {manifest,entries}=await decodeFitkoV2(new Uint8Array(await archive.arrayBuffer()));
 const binding=Object.hasOwn(journal.bindings,p.id)?journal.bindings[p.id]:undefined;
 const packageId=binding?.packageId??"snapshot-"+crypto.randomUUID();
 if(binding){
  // Match the launcher identity while retaining the distinct immutable snapshot.
  // Never claim that this separately converted archive is the current revision.
  manifest.plan.variants[0].id=binding.variantId;
  if(p.group&&p.name.startsWith(p.group+" · ")){manifest.plan.name=p.group;manifest.plan.variants[0].name=p.name.slice(p.group.length+3);}
  archive=new Blob([Uint8Array.from(await encodeFitkoV2(manifest,entries))],{type:"application/zip"});
 }
 return d?projectStrengthDraft(d,manifest,archive,packageId,now):projectTimedDraft(t!,manifest,archive,packageId,now);
}
