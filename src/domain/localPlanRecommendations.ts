import type {StoredPackage,PortableRun} from "./fitkoV2Store.ts";
import type {Occurrence} from "./calendar.ts";
import {portableKind} from "./fitkoActivity.ts";
import type {Manifest} from "./fitkoV2.ts";
/** A suggestion is an existing regular local plan, never an implicitly seeded plan.
 * Calendar entries and completed runs take precedence; light variants are merely
 * ordered by known duration, never disabled or assumed to have lower intensity.
 */
export function localPlanChoices(plans:StoredPackage[],runs:PortableRun[],entries:Occurrence[],date:string,caution:boolean){
 const linked=new Set(entries.filter(e=>e.date===date&&e.status!=="cancelled").flatMap(e=>e.event?.portablePlan?[e.event.portablePlan.packageId]:[]));
 const last=new Map<string,number>(),done=new Set<string>();
 for(const r of runs){if(r.finishedAt===undefined)continue;last.set(r.packageId,Math.max(last.get(r.packageId)??0,r.finishedAt));const d=new Date(r.finishedAt);const day=[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");if(day===date)done.add(r.packageId);}
 const eligible=plans.filter(p=>!p.archived&&p.manifest.plan.scheduleMode==="regular"&&!linked.has(p.id)&&!done.has(p.id));
 const sorted=eligible.slice().sort((a,b)=>(last.get(a.id)??0)-(last.get(b.id)??0)||a.manifest.plan.name.localeCompare(b.manifest.plan.name,"cs"));
 // At most one unscheduled strength suggestion; other regular plans remain available.
 let strength=false;
 return sorted.flatMap(p=>{const kind=portableKind(p.manifest);if(kind==="strength"){if(strength||entries.some(e=>e.date===date&&e.kind==="strength"&&e.status!=="cancelled"))return [];strength=true;}
 const variants=(p.manifest.plan.variants as Manifest[]).slice();
 if(caution)variants.sort((a,b)=>(a.estimatedDurationSec??Infinity)-(b.estimatedDurationSec??Infinity));
 return [{plan:p,kind,variants}];
 });
}
