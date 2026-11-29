import test from "node:test";
import assert from "node:assert/strict";
import {validateData,validDate} from "../src/dataValidation.js";

const initial={workouts:[{id:"A",name:"Plan A",exercises:[{id:"A-1",name:"Row",sets:3,reps:"8"}]}],sessions:[],measurements:[],events:[],health:[],nutrition:[]};
const valid={workouts:initial.workouts,sessions:[],measurements:[],events:[],health:[],nutrition:[]};

test("accepts a valid backup and fills absent collections",()=>{const result=validateData({workouts:initial.workouts},initial);assert.deepEqual(result.sessions,[]);assert.deepEqual(result.nutrition,[]);});
test("rejects a non-object backup",()=>{assert.throws(()=>validateData(null,initial),/Invalid data/);assert.throws(()=>validateData([],initial),/Invalid data/);});
test("rejects malformed collection types",()=>{assert.throws(()=>validateData({...valid,sessions:{}},initial),/Invalid sessions/);});
test("rejects impossible calendar dates",()=>{assert.equal(validDate("2024-02-29"),true);assert.equal(validDate("2025-02-29"),false);assert.throws(()=>validateData({...valid,sessions:[{id:"s",workoutId:"A",date:"2025-02-29",logs:{}}]},initial),/Invalid sessions/);});
test("validates leap-century and date boundaries",()=>{assert.equal(validDate("2000-02-29"),true);assert.equal(validDate("1900-02-29"),false);for(const date of ["2024-00-10","2024-13-01","2024-01-00","2024-04-31","24-01-01","2024-1-01"," 2024-01-01"])assert.equal(validDate(date),false,date);});
test("rejects duplicate exercise IDs",()=>{const workouts=[{...initial.workouts[0],exercises:[...initial.workouts[0].exercises,{id:"A-1",name:"Press",sets:2,reps:"8"}]}];assert.throws(()=>validateData({...valid,workouts},initial),/Duplicate exercise IDs/);});
test("rejects invalid measurement values",()=>{assert.throws(()=>validateData({...valid,measurements:[{id:"m",date:"2026-01-01",weight:-1,fat:20,muscle:30}]},initial),/Invalid measurements/);});
test("rejects invalid workout log values",()=>{assert.throws(()=>validateData({...valid,sessions:[{id:"s",workoutId:"A",date:"2026-01-01",logs:{"A-1":[{weight:-1,reps:8}]}}]},initial),/Invalid sessions/);});
test("assigns deterministic IDs to legacy exercises without mutating the backup",()=>{const legacy={...valid,workouts:[{id:"legacy",name:"Legacy",exercises:[{name:"Squat",sets:3,reps:"8"},{name:"Press",sets:2,reps:"10"}]}]};const original=structuredClone(legacy);const first=validateData(legacy,initial);const second=validateData(legacy,initial);assert.deepEqual(first.workouts[0].exercises.map(e=>e.id),["legacy-exercise-1","legacy-exercise-2"]);assert.deepEqual(second.workouts[0].exercises.map(e=>e.id),["legacy-exercise-1","legacy-exercise-2"]);assert.deepEqual(legacy,original);});
