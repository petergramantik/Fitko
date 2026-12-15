import test from "node:test";import assert from "node:assert/strict";
import {emptyLocalDocument,storedSourcePlans} from "../src/domain/localDocument.ts";
import {validateData} from "../src/dataValidation.js";
test("no implicit prescriptions survive final cleanup",()=>{
 const d=validateData({sessions:[]},emptyLocalDocument);
 assert.deepEqual(storedSourcePlans(d),[]);
 const p={id:"private",name:"Vlastní plán",exercises:[{id:"ex",name:"Cvik",sets:2,reps:"8"}]};
 assert.deepEqual(storedSourcePlans({...d,workouts:[p]}),[p]);
});
