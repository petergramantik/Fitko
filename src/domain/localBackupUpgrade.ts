import type {FullSnapshot} from "./fitkoBackup.ts";
import {prepareLocalPlanMigration,type SourcePlan} from "./localPlanMigration.ts";
import {prepareActiveDraft} from "./localDraftMigration.ts";
import {finishPlanMigration} from "./localPlanBootstrap.ts";
import type {Data} from "./data.ts";
/** Convert a decoded full backup in memory before changing any live data.
 * Existing imported packages/history are retained. The IDB restore transaction
 * receives only the completed, validated result, never half-converted plans.
 */
export async function upgradeLocalBackup(snapshot:FullSnapshot,sourcePlans:(data:Data)=>SourcePlan[],convert:(plan:SourcePlan)=>Promise<Blob>):Promise<FullSnapshot>{
 if(snapshot.data.planFormat===2)return snapshot;
 const prepared=await prepareLocalPlanMigration(sourcePlans(snapshot.data),convert,snapshot.createdAt);
 const active=await prepareActiveDraft(snapshot.data,prepared.journal,convert,snapshot.createdAt);
 if(active&&snapshot.runs.some(r=>r.id==="active"))throw Error("Záloha obsahuje dva rozpracované tréninky; nelze je bezpečně sloučit.");
 const ids=new Set(snapshot.packages.map(p=>p.id));
 if(prepared.packages.some(p=>ids.has(p.id)))throw Error("Záloha obsahuje nejednoznačné duplicitní plány.");
 return {...snapshot,data:finishPlanMigration(snapshot.data,prepared.journal),packages:[...snapshot.packages,...prepared.packages],runs:active?[...snapshot.runs,active]:snapshot.runs};
}
export function applicationShareUrl(url:string):string{
 const clean=new URL(url);clean.search="";clean.hash="";clean.username="";clean.password="";return clean.href;
}
