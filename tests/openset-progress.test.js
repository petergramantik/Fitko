import test from "node:test";
import assert from "node:assert/strict";
import {nativeProgress} from "../src/domain/opensetProgress.ts";
test("native progress uses real values, separates units and sums kg volume",()=>{
 const run={id:"r",library:{id:"lib",exercises:[{id:"squat",name:{cs:"Dřep"}}]},workout:{name:"Test"},document:{completed_at:"2026-12-15T12:00:00Z",set_executions:[
 {exercise_id:"squat",status:"completed",dimensions:{reps:{value:8},load:{value:20,unit:"kg"}}},
 {exercise_id:"squat",status:"partial",dimensions:{reps:{value:6},load:{value:25,unit:"kg"}}},
 {exercise_id:"squat",status:"completed",dimensions:{load:{value:70,unit:"%1RM"}}},
 {exercise_id:"squat",status:"skipped",dimensions:{load:{value:100,unit:"kg"}}}
 ]}};
 const g=[...nativeProgress([run]).values()][0];assert.equal(g.name,"Dřep");
 const v=(d,u)=>g.metrics.find(m=>m.dimension===d&&m.unit===u).points[0].value;
 assert.equal(v("load","kg"),25);assert.equal(v("load","%1RM"),70);assert.equal(v("volume","kg × op."),310);assert.equal(v("reps",""),8);
});