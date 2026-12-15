import type {PortableRun} from "./fitkoV2Store.ts";
import type {ProgramStep} from "./fitkoV2Program.ts";
import {confirmed,entered} from "./training.ts";
export function migratedStepInputs(run:PortableRun,steps:ProgramStep[],index:number):Pick<PortableRun,"reps"|"weight"|"rir"|"techniqueStable">{
 const empty={reps:"",weight:"",rir:undefined,techniqueStable:undefined};
 const progress=run.migrationProgress;if(!progress||!("strength" in progress)||!steps[index])return empty;
 const originalId=steps[index].block.extensions?.["cz.fitko.legacy"]?.originalExerciseId;
 if(typeof originalId!=="string")return empty;
 const n=steps.slice(0,index).filter(s=>s.block.extensions?.["cz.fitko.legacy"]?.originalExerciseId===originalId).length;
 const set=progress.strength.logs[originalId]?.[n];
 if(!set||confirmed(set)||!entered(set))return empty;
 return {reps:set.reps>0?String(set.reps):"",weight:set.weightEntered||set.weight>0?String(set.weight):"",rir:set.rir,techniqueStable:set.techniqueStable};
}
export function isManualStrengthStep(step:ProgramStep|undefined){
 return step?.block.type==="manual"&&typeof step.block.extensions?.["cz.fitko.legacy"]?.originalExerciseId==="string";
}
