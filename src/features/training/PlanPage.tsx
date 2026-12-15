import type {SessionChoice} from "../../domain/dashboardModel";
import {OpenSetPlans} from "./OpenSetPlans";
export function PlanPage({startPlan,onExit,addToday}:{startPlan:(id:string,choice?:SessionChoice)=>Promise<void>;onExit:()=>void;addToday:(id:string)=>Promise<void>}){return <OpenSetPlans startPlan={startPlan} onExit={onExit} addToday={addToday}/>;}
