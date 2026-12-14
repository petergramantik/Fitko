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
