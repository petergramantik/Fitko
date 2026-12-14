import test from "node:test";
import assert from "node:assert/strict";
import {encodePlan,decodePlan,addSharedPlan} from "../src/domain/sharedPlan.ts";
import {timedPlans} from "../src/data/timedRoutines.ts";
import {resetPlans} from "../src/data/ttReset.ts";
import {validateData} from "../src/dataValidation.js";
const fixture=()=>({workouts:[],sessions:[],health:[],events:[],measurements:[],nutrition:[]});
test("shared strength plans export only plan fields, import as independent copies",()=>{
 const data=fixture();
 const plan={id:"A",name:"Silový",slot:"A",exercises:[{id:"A-1",name:"Dřep",sets:3,reps:"10",privateNote:"secret"}],health:[{secret:true}],sessions:[{secret:true}]};
 const encoded=encodePlan({type:"strength",plan});
 assert.ok(!encoded.includes("secret"));
 const input=decodePlan(encoded);
 const first=addSharedPlan(data,input);
 const second=addSharedPlan(first,input);
 assert.equal(second.workouts.length,2);
 assert.notEqual(second.workouts[0].id,second.workouts[1].id);
 assert.equal(second.workouts[0].regular,true);
 assert.equal(second.workouts[0].slot,undefined);
 assert.equal(second.sessions,data.sessions);
 assert.equal(second.health,data.health);
 assert.equal(second.events,data.events);
 assert.doesNotThrow(()=>validateData(second,data));
});
test("all built-in timed plans round trip and edited reset remains after reload",()=>{
 const data=fixture();
 const plans=timedPlans(data);
 assert.equal(plans.length,6);
 for(const plan of plans){const imported=addSharedPlan(data,decodePlan(encodePlan({type:"timed",plan})));assert.equal(imported.timedPlans.length,7);assert.doesNotThrow(()=>validateData(imported,data));}
 const edited={...resetPlans(data)[0],name:"Vlastní BH",steps:resetPlans(data)[0].steps.map((s,i)=>i===0?{...s,seconds:100}:s)};
 const restored=validateData({...data,timedPlans:plans.map(p=>p.id===edited.id?edited:p)},data);
 assert.equal(resetPlans(restored)[0].name,"Vlastní BH");
 assert.equal(resetPlans(restored)[0].steps[0].seconds,100);
});
test("invalid or full backup imports rejected",()=>{
 assert.throws(()=>decodePlan(JSON.stringify(fixture())));
 assert.throws(()=>decodePlan(JSON.stringify({format:"fitko-plan",version:1,type:"timed",plan:{id:"x",name:"X",kind:"hiit",steps:[{title:"x",instruction:"",seconds:-1,phase:"work"}]}})));
});
