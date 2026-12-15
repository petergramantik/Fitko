import test from "node:test";import assert from "node:assert/strict";
import {localPlanChoices} from "../src/domain/localPlanRecommendations.ts";
const plan=(id,category="strength",other={})=>({id,manifest:{plan:{name:id,category,sport:"general",scheduleMode:"regular",variants:[{id:"long",estimatedDurationSec:600},{id:"short",estimatedDurationSec:300}]}},...other});
const date="2026-12-15";
test("no built-in choices, archive and one-off plans excluded",()=>{
 assert.deepEqual(localPlanChoices([],[],[],date,false),[]);
 const one=plan("one");one.manifest.plan.scheduleMode="one-off";
 assert.deepEqual(localPlanChoices([one,plan("archived","strength",{archived:true})],[],[],date,false),[]);
});
test("regular plans prefer least recently performed; caution orders known shorter variants, never blocks them",()=>{
 const a=plan("a"),b=plan("b"),foot=plan("foot","footwork");
 const runs=[{packageId:"a",finishedAt:new Date("2026-12-13T12:00:00").getTime()}];
 const result=localPlanChoices([a,b,foot],runs,[],date,true);
 assert.deepEqual(result.map(x=>x.plan.id),["b","foot"]);assert.deepEqual(result[0].variants.map(v=>v.id),["short","long"]);
});
test("calendar and completed activities take precedence",()=>{
 const a=plan("a"),b=plan("b","footwork");
 const entries=[{date,status:"planned",kind:"strength",event:{portablePlan:{packageId:"a"}}}];
 const runs=[{packageId:"b",finishedAt:new Date(date+"T12:00:00").getTime()}];
 assert.deepEqual(localPlanChoices([a,b],runs,entries,date,false),[]);
});
