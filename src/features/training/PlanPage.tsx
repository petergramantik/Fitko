import {useState} from "react";
import {OpenSetPlans} from "./OpenSetPlans";
import {PortablePlans} from "./PortablePlans";
export function PlanPage({portableLaunch,consumePortableLaunch,startPlan}:{portableLaunch?:number;consumePortableLaunch?:()=>void;startPlan:(packageId:string,variantId:string)=>Promise<void>}){
 const [native,setNative]=useState(false);
 // Development transition only. Remove legacy entry when replacement is complete.
 if(native)return <><button onClick={()=>setNative(false)}>Stávající tréninky</button><OpenSetPlans/></>;
 return <><button onClick={()=>setNative(true)}>OpenSet · vývoj</button><PortablePlans launch={portableLaunch} consumeLaunch={consumePortableLaunch} startPlan={startPlan} layout={({regular,oneOff,management,resume})=><section className="page-section">{resume}<article className="panel"><h2>Pravidelné</h2><div className="training-grid">{regular}</div></article><article className="panel"><h2>Nárazové</h2><div className="training-grid">{oneOff}</div></article><details className="panel training-management"><summary>Správa tréninkových plánů</summary>{management}</details></section>}/></>;
}
