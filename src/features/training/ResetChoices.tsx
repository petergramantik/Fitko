import { useState } from "react";
import { resetPlans, resetLightDay } from "../../data/ttReset";
import { currentHealth } from "../../engine/currentHealth";
import type { Data } from "../../domain/data";
import { TrainingIcon } from "../../components/TrainingIcon";
export function ResetChoices({data,date,start,group}:{data:Data;date:string;start:(id:string)=>void;group?:"bh"|"foot"}) {
  const [selected,setSelected]=useState<"bh"|"foot"|undefined>(group);
  const health=currentHealth(data,date);
  return <>
    {!group && <div className="training-grid">{(["bh","foot"] as const).map(key=><button type="button" className="training-tile" key={key} onClick={()=>setSelected(selected===key?undefined:key)} aria-expanded={selected===key}><TrainingIcon kind={key==="bh"?"table-tennis":"footwork"}/><b>{key==="bh"?"BH Reset":"Footwork Reset"}</b></button>)}</div>}
    {selected && <div className="training-variants">{resetPlans(data).filter(plan=>plan.id.startsWith("tt-reset-"+selected)).map(plan=>{
      const light=plan.id.endsWith("-light");
      const reason=health.ill?"Doporučen odpočinek":health.areas.size?"Zdravotní omezení":!light&&(resetLightDay(data,date)||(selected==="foot"&&![1,4,6].includes(new Date(date+"T12:00:00").getDay())))?"Doporučena lehká varianta":undefined;
      return <button key={plan.id} className={"choice"+(reason?" training-muted":"")} onClick={()=>start(plan.id)}><span><b>{plan.name}</b><small>{reason??"Doporučená varianta"}</small></span><span>▶</span></button>;
    })}</div>}
  </>;
}
