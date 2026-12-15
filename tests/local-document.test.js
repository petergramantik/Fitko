import test from "node:test";import assert from "node:assert/strict";
import {emptyLocalDocument,storedSourcePlans} from "../src/domain/localDocument.ts";
import {validateData} from "../src/dataValidation.js";
test("no implicit prescriptions survive final cleanup",()=>{
 const d=validateData({sessions:[]},emptyLocalDocument);
 assert.deepEqual(storedSourcePlans(d),[]);
 const p={id:"private",name:"Vlastní plán",exercises:[{id:"ex",name:"Cvik",sets:2,reps:"8"}]};
 assert.deepEqual(storedSourcePlans({...d,workouts:[p]}),[p]);
});

test("obsolete plan metadata is discarded without removing historical sessions or current coach settings",()=>{
 const stored={...emptyLocalDocument,planFormat:2,coachAuto:true,
  planRevisions:[{previous:{id:"old"},next:{id:"old"}}],variantPicks:[{planId:"old"}],setupIds:["old"],lastAutoWeek:"2026-04-06",
  sessions:[{id:"old-session",workoutId:"old",date:"2026-04-06",logs:{},note:"Záznam"}]};
 const d=validateData(stored,emptyLocalDocument);
 for(const key of ["planRevisions","variantPicks","setupIds","lastAutoWeek"])assert.equal(Object.hasOwn(d,key),false,key);
 assert.equal(d.coachAuto,true);
 assert.equal(d.sessions[0].id,"old-session");
 assert.equal(d.sessions[0].note,"Záznam");
 assert.deepEqual(storedSourcePlans(d),[]);
});
