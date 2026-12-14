import test from "node:test";import assert from "node:assert/strict";
import {localProgression,applyLocalProgression} from "../src/domain/localPlanProgression.ts";
const date="2026-12-15";
function fixture(){
 const block={id:"b",type:"sets",exerciseId:"e",sets:2,repsMin:8,repsMax:12,load:{unit:"kg-per-hand",value:20},extensions:{"cz.fitko.legacy":{availableLoads:[20,21,22.5],availableLoadUnit:"per-hand"}}};
 const manifest={packageId:"source",revision:1,plan:{name:"A",category:"strength",sport:"general",variants:[{id:"v",blocks:[block]}]},exercises:[{id:"e",name:"Cvik",libraryId:"db-flat-press"}]};
 const plan={id:"p",manifest};
 const result={reps:12,weight:20,rir:2,techniqueStable:true,loadUnit:"kg-per-hand"};
 const run={id:"r",packageId:"p",variantId:"v",manifest:structuredClone(manifest),finishedAt:new Date(date+"T10:00:00").getTime(),feedback:{},results:{"b/1":{...result},"b/2":{...result}}};
 const data={events:[],sessions:[],health:[],equipment:[]};
 return {plan,run,data};
}
test("verified sets, units and available equipment permit conservative revision",()=>{const {plan,run,data}=fixture();const s=localProgression(data,[plan],[run],date);assert.equal(s.length,1);assert.equal(s[0].weight,21);assert.equal(applyLocalProgression(plan,s[0]).plan.variants[0].blocks[0].load.value,21);assert.equal(plan.manifest.plan.variants[0].blocks[0].load.value,20);});
test("no progression without explicit RIR, technique, all sets, matching revision or when active",()=>{for(const modify of [r=>delete r.results["b/2"],r=>delete r.results["b/1"].rir,r=>r.results["b/1"].techniqueStable=false,r=>r.results["b/1"].loadUnit="kg-total",r=>r.manifest.revision=0,r=>r.id="active"]){const {plan,run,data}=fixture();modify(run);assert.deepEqual(localProgression(data,[plan],[run],date),[]);}});
test("no progression for unavailable increment within ten percent or archived plan",()=>{const {plan,run,data}=fixture();plan.manifest.plan.variants[0].blocks[0].extensions["cz.fitko.legacy"].availableLoads=[20,22.5];assert.deepEqual(localProgression(data,[plan],[run],date),[]);plan.archived=true;assert.deepEqual(localProgression(data,[plan],[run],date),[]);});
