import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {validateLibrary} from "../src/domain/opensetValidation.ts";
import {expandOpenSet} from "../src/domain/opensetEngine.ts";
import {classifyWorkout,groupCatalog,defaultFilters,matchesCatalog,availableEquipment} from "../src/domain/workoutCatalog.ts";
import {makeWorkoutShare,readWorkoutShare,duplicateShareItems,workoutShareText} from "../src/domain/workoutShare.ts";
const lib=validateLibrary(JSON.parse(readFileSync(new URL("../public/spec/catalog-base.json",import.meta.url),"utf8")));
const date="2026-12-15";
const doc=(id,minutes,kind="table-tennis")=>({openset_version:"1.2",type:"workout",id,name:id+" "+minutes+" min",sports:[kind],library:{id:lib.id,version:lib.version},duration:{value:minutes,unit:"min"},x_extensions:["app_fitko"],app_fitko_schedule:"regular",blocks:[{series:[{execution_mode:"SEQUENTIAL",exercises:[{exercise_id:"bench_press",sets:[{dimensions:["duration"],duration:{type:"fixed",value:20,unit:"s"}}]}]}]}]});
const plan=(id,document,favorite=false)=>({id,token:id,importedAt:0,document,favorite});
test("catalog groups duration variants and combines favorite, sport, AUTO, duration and effort filters",()=>{
 const a=plan("a",doc("BH Test",5),true),b=plan("b",doc("BH Test",15)),c=plan("c",doc("Strength test",40,"strength"));
 const items=[a,b,c].map(p=>classifyWorkout(p,lib,[],{},[],date,false));
 const all=groupCatalog(items,defaultFilters,new Set(),{});assert.equal(all.length,2);
 const group=all.find(g=>g.label==="BH Test");assert.equal(group.items.length,2);assert.equal(group.selected.plan.id,"a");
 const filters={...defaultFilters,favorite:true,sport:"table-tennis",auto:true,duration:"10",effort:"Nízká"};
 assert.deepEqual(groupCatalog(items,filters,new Set(),{}).flatMap(g=>g.items.map(i=>i.plan.id)),["a"]);
 assert.equal(groupCatalog(items,{...defaultFilters,duration:"20"},new Set(),{})[0].selected.plan.id,"b");
 assert.equal(groupCatalog(items,defaultFilters,new Set(),{[group.key]:"b"}).find(g=>g.key===group.key).selected.plan.id,"b");
 assert.equal(matchesCatalog(items[0],{...defaultFilters,equipment:"own"},availableEquipment([{id:"a",name:"Osa",kind:"bar",count:1},{id:"b",name:"Lavice",count:1}])),items[0].equipment.filter(e=>!["none","bodyweight","body_weight"].includes(e)).every(e=>availableEquipment([{id:"a",name:"Osa",kind:"bar",count:1},{id:"b",name:"Lavice",count:1}]).has(e.toLowerCase().replace(/[ -]/g,"_"))));
});
test("manual metadata is separate from completed RPE and unknown length is not falsely classified",()=>{
 const p=plan("x",{...doc("Other",20,"other"),name:"Other",duration:undefined,app_fitko_catalog:{effort:"Velmi vysoká",minutes:35,focus:["Dynamika"],areas:["Dolní část těla"]}});
 const i=classifyWorkout(p,lib,[],{},[],date,false);assert.equal(i.minutes,35);assert.equal(i.effort,"Velmi vysoká");assert.deepEqual(i.focus,["Dynamika"]);assert.deepEqual(i.areas,["Dolní část těla"]);
 assert.equal(i.count,0);
});
test("shared workout is self-contained, no execution metadata, no unrelated exercises; same workout imports once",async()=>{
 const source={...doc("Portable",5),date:"2026-12-15",app_fitko_daily_recommendation:{private:"not exported"},app_fitko_session_rpe:8};
 const file=await makeWorkoutShare([{document:source,library:lib}]);assert.deepEqual(Object.keys(file),["format","version","items"]);const [item]=readWorkoutShare(JSON.parse(JSON.stringify(file)));
 assert.equal(item.document.date,undefined);assert.equal(item.document.app_fitko_daily_recommendation,undefined);assert.equal(item.document.app_fitko_session_rpe,undefined);
 assert.ok(item.library.exercises.length<lib.exercises.length);assert.equal(item.library.id,item.document.library.id);
 assert.deepEqual(expandOpenSet(item.document,item.library).map(s=>s.prescription),expandOpenSet(source,lib).map(s=>s.prescription));
 assert.deepEqual(duplicateShareItems([item,item],[]),[item]);assert.deepEqual(duplicateShareItems([item],[plan("a",source)],()=>lib),[]);
 assert.match(workoutShareText([item]),/duration: 20 s/);assert.throws(()=>readWorkoutShare({...file,version:99}),/Nepodporovaný/);
});
