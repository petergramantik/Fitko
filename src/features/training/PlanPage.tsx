import {OpenSetPlans} from "./OpenSetPlans";
export function PlanPage({startPlan}:{startPlan:(id:string)=>Promise<void>}){return <OpenSetPlans startPlan={startPlan}/>;}
