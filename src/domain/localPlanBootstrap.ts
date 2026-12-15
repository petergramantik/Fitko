import type {Data} from "./data.ts";
import {bindMigratedCalendar,planSourceHash,prepareLocalPlanMigration,sourceDraftHash,type SourcePlan} from "./localPlanMigration.ts";
import {prepareActiveDraft} from "./localDraftMigration.ts";
import {decodeFitkoV2,type Manifest} from "./fitkoV2.ts";
import type {LocalPlanMigrationJournal,PortableRun,StoredPackage} from "./fitkoV2Store.ts";
export type InstallationSource={raw:string|null;draftRaw:string|null;data:Data;plans:SourcePlan[]};
export type MigrationDependencies={
 read:()=>InstallationSource|undefined;
 journal:()=>Promise<LocalPlanMigrationJournal|undefined>;
 stage:(packages:StoredPackage[],journal:LocalPlanMigrationJournal,active:PortableRun|undefined,source:{raw:string|null;draftRaw:string|null})=>Promise<LocalPlanMigrationJournal>;
 getPackage:(id:string)=>Promise<StoredPackage|undefined>;
 active:()=>Promise<PortableRun|undefined>;
 commit:(source:InstallationSource,next:Data)=>void;
 complete:(journal:LocalPlanMigrationJournal)=>Promise<void>;
 convert:(plan:SourcePlan)=>Promise<Blob>;
};
export function finishPlanMigration(data:Data,journal:LocalPlanMigrationJournal):Data{
 const bound=bindMigratedCalendar(data,journal);
 // Deleted source plans may have dangling calendar references; keep the event,
 // date, overrides, and history, but remove a link which was already unusable.
 const events=bound.events.map(event=>{if(!event.workoutId)return event;const {workoutId:_,...rest}=event;return rest;});
 return {...bound,planFormat:2,workouts:[],timedPlans:[],draft:null,timedDraft:null,planRevisions:[],variantPicks:[],events,coachAuto:false};
}
function assertSourceSame(before:InstallationSource,after:InstallationSource|undefined){
 if(!after||after.raw!==before.raw||after.draftRaw!==before.draftRaw)throw Error("Místní data se během převodu změnila. Zavři ostatní karty a zkus převod znovu.");
}
export async function migrateInstallation(deps:MigrationDependencies):Promise<"fresh"|"already-current"|"migrated">{
 const source=deps.read();
 if(!source)return "fresh";
 if(source.data.planFormat===2){
  // A crash after the localStorage commit but before acknowledgement is harmless.
  // Never recreate plans on a subsequent launch, even if they have been deleted.
  const j=await deps.journal();if(j)await deps.complete(j);
  return "already-current";
 }
 const sourceHash=await planSourceHash(source.plans),draftHash=await sourceDraftHash(source.data);
 let journal=await deps.journal();
 if(journal){
  if(journal.sourceHash!==sourceHash||journal.draftHash!==draftHash)throw Error("Zdrojové plány nebo rozpracovaný trénink se po přerušeném převodu změnily.");
 }else{
  const prepared=await prepareLocalPlanMigration(source.plans,deps.convert);
  prepared.journal.draftHash=draftHash;
  const active=await prepareActiveDraft(source.data,prepared.journal,deps.convert);
  assertSourceSame(source,deps.read());
  journal=await deps.stage(prepared.packages,prepared.journal,active,{raw:source.raw,draftRaw:source.draftRaw});
 }
 if(journal.sourceHash!==sourceHash||journal.draftHash!==draftHash)throw Error("Neshoda migračního záznamu.");
 const byId=new Map<string,Manifest>();
 for(const id of journal.packageIds){
  const p=await deps.getPackage(id);if(!p)throw Error("Připravený plán chybí: "+id);
  const decoded=await decodeFitkoV2(new Uint8Array(await p.archive.arrayBuffer()));byId.set(id,decoded.manifest);
 }
 for(const p of source.plans){
  const binding=Object.hasOwn(journal.bindings,p.id)?journal.bindings[p.id]:undefined;
  if(!binding||!byId.get(binding.packageId)?.plan.variants.some((v:Manifest)=>v.id===binding.variantId))throw Error("Převedená varianta chybí: "+p.name);
 }
 if(source.data.draft||source.data.timedDraft){
  const active=await deps.active(),progress=active?.migrationProgress;
  if(!active||!progress||source.data.draft&&(!("strength" in progress)||progress.strength.id!==source.data.draft.id)||source.data.timedDraft&&(!("timed" in progress)||progress.timed.id!==source.data.timedDraft.id))throw Error("Převedený rozpracovaný trénink chybí.");
  const snapshot=await decodeFitkoV2(new Uint8Array(await active.archive.arrayBuffer()));
  const sourceId=source.data.draft?.workout.id??source.data.timedDraft?.planId;
  const binding=sourceId&&Object.hasOwn(journal.bindings,sourceId)?journal.bindings[sourceId]:undefined;
  if(!snapshot.manifest.plan.variants.some((v:Manifest)=>v.id===active.variantId)||binding&&(active.packageId!==binding.packageId||active.variantId!==binding.variantId))throw Error("Převedený rozpracovaný trénink neodpovídá variantě.");
 }
 assertSourceSame(source,deps.read());
 // No await between the compare and the commit. The browser adapter holds the
 // same Web Lock as normal local writes. Failure leaves the original source.
 deps.commit(source,finishPlanMigration(source.data,journal));
 await deps.complete(journal);
 return "migrated";
}
