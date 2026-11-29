import test from "node:test";
import assert from "node:assert/strict";
import {validateData,validDate} from "../src/dataValidation.js";

const initial={workouts:[{id:"A",name:"Plan A",exercises:[{id:"A-1",name:"Row",sets:3,reps:"8"}]}],sessions:[],measurements:[],events:[],health:[],nutrition:[]};
const valid={workouts:initial.workouts,sessions:[],measurements:[],events:[],health:[],nutrition:[]};

test("accepts a valid backup and fills absent collections",()=>{const result=validateData({workouts:initial.workouts},initial);assert.deepEqual(result.sessions,[]);assert.deepEqual(result.nutrition,[]);});
test("rejects a non-object backup",()=>{assert.throws(()=>validateData(null,initial),/Invalid data/);assert.throws(()=>validateData([],initial),/Invalid data/);});
test("rejects malformed collection types",()=>{assert.throws(()=>validateData({...valid,sessions:{}},initial),/Invalid sessions/);});
test("rejects impossible calendar dates",()=>{assert.equal(validDate("2024-02-29"),true);assert.equal(validDate("2025-02-29"),false);assert.throws(()=>validateData({...valid,sessions:[{id:"s",workoutId:"A",date:"2025-02-29",logs:{}}]},initial),/Invalid sessions/);});
test("rejects duplicate exercise IDs",()=>{const workouts=[{...initial.workouts[0],exercises:[...initial.workouts[0].exercises,{id:"A-1",name:"Press",sets:2,reps:"8"}]}];assert.throws(()=>validateData({...valid,workouts},initial),/Duplicate exercise IDs/);});
test("rejects invalid measurement values",()=>{assert.throws(()=>validateData({...valid,measurements:[{id:"m",date:"2026-01-01",weight:-1,fat:20,muscle:30}]},initial),/Invalid measurements/);});
test("rejects invalid workout log values",()=>{assert.throws(()=>validateData({...valid,sessions:[{id:"s",workoutId:"A",date:"2026-01-01",logs:{"A-1":[{weight:-1,reps:8}]}}]},initial),/Invalid sessions/);});
