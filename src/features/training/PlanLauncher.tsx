import {isRegularPlan} from "../../domain/planSchedule";
import { useState,type ReactNode } from "react";
import {useBackStep} from "../../domain/useBackStep";
import type { Data } from "../../domain/data";
import { timedPlans } from "../../data/timedRoutines";
import { TrainingIcon } from "../../components/TrainingIcon";
import { resetLightDay } from "../../data/ttReset";
import { currentHealth } from "../../engine/currentHealth";
export function PlanLauncher({data,date,regular,start,startTimed,extra}:{data:Data;extra?:ReactNode;date:string;regular:boolean;start:(id:string)=>void;startTimed:(id:string)=>void}){
 const [selected,setSelected]=useState<string>();
 useBackStep(!!selected,()=>setSelected(undefined));
 const health=currentHealth(data,date);
 const plans=[...data.workouts.filter(p=>!p.archived).map(p=>({id:p.id,name:p.name,group:p.group,regular:isRegularPlan(p),kind:"strength" as const,run:()=>start(p.id)})),...timedPlans(data).filter(p=>!p.archived).map(p=>({id:p.id,name:p.name,group:p.group,regular:isRegularPlan(p),kind:p.category==="table-tennis"?"table-tennis" as const:p.category==="footwork"?"footwork" as const:p.kind,run:()=>startTimed(p.id)}))].filter(p=>p.regular===regular);
 const groups=new Map<string,typeof plans>();
 for(const p of plans){const key=p.group?.trim()?"group:"+p.group.trim():"plan:"+p.id;groups.set(key,[...(groups.get(key)??[]),p]);}
 const muted=(p:typeof plans[number])=>health.ill||health.areas.size>0||(p.id.startsWith("tt-reset-")&&!p.id.endsWith("-light")&&resetLightDay(data,date));
 return <><div className="training-grid">{[...groups].map(([key,items])=><button key={key} className={"training-tile"+(items.every(muted)?" training-muted":"")} aria-expanded={items.length>1?selected===key:undefined} onClick={()=>items.length===1?items[0].run():setSelected(selected===key?undefined:key)}><TrainingIcon kind={items[0].kind}/><b>{items.length>1?items[0].group:items[0].name}</b></button>)}{extra}</div>{selected&&groups.has(selected)&&groups.get(selected)!.map(p=><button key={p.id} className={"choice"+(muted(p)?" training-muted":"")} onClick={p.run}><span><b>{p.name}</b>{muted(p)&&<small>Zvaž lehčí variantu nebo úpravu</small>}</span><span>▶</span></button>)}</>;
}
