import type {Data} from "./data.ts";
/** Only explicitly stored prescriptions are eligible for recovery. No personal
 * sample plans, adaptive reset presets or implied workouts ship with Fitko. */
export const emptyLocalDocument:Data={workouts:[],timedPlans:[],sessions:[],events:[],measurements:[],health:[],nutrition:[]};
export function storedSourcePlans(data:Pick<Data,"workouts"|"timedPlans">){return [...data.workouts,...(data.timedPlans??[])];}
