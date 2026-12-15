import test from "node:test";import assert from "node:assert/strict";
import {groupSourcePlans,bindMigratedCalendar,planSourceHash} from "../src/domain/localPlanMigration.ts";
import {legacyKind} from "../src/domain/fitkoLegacy.ts";
const foot={id:"tt-reset-foot",name:"Footwork Reset · 20 min",kind:"mobility",group:"Footwork Reset",category:"footwork",regular:true,steps:[]};
const bh={...foot,id:"tt-reset-bh",name:"BH Reset · 15 min",group:"BH Reset",category:"table-tennis"};
test("migration groups variants, not different sports, regularity or archive state",()=>{
 const plans=[foot,{...foot,id:"tt-reset-foot-light",name:"Footwork Reset · 5 min"},bh,{...foot,id:"archived",archived:true},{...foot,id:"one-off",regular:false}];
 assert.deepEqual(groupSourcePlans(plans).map(g=>g.map(p=>p.id)),[["tt-reset-foot","tt-reset-foot-light"],["tt-reset-bh"],["archived"],["one-off"]]);
 assert.equal(legacyKind(foot),"footwork");assert.equal(legacyKind(bh),"table-tennis");
 assert.throws(()=>groupSourcePlans([foot,foot]),/Duplicitní/);
});
test("migration source hash is stable and changes on edited prescriptions",async()=>{
 assert.equal(await planSourceHash([foot]),await planSourceHash([structuredClone(foot)]));
 assert.notEqual(await planSourceHash([foot]),await planSourceHash([{...foot,name:"Jiný"}]));
});
test("calendar rebinding keeps occurrence identity, overrides and unrelated events",()=>{
 const event={id:"calendar",workoutId:"A",date:"2026-12-10",overrides:{"2026-12-10":{status:"completed"}}};
 const unrelated={id:"other",workoutId:"missing"};
 const data={events:[event,unrelated],sessions:[{id:"historic"}]};
 const next=bindMigratedCalendar(data,{bindings:{A:{packageId:"new",variantId:"v"}}});
 assert.deepEqual(next.events[0],{id:"calendar",date:"2026-12-10",overrides:event.overrides,portablePlan:{packageId:"new",variantId:"v"}});
 assert.equal(next.events[1],unrelated);assert.equal(next.sessions,data.sessions);assert.equal(event.workoutId,"A");
});

import {prepareLocalPlanMigration} from "../src/domain/localPlanMigration.ts";
import {encodeFitkoV2,decodeFitkoV2,sha256} from "../src/domain/fitkoV2.ts";
test("grouped ZIP preserves each variant and its captions, reuses only identical assets, and retains separate archived plans",async()=>{
 const bytes=Uint8Array.from(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=","base64"));
 const hash=await sha256(bytes);
 const source=[foot,{...foot,id:"short",name:"Footwork Reset · 5 min"},{...foot,id:"old",name:"Footwork Reset · archiv",archived:true}];
 const convert=async p=>{
  const id=crypto.randomUUID(),icon={id:"icon-"+id,path:"assets/icon-"+id+".png",mime:"image/png",role:"icon",alt:p.name,bytes:bytes.length,sha256:hash},tech={...icon,id:"tech-"+id,path:"assets/tech-"+id+".png",role:"technique",alt:"Stejný technický snímek"};
  const m={format:"fitko-package",version:"2.0.0",packageId:id,revision:1,locale:"cs-CZ",requiredFeatures:["timed"],optionalFeatures:[],plan:{id:"plan-"+id,name:p.name,sport:"table-tennis",category:"footwork",scheduleMode:"regular",iconAssetId:icon.id,description:"",goals:[],equipment:[],safetyNotes:[],variants:[{id:"v-"+id,name:"Základ",blocks:[{id:"b-"+id,type:"timed",title:"Pohyb",phase:"work",durationSec:20,exerciseId:"e-"+id}]}]},exercises:[{id:"e-"+id,name:"Cvik",instruction:"Pohyb",equipment:[],safetyNotes:[],technique:[{assetId:tech.id,caption:p.name,alt:tech.alt}]}],assets:[icon,tech]};
  return new Blob([await encodeFitkoV2(m,new Map([[icon.path,bytes],[tech.path,bytes]]))]);
 };
 const result=await prepareLocalPlanMigration(source,convert);
 assert.equal(result.packages.length,2);
 const group=result.packages.find(p=>!p.archived),d=await decodeFitkoV2(new Uint8Array(await group.archive.arrayBuffer()));
 assert.deepEqual(d.manifest.plan.variants.map(v=>v.name),["20 min","5 min"]);
 assert.equal(d.manifest.assets.filter(a=>a.role==="technique").length,1);
 assert.equal(d.manifest.exercises[0].technique[0].assetId,d.manifest.exercises[1].technique[0].assetId);
 assert.deepEqual(d.manifest.exercises.map(e=>e.technique[0].caption),source.slice(0,2).map(p=>p.name));
 assert.equal(result.journal.bindings[foot.id].packageId,result.journal.bindings.short.packageId);
 assert.notEqual(result.journal.bindings[foot.id].variantId,result.journal.bindings.short.variantId);
 assert.notEqual(result.journal.bindings[foot.id].packageId,result.journal.bindings.old.packageId);
});
