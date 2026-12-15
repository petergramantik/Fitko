import type {TimedStep} from "./data.ts";
import {getExercise,exerciseGuideId} from "../data/exercises.ts";
/** Resolve a historical exercise from its own ID or unambiguous library name,
 * never by constructing an entire default workout. */
export function storedTimedExerciseId(step:TimedStep){
 if(step.exerciseId)return getExercise(step.exerciseId)?step.exerciseId:undefined;
 if(step.phase!=="work")return undefined;
 return exerciseGuideId({id:"historical-timed-exercise",name:step.title,sets:1,reps:"1"});
}
