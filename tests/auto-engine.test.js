import test from "node:test";
import assert from "node:assert/strict";
import {advanceAuto,autoCompatible,autoRemaining,initialAutoState,validateAutoState} from "../src/domain/autoEngine.ts";
const step=(id,duration,rest,mode="INTERVAL",name=id)=>({key:id,ref:{block:0,series:0,exercise:0,set:0},round:0,mode,exercise:{id,name},prescription:duration===undefined?{dimensions:["reps"],reps:{type:"fixed",value:8}}:{dimensions:["duration"],duration:{type:"fixed",value:duration,unit:"s"}},...(rest===undefined?{}:{rest:{type:"fixed",value:rest,unit:"s"}})});
const start=1_800_000_000_000;
function simulator(steps,prep=0){
 let auto=initialAutoState(steps,start,prep),results=[],now=start;
 return {get auto(){return auto;},get results(){return results;},act(action,elapsed=0){now+=elapsed;({auto,results}=advanceAuto(steps,results,auto,action,now));validateAutoState(auto,steps,results.length,start,now);},tick(ms){this.act({type:"tick",ms},ms);},pause(ms){now+=ms;}};
}
test("fixed intervals and explicit recovery use only foreground tick time and preserve real result order",()=>{
 const steps=[step("a",2,1),step("pause",1,0,"INTERVAL","Pauza"),step("b",2,0)];
 const s=simulator(steps,1000);assert.equal(autoRemaining(steps,0,s.auto).ms,7000);
 s.tick(1000);assert.equal(s.auto.phase,"exercise");s.tick(1000);s.pause(300000);
 assert.equal(s.auto.remainingMs,1000);assert.equal(s.results.length,0);
 s.tick(1000);assert.equal(s.auto.phase,"rest");assert.equal(s.results[0].dimensions.duration.value,2);
 s.tick(1000);assert.equal(s.results[0].rest_actual,1);s.tick(1000);s.tick(2000);
 assert.equal(s.auto.phase,"done");assert.equal(s.auto.activeMs,4000);assert.equal(s.auto.restMs,2000);assert.deepEqual(s.results.map(r=>r.key),["a","pause","b"]);
});
test("manual steps never infer repetitions, automatic recovery starts after confirmed results",()=>{
 const steps=[step("reps",undefined,1),step("timed",1,0)];
 const s=simulator(steps);assert.equal(s.auto.phase,"manual");assert.equal(autoRemaining(steps,0,s.auto).unknown,true);
 s.tick(2000);assert.equal(s.results.length,0);
 s.act({type:"manual",actuals:{reps:{value:7}}});assert.equal(s.results[0].status,"partial");assert.equal(s.auto.phase,"rest");s.tick(1000);s.tick(1000);assert.equal(s.auto.phase,"done");
});
test("skip, partial, restart and early end record no unperformed completed intervals",()=>{
 const steps=[step("a",2,1),step("b",2,0),step("c",2,0)];
 const s=simulator(steps);s.tick(1000);s.act({type:"restart"});assert.equal(s.auto.remainingMs,2000);s.tick(1000);s.act({type:"skip"});assert.equal(s.results[0].status,"partial");s.act({type:"skip"});assert.equal(s.results[0].rest_actual,0);s.act({type:"end"});
 assert.deepEqual(s.results.map(r=>r.status),["partial","skipped","skipped"]);
});
test("unsupported time modes remain manual; malformed or large elapsed gaps are rejected",()=>{
 assert.equal(autoCompatible([step("a",30,0,"AMRAP")]),false);assert.equal(autoCompatible([step("a",30,0,"EMOM")]),false);
 assert.equal(autoCompatible([step("a",undefined,0)]),false);assert.equal(autoCompatible([step("a",undefined,60)]),true);
 const steps=[step("a",5,0)],s=simulator(steps);
 assert.throws(()=>s.act({type:"tick",ms:5000},5000));
 assert.throws(()=>validateAutoState({...s.auto,remainingMs:99999},steps,0,start,start));
});
