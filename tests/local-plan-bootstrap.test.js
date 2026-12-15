import test from "node:test";import assert from "node:assert/strict";
import {finishPlanMigration,migrateInstallation} from "../src/domain/localPlanBootstrap.ts";
import {encodeFitkoV2,sha256} from "../src/domain/fitkoV2.ts";
const png=Uint8Array.from(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGNgAAAAAgABSK+kcQAAAABJRU5ErkJggg==","base64"));
const base=()=>({workouts:[],sessions:[],events:[],measurements:[],health:[],nutrition:[]});
const plan={id:"A",name:"A",exercises:[{id:"e",name:"Cvik",sets:1,reps:"10"}]};
async function convert(p){
 const id=crypto.randomUUID(),asset={id,path:"assets/"+id+".png",mime:"image/png",role:"icon",alt:"Ikona",bytes:png.length,sha256:await sha256(png)};
 const m={format:"fitko-package",version:"2.0.0",packageId:crypto.randomUUID(),revision:1,locale:"cs-CZ",requiredFeatures:["manual"],optionalFeatures:[],plan:{id:crypto.randomUUID(),name:p.name,sport:"general",category:"strength",scheduleMode:"regular",iconAssetId:id,description:"",goals:[],equipment:[],safetyNotes:[],variants:[{id:crypto.randomUUID(),name:"Základ",blocks:[{id:crypto.randomUUID(),type:"manual",title:"Cvik",phase:"work",instruction:"Cvič"}]}]},exercises:[],assets:[asset]};
 return new Blob([await encodeFitkoV2(m,new Map([[asset.path,png]]))]);
}
function fixture(){
 let source={raw:"original",draftRaw:null,data:{...base(),workouts:[plan],events:[{id:"ev",workoutId:"A",date:"2026-12-14"}]},plans:[plan]},journal,stages=0,commits=0,failCommit=false;const packages=new Map();
 const deps={read:()=>source,journal:async()=>journal,convert,stage:async(items,j)=>{stages++;for(const p of items)packages.set(p.id,p);journal=j;return j;},getPackage:async id=>packages.get(id),active:async()=>undefined,commit:(s,next)=>{commits++;if(failCommit)throw Error("storage full");source={...s,raw:"new",data:next,plans:[]};},complete:async()=>{journal=undefined;}};
 return {deps,packages,source:()=>source,counts:()=>({stages,commits}),fail:v=>{failCommit=v;},setSource:v=>{source=v;}};
}
test("fresh installation never converts or stages defaults",async()=>{const f=fixture();f.setSource(undefined);assert.equal(await migrateInstallation(f.deps),"fresh");assert.deepEqual(f.counts(),{stages:0,commits:0});});
test("interruption after durable staging retries without duplicated packages; no migration after deletion",async()=>{
 const f=fixture();f.fail(true);await assert.rejects(migrateInstallation(f.deps),/storage full/);assert.equal(f.source().data.workouts.length,1);assert.equal(f.packages.size,1);
 f.fail(false);assert.equal(await migrateInstallation(f.deps),"migrated");assert.deepEqual(f.counts(),{stages:1,commits:2});assert.equal(f.source().data.planFormat,2);assert.deepEqual(f.source().data.workouts,[]);assert.ok(f.source().data.events[0].portablePlan);assert.equal(f.source().data.events[0].workoutId,undefined);
 f.packages.clear();assert.equal(await migrateInstallation(f.deps),"already-current");assert.equal(f.packages.size,0);
});
test("missing staged package or changed source blocks destructive cleanup",async()=>{
 const f=fixture();f.fail(true);await assert.rejects(migrateInstallation(f.deps));f.fail(false);f.packages.clear();await assert.rejects(migrateInstallation(f.deps),/chybí/);assert.equal(f.source().data.workouts.length,1);
});
test("cleanup preserves historical sessions, calendar event identity and personal data",()=>{
 const data={...base(),workouts:[plan],events:[{id:"deleted",workoutId:"missing",date:"2026-12-14"}],sessions:[{id:"historic"}],equipment:[{id:"eq"}]};
 const next=finishPlanMigration(data,{bindings:{}});assert.deepEqual(next.events,[{id:"deleted",date:"2026-12-14"}]);assert.equal(next.sessions,data.sessions);assert.equal(next.equipment,data.equipment);
});
