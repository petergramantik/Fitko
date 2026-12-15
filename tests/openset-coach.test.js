import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {nativeSuggestions,revisedNativeWorkout,automaticNativeRevision} from "../src/domain/opensetCoach.ts";
import {expandOpenSet,recordOpenSet,completeOpenSet} from "../src/domain/opensetEngine.ts";
const lib=JSON.parse(readFileSync(new URL("../public/spec/catalog-base.json",import.meta.url),"utf8"));
const workout={openset_version:"1.2",type:"workout",id:"example",name:"Example",sports:["strength"],library:{id:lib.id,version:lib.version},blocks:[{series:[{execution_mode:"SEQUENTIAL",exercises:[{exercise_id:"bench_press",sets:Array.from({length:2},()=>({dimensions:["reps","load"],reps:{type:"range",min:6,max:8},load:{type:"fixed",value:40,unit:"kg"}}))}]}]}]};
const plan={id:"p",document:workout,token:"t",importedAt:1};
const time="2026-12-15T12:00:00Z";
const data={events:[],sessions:[],health:[],equipment:[{id:"b",name:"Bar",kind:"bar",kg:20,count:1},{id:"p",name:"Plates",kind:"plate",kg:10,count:2},{id:"p2",name:"Small plates",kind:"plate",kg:1,count:2}]};
function run(quality={rir:2,techniqueStable:true},reps=8){
 const steps=expandOpenSet(workout,lib),results=steps.map(s=>recordOpenSet(s,{started_at:time,completed_at:time,actuals:{reps:{value:reps},load:{value:40,unit:"kg"}},quality}));
 return {id:"r",planId:plan.id,workout,library:lib,document:completeOpenSet(workout,lib,results,{id:"r",started_at:time,completed_at:time})};
}
test("native progression requires matched evidence and achievable balanced load",()=>{
 const suggestions=nativeSuggestions(data,[plan],[run()],"2026-12-15",false);assert.equal(suggestions.length,1);assert.equal(suggestions[0].nextKg,42);
 const revised=revisedNativeWorkout(plan,suggestions[0]);assert.equal(revised.blocks[0].series[0].exercises[0].sets[0].load.value,42);assert.equal(workout.blocks[0].series[0].exercises[0].sets[0].load.value,40);
 assert.throws(()=>revisedNativeWorkout({...plan,token:"stale"},suggestions[0]));
 for(const quality of [{rir:1,techniqueStable:true},{rir:2},{techniqueStable:true},{}])assert.deepEqual(nativeSuggestions(data,[plan],[run(quality)],"2026-12-15",false),[]);
 assert.deepEqual(nativeSuggestions(data,[plan],[run(undefined,7)],"2026-12-15",false),[]);
 assert.deepEqual(nativeSuggestions(data,[plan],[run()],"2026-12-15",true),[]);
 assert.deepEqual(nativeSuggestions({...data,equipment:[]} ,[plan],[run()],"2026-12-15",false),[]);
 assert.deepEqual(nativeSuggestions({...data,health:[{active:true,startDate:"2026-12-15",kind:"illness"}]},[plan],[run()],"2026-12-15",false),[]);
});
test("quality is stored separately without polluting standard set execution",()=>{
 const r=run();assert.deepEqual(r.document.app_fitko_set_quality,[{rir:2,techniqueStable:true},{rir:2,techniqueStable:true}]);assert.equal(r.document.set_executions[0].quality,undefined);
 const s=expandOpenSet(workout,lib)[0];assert.throws(()=>recordOpenSet(s,{started_at:time,completed_at:time,actuals:{},skip:true,quality:{rir:2}}));
});

test("opt-in automatic progression requires two independent recent performances",()=>{
 const a=run(),day="2026-12-13T12:00:00Z",b={...run(),id:"prior",document:{...run().document,started_at:day,completed_at:day}};
 const today="2026-12-16",enabled={...data,coachAuto:true};
 assert.equal(automaticNativeRevision(data,plan,[a,b],today,false).suggestions.length,0);
 assert.equal(automaticNativeRevision(enabled,plan,[a],today,false).suggestions.length,0);
 assert.equal(automaticNativeRevision(enabled,plan,[a,{...a,id:"duplicate"}],today,false).suggestions.length,0);
 assert.equal(automaticNativeRevision(enabled,plan,[a,b],"2026-12-15",false).suggestions.length,0);
 const result=automaticNativeRevision(enabled,plan,[a,b],today,false);
 assert.equal(result.suggestions.length,1);assert.equal(result.document.blocks[0].series[0].exercises[0].sets[0].load.value,42);
 assert.equal(automaticNativeRevision(enabled,{...plan,document:result.document},[a,b],today,false).suggestions.length,0);
});
