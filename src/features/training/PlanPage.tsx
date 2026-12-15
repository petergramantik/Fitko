import type {SessionChoice} from "../../domain/dashboardModel";
import {OpenSetPlans} from "./OpenSetPlans";
export function PlanPage({startPlan,onExit}:{startPlan:(id:string,choice?:SessionChoice)=>Promise<void>;onExit:()=>void}){return <OpenSetPlans startPlan={startPlan} onExit={onExit}/>;}
