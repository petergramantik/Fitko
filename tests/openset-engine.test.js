import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {validateLibrary} from "../src/domain/opensetValidation.ts";
import {expandOpenSet,recordOpenSet,completeOpenSet,seconds,emomWindow,seriesKey,amrapWindow} from "../src/domain/opensetEngine.ts";
const lib=validateLibrary(JSON.parse(readFileSync(new URL("../public/spec/catalog-base.json",import.meta.url),"utf8")));
const set={dimensions:["reps","load"],reps:{type:"range",min:8,max:12},load:{type:"fixed",value:20,unit:"kg"}};
const workout=(mode="SEQUENTIAL")=>({openset_version:"1.2",type:"workout",id:"demo",name:"Demo",library:{id:lib.id,version:lib.version},blocks:[{series:[{execution_mode:mode,rounds:{type:"fixed",value:2},rest_after:{type:"fixed",value:30,unit:"s"},exercises:[{exercise_id:"bench_press",sets:[set,set]},{exercise_id:"back_squat",sets:[set,set]}]}]}]});
test("native sequential and circuit order; no Plus dependency",()=>{
 const a=expandOpenSet(workout(),lib),b=expandOpenSet(workout("CIRCUIT"),lib);
 assert.equal(a.length,8);assert.equal(new Set(a.map(x=>x.key)).size,8);
 assert.deepEqual(a.slice(0,4).map(x=>x.exercise.id),["bench_press","bench_press","back_squat","back_squat"]);
 assert.deepEqual(b.slice(0,4).map(x=>x.exercise.id),["bench_press","back_squat","bench_press","back_squat"]);
 assert.equal(seconds(a[0].rest),30);
 assert.throws(()=>expandOpenSet(workout("AMRAP"),lib),/pevný počet kol/);
});
test("native execution records only actual values and preserves canonical references",()=>{
 const w=workout(),steps=expandOpenSet(w,lib),start="2026-12-15T12:00:00Z",end="2026-12-15T12:10:00Z";
 const results=steps.map((s,i)=>recordOpenSet(s,{started_at:start,completed_at:end,actuals:i===0?{}:{reps:{value:10},load:{value:20,unit:"kg"}},skip:i===0}));
 const doc=completeOpenSet(w,lib,results,{id:"run",started_at:start,completed_at:end});
 assert.equal(doc.type,"workout_execution");assert.equal(doc.summary.sets_completed,7);assert.equal(doc.summary.sets_skipped,1);
 assert.deepEqual(doc.set_executions[0].dimensions,{});
 assert.equal(doc.set_executions[1].exercise_id,"bench_press");
 assert.throws(()=>completeOpenSet(w,lib,results.slice(1),{id:"bad",started_at:start,completed_at:end}),/Neúplný/);
 assert.throws(()=>recordOpenSet(steps[0],{started_at:start,completed_at:end,actuals:{load:{value:20,unit:"lb"}}}),/jednotka/);
});

test("FOR_TIME preserves fixed round order and actual elapsed session time",()=>{
 const w=workout("FOR_TIME"),steps=expandOpenSet(w,lib),start="2026-12-15T12:00:00Z",end="2026-12-15T12:04:00Z";assert.equal(steps.length,8);assert.deepEqual(steps.slice(0,4).map(s=>s.exercise.id),["bench_press","back_squat","bench_press","back_squat"]);const result=completeOpenSet(w,lib,steps.map(s=>recordOpenSet(s,{started_at:start,completed_at:end,actuals:{reps:{value:10},load:{value:20,unit:"kg"}}})),{id:"for_time",started_at:start,completed_at:end});assert.equal(Date.parse(result.completed_at)-Date.parse(result.started_at),240000);assert.throws(()=>expandOpenSet(workout("EMOM"),lib),/další pauza/);
});

test("rounds within a set are recorded, not silently multiplied",()=>{const w=workout();const p=w.blocks[0].series[0].exercises[0].sets[0];w.blocks[0].series[0].exercises[0].sets[0]={dimensions:["rounds"],rounds:{type:"fixed",value:3}};const steps=expandOpenSet(w,lib);assert.equal(steps.length,8);const t="2026-12-15T12:00:00Z";const result=recordOpenSet(steps[0],{started_at:t,completed_at:t,actuals:{rounds:{value:3}}});assert.equal(result.dimensions.rounds.value,3);assert.equal(result.status,"completed");assert.throws(()=>recordOpenSet(steps[0],{started_at:t,completed_at:t,actuals:{rounds:{value:2.5}}}));});

test("EMOM requires finite rounds and preserves continuous minute boundaries",()=>{
 const w=workout("EMOM");delete w.blocks[0].series[0].rest_after;const steps=expandOpenSet(w,lib);
 assert.equal(steps.length,8);const clock={seriesKey:seriesKey(steps[0]),startedAt:100000};
 assert.equal(emomWindow(steps[0],clock,120000).remainingMs,40000);
 assert.equal(emomWindow(steps[4],clock,120000).waitMs,40000);
 assert.equal(emomWindow(steps[4],clock,170000).remainingMs,50000);
 assert.equal(emomWindow(steps[0],clock,170000).overrunMs,10000);
 delete w.blocks[0].series[0].rounds;assert.throws(()=>expandOpenSet(w,lib),/pevný počet minut/);
});

test("AMRAP closes with only actual recorded sets and preserves time budget",()=>{
 const w=workout("AMRAP");w.blocks[0].series[0].rounds={type:"amrap"};w.app_fitko_amrap_seconds=60;w.x_extensions=["app_fitko"];
 const steps=expandOpenSet(w,lib),t=Date.parse("2026-12-15T12:00:00Z"),clock={seriesKey:seriesKey(steps[0]),startedAt:t,endedAt:t+60000};
 assert.equal(amrapWindow(steps[0],clock,t+10000).remainingMs,50000);
 const results=steps.slice(0,3).map(s=>recordOpenSet(s,{started_at:new Date(t).toISOString(),completed_at:new Date(t+20000).toISOString(),actuals:{reps:{value:10},load:{value:20,unit:"kg"}}}));
 const meta={id:"amrap",started_at:new Date(t).toISOString(),completed_at:new Date(t+61000).toISOString()};
 assert.throws(()=>completeOpenSet(w,lib,results,meta),/AMRAP/);
 const doc=completeOpenSet(w,lib,results,{...meta,amrap:clock});
 assert.equal(doc.set_executions.length,3);assert.equal(doc.summary.sets_skipped,0);assert.deepEqual(doc.app_fitko_amrap,clock);
 delete w.app_fitko_amrap_seconds;assert.throws(()=>expandOpenSet(w,lib),/časový limit/);
});

test("actual-only load is optional, respects units, and preserves prescribed completion",()=>{const w=workout();const e=w.blocks[0].series[0].exercises[0];e.note="Instruction";e.sets=[{dimensions:["reps"],reps:{type:"fixed",value:8},app_fitko_record_load:"per_hand",note:"Instruction"}];const s=expandOpenSet(w,lib)[0];assert.equal(s.instruction,"Instruction");const t="2026-12-15T12:00:00Z";const r=recordOpenSet(s,{started_at:t,completed_at:t,actuals:{reps:{value:8},load:{value:15,unit:"kg"}}});assert.equal(r.status,"completed");assert.deepEqual(r.dimensions.load,{value:15,unit:"kg",completion:"not_logged"});assert.throws(()=>recordOpenSet(s,{started_at:t,completed_at:t,actuals:{load:{value:15,unit:"lb"}}}));assert.equal(recordOpenSet(s,{started_at:t,completed_at:t,actuals:{reps:{value:8}}}).status,"completed");});
