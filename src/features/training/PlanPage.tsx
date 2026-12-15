import type {SessionChoice} from "../../domain/dashboardModel";
import {OpenSetPlans} from "./OpenSetPlans";
export function PlanPage({startPlan}:{startPlan:(id:string,choice?:SessionChoice)=>Promise<void>}){return <OpenSetPlans startPlan={startPlan}/>;}
