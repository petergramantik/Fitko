import test from "node:test";import assert from "node:assert/strict";
import {projectStrengthDraft,projectTimedDraft,prepareActiveDraft} from "../src/domain/localDraftMigration.ts";
import {legacyStrengthBlocks,legacyTimedBlocks} from "../src/domain/fitkoLegacy.ts";
import {expandProgram} from "../src/domain/fitkoV2Program.ts";
const now=Date.parse("2026-12-15T00:00:00Z");
const archive=new Blob(["fixture"]);
const manifest=blocks=>({plan:{variants:[{id:"v",blocks}]}});
test("strength draft maps confirmed and noncontiguous series, preserves unfinished input and original private details",()=>{
 const ex={id:"e",name:"Cvik",sets:3,reps:"8–12",targetUnit:"per-hand",targetWeight:12.5};
 const draft={id:"d",date:"2026-12-14",workout:{id:"A",name:"A",exercises:[ex]},note:"poznámka",rpe:6,logs:{e:[{weight:12.5,reps:10,loadUnit:"per-hand",confirmed:true,rir:2},{weight:15,reps:4,loadUnit:"per-hand",confirmed:false,weightEntered:true},{weight:10,reps:8,loadUnit:"per-hand",confirmed:true}]},calendarOccurrence:{eventId:"c",originalDate:"2026-12-14"}};
 const m=manifest(legacyStrengthBlocks(ex,"ex"));
 const run=projectStrengthDraft(draft,m,archive,"p",now),steps=expandProgram(m.plan.variants[0].blocks);
 assert.equal(run.index,1);assert.equal(run.reps,"4");assert.equal(run.weight,"15");assert.equal(run.results[steps[0].key].loadUnit,"kg-per-hand");assert.equal(run.results[steps[2].key].reps,8);assert.deepEqual(run.migrationProgress.strength,draft);assert.equal(run.feedback.rpe,6);assert.deepEqual(run.calendarOccurrence,draft.calendarOccurrence);
});
test("manual/per-side series keep their original exercise identity",()=>{
 const ex={id:"e",name:"Cvik",sets:2,reps:"10 / 10"},draft={id:"d",date:"2026-12-14",workout:{id:"A",name:"A",exercises:[ex]},note:"",logs:{e:[{weight:10,reps:10,confirmed:true}]}};
 const m=manifest(legacyStrengthBlocks(ex,"x",undefined,undefined,true));const r=projectStrengthDraft(draft,m,archive,"p",now);
 assert.equal(r.index,1);assert.equal(Object.keys(r.results).length,1);
});
test("timed draft preserves exact position and paused remaining time without fabricated interval results",()=>{
 const steps=[{title:"Warm",seconds:20,phase:"warmup",instruction:""},{title:"Work",seconds:60,phase:"work",instruction:""}],draft={id:"t",date:"2026-12-14",kind:"mobility",steps,stepIndex:1,remainingMs:60000,activeSince:now-12500,elapsedMs:20000,completedIntervals:0};
 const m=manifest(legacyTimedBlocks({steps},[]));const r=projectTimedDraft(draft,m,archive,"p",now);
 assert.equal(r.index,1);assert.equal(r.remaining,48);assert.equal(r.deadline,undefined);assert.equal(r.migrationProgress.timed.remainingMs,47500);assert.equal(r.migrationProgress.timed.elapsedMs,32500);assert.deepEqual(r.results,{});
});
test("two simultaneous active drafts are rejected before any conversion",async()=>{
 await assert.rejects(prepareActiveDraft({draft:{},timedDraft:{}},{bindings:{}},()=>{throw Error("must not convert");}),/dva rozpracované/);
});

import {migratedStepInputs,isManualStrengthStep} from "../src/domain/localDraftInputs.ts";
test("later unfinished migrated sets recover their own inputs rather than losing them",()=>{
 const ex={id:"e",name:"Cvik",sets:3,reps:"8–12"};
 const draft={id:"d",date:"2026-12-14",workout:{id:"A",name:"A",exercises:[ex]},note:"",logs:{e:[{weight:10,reps:5,confirmed:false,weightEntered:true},{weight:12,reps:4,confirmed:false,weightEntered:true,rir:2},{weight:14,reps:8,confirmed:true}]}};
 const m=manifest(legacyStrengthBlocks(ex,"x")),steps=expandProgram(m.plan.variants[0].blocks);
 const r=projectStrengthDraft(draft,m,archive,"p",now);
 assert.deepEqual(migratedStepInputs(r,steps,1),{reps:"4",weight:"12",rir:2,techniqueStable:undefined});
 assert.equal(migratedStepInputs(r,steps,2).reps,"");
 assert.equal(isManualStrengthStep(expandProgram(legacyStrengthBlocks({...ex,reps:"10 / 10"},"x"))[0]),true);
});
