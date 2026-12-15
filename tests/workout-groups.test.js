import test from "node:test";
import assert from "node:assert/strict";
import {nativeChoices} from "../src/domain/opensetActivity.ts";
import {workoutGroup,recommendDuration} from "../src/domain/workoutGroups.ts";
const date="2026-12-15", yesterday="2026-12-14";
const plan=(id,name,kind="table-tennis",extra={})=>({id,token:id,importedAt:0,document:{id,name,app_fitko_category:kind,app_fitko_schedule:"regular",...extra}});
const plans=[plan("a","Silový A","strength"),plan("b","Silový B","strength"),plan("bh-long","BH technika · 15 min"),plan("bh-short","BH technika – krátký 5 min"),plan("fw-long","Footwork technika (20 min)"),plan("fw-short","Footwork technika – 5 min")];
const context={checkin:{date,sleepHours:8,fatigue:1,pain:"none",illness:false}};
const select=(entries=[],runs=[],ctx=context)=>nativeChoices(plans,runs,entries,date,ctx);
const ids=x=>x.map(c=>c.plan.id).sort();
test("only three suggestions and real durations; no private workout seeding",()=>{
 assert.deepEqual(ids(select()),["a","bh-long","fw-long"]);
 assert.deepEqual(select().filter(c=>c.group).map(c=>c.group.minutes).sort((a,b)=>a-b),[15,20]);
 assert.deepEqual(ids(select([],[],{})),["a","bh-short","fw-short"]);
 assert.deepEqual(nativeChoices([],[],[],date,context),[]);
});
test("local fatigue and impending sport select independently",()=>{
 const football={id:"f",date:yesterday,kind:"football",status:"completed",actualRpe:7};
 assert.deepEqual(ids(select([football])),["a","bh-long","fw-short"]);
 const match={id:"m",date:"2026-12-16",kind:"match",status:"planned"};
 assert.deepEqual(ids(select([match])),["a","bh-short","fw-short"]);
 assert.deepEqual(ids(select([],[],{...context,ill:true})),["a"]);
});
test("completion and scheduled variant suppress the entire group, not other groups",()=>{
 const run={id:"r",planId:"bh-short",workout:plans[3].document,document:{completed_at:new Date(2026,11,15,12).toISOString()}};
 assert.deepEqual(ids(select([], [run])),["a","fw-long"]);
 assert.deepEqual(ids(select([{date,kind:"table-tennis",status:"planned",event:{openSetWorkoutId:"fw-short"}}])),["a","bh-long"]);
 const cancelled={date,kind:"table-tennis",status:"cancelled",event:{openSetWorkoutId:"fw-short"}};
 assert.deepEqual(ids(select([cancelled])),["a","bh-long","fw-long"]);
});
test("explicit independent grouping and unchanged unrelated workouts",()=>{
 const meta={id:"stable-group",label:"Mobilita",minutes:5,area:"general"};
 const x=plan("x","First","mobility",{app_fitko_variant_group:meta}),y=plan("y","Second","mobility",{app_fitko_variant_group:{...meta,minutes:12}});
 assert.equal(workoutGroup(x.document,"mobility").id,workoutGroup(y.document,"mobility").id);
 assert.deepEqual(ids(nativeChoices([x,y],[],[],date,context)),["y"]);
 assert.equal(workoutGroup({name:"Regular technique"},"table-tennis"),undefined);
 assert.equal(recommendDuration("upper",[],date,{...context,areas:new Set(["shoulder"])}).rest,true);
 assert.equal(recommendDuration("lower",[],date,{...context,areas:new Set(["shoulder"])}).rest,undefined);
});
