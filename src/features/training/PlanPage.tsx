import {PortablePlans} from "./PortablePlans";
export function PlanPage({portableLaunch,consumePortableLaunch,startPlan}:{portableLaunch?:number;consumePortableLaunch?:()=>void;startPlan:(packageId:string,variantId:string)=>Promise<void>}){
 return <PortablePlans launch={portableLaunch} consumeLaunch={consumePortableLaunch} startPlan={startPlan} layout={({regular,oneOff,management,resume})=><section className="page-section">{resume}<article className="panel"><h2>Pravidelné</h2><div className="training-grid">{regular}</div></article><article className="panel"><h2>Nárazové</h2><div className="training-grid">{oneOff}</div></article><details className="panel training-management"><summary>Správa tréninkových plánů</summary>{management}</details></section>}/>;
}
