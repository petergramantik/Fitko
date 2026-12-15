import type {SessionChoice} from "../../domain/dashboardModel";
import type {Data} from "../../domain/data";
import {OpenSetPlans} from "./OpenSetPlans";
export function PlanPage({startPlan,onExit,addToday,data,date}:{startPlan:(id:string,choice?:SessionChoice)=>Promise<void>;onExit:()=>void;addToday:(id:string)=>Promise<void>;data:Data;date:string}){return <OpenSetPlans startPlan={startPlan} onExit={onExit} addToday={addToday} data={data} date={date}/>;}
