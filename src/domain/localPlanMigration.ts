import type {Data,Workout,TimedPlan} from "./data.ts";
import {isRegularPlan} from "./planSchedule.ts";
import {legacyKind} from "./fitkoLegacy.ts";
import {sha256,decodeFitkoV2,encodeFitkoV2,type Manifest} from "./fitkoV2.ts";
import type {LocalPlanMigrationJournal,StoredPackage} from "./fitkoV2Store.ts";
export type SourcePlan=Workout|TimedPlan;
export function groupSourcePlans(plans:SourcePlan[]):SourcePlan[][]{
 const ids=new Set<string>(),groups=new Map<string,SourcePlan[]>();
 for(const p of plans){
  if(ids.has(p.id))throw Error("Duplicitní ID zdrojového plánu: "+p.id);ids.add(p.id);
  const group=p.group?.trim(),key=JSON.stringify(["exercises" in p?"strength":"timed",legacyKind(p),isRegularPlan(p),!!p.archived,group?"group:"+group:"id:"+p.id]);
  groups.set(key,[...(groups.get(key)??[]),p]);
 }
 return [...groups.values()];
}
export async function planSourceHash(plans:SourcePlan[]){return sha256(new TextEncoder().encode(JSON.stringify(plans)));}
const distinct=(items:string[])=>[...new Set(items)];
export async function prepareLocalPlanMigration(plans:SourcePlan[],convert:(p:SourcePlan)=>Promise<Blob>,createdAt=Date.now()):Promise<{packages:StoredPackage[];journal:LocalPlanMigrationJournal}>{
 const packages:StoredPackage[]=[],bindings:LocalPlanMigrationJournal["bindings"]=Object.create(null);
 const sourceHash=await planSourceHash(plans);
 for(const group of groupSourcePlans(plans)){
  const decoded=[];
  for(const p of group){try{decoded.push(await decodeFitkoV2(new Uint8Array(await (await convert(p)).arrayBuffer())));}catch(e){throw Error("Nelze převést "+p.name+": "+(e instanceof Error?e.message:String(e)));}}
  const manifest:Manifest=structuredClone(decoded[0].manifest),media=new Map<string,Uint8Array>();
  const packageId="migration-"+(await planSourceHash(group)).slice(0,48);
  const variants:Manifest[]=[];const errors:Manifest[]=[];const assetByContent=new Map<string,Manifest>();
  manifest.exercises=[];manifest.assets=[];manifest.plan.equipment=[];manifest.requiredFeatures=[];manifest.optionalFeatures=[];
  for(let i=0;i<group.length;i++){
   const p=group[i],d=decoded[i],v=d.manifest.plan.variants[0];
   if(d.manifest.plan.variants.length!==1)throw Error("Převod jednoho zdrojového plánu musí mít jedinou variantu.");
   const name=group.length>1?p.name.startsWith(p.group+" · ")?p.name.slice((p.group??"").length+3):p.name:v.name;
   variants.push({...v,name});bindings[p.id]={packageId,variantId:v.id};
   const assetIds=new Map<string,string>();
   // The same illustration may occur in multiple variants. Reuse identical media
   // of the same role without discarding the per-exercise captions or ordering.
   for(const a of d.manifest.assets){
    const key=JSON.stringify([a.sha256,a.mime,a.role,a.alt]);
    const prior=assetByContent.get(key);
    if(prior){assetIds.set(a.id,prior.id);continue;}
    const bytes=d.entries.get(a.path);
    if(!bytes||media.has(a.path))throw Error("Kolize nebo chybějící médium při převodu variant");
    assetByContent.set(key,a);assetIds.set(a.id,a.id);manifest.assets.push(a);media.set(a.path,bytes);
   }
   for(const ex of d.manifest.exercises)manifest.exercises.push({...ex,technique:ex.technique.map((t:Manifest)=>({...t,assetId:assetIds.get(t.assetId)??t.assetId}))});
   manifest.plan.equipment.push(...d.manifest.plan.equipment);
   manifest.requiredFeatures.push(...d.manifest.requiredFeatures);manifest.optionalFeatures.push(...d.manifest.optionalFeatures);
   errors.push(...(d.manifest.extensions?.["cz.fitko.legacy"]?.unpairedErrors??[]).map((x:Manifest)=>({...x,assetId:assetIds.get(x.assetId)??x.assetId})));
  }
  manifest.plan.name=group.length>1?group[0].group!.trim():group[0].name;
  manifest.plan.variants=variants;
  manifest.requiredFeatures=distinct(manifest.requiredFeatures);manifest.optionalFeatures=distinct(manifest.optionalFeatures);
  // Preserve plan provenance and original scheduling/variant metadata without including training history.
  manifest.extensions={...manifest.extensions,"cz.fitko.legacy":{sourcePlans:group.map(p=>({id:p.id,kind:legacyKind(p),regular:isRegularPlan(p),...("exercises" in p?{slot:p.slot,varied:p.varied,rampUp:p.rampUp}:{group:p.group})})),unpairedErrors:errors}};
  const clean=JSON.parse(JSON.stringify(manifest));const bytes=await encodeFitkoV2(clean,media);
  packages.push({id:packageId,manifest:clean,archive:new Blob([Uint8Array.from(bytes)],{type:"application/zip"}),importedAt:createdAt,...(group[0].archived?{archived:true}:{})});
 }
 return {packages,journal:{sourceHash,bindings,packageIds:packages.map(p=>p.id)}};
}
/** No destructive cleanup until the source still matches and the complete package batch is durable.
 * Historical sessions keep their own snapshots; calendar events keep IDs and occurrence overrides.
 * An unfinished workout requires a separate lossless state migration before cleanup.
 */
export function bindMigratedCalendar(data:Data,journal:LocalPlanMigrationJournal):Data{
 return {...data,events:data.events.map(event=>{
  if(!event.workoutId||!Object.hasOwn(journal.bindings,event.workoutId))return event;
  const {workoutId,...rest}=event;
  return {...rest,portablePlan:journal.bindings[workoutId]};
 })};
}

export async function sourceDraftHash(data:Pick<Data,"draft"|"timedDraft">){return sha256(new TextEncoder().encode(JSON.stringify([data.draft??null,data.timedDraft??null])));}
