import test from "node:test";import assert from "node:assert/strict";
import {automaticProgressionWeek,reverseLocalProgression} from "../src/domain/localPlanProgression.ts";
const date="2026-12-15",data={coachAuto:true,health:[],checkins:[{date,pain:"none",illness:false,fatigue:2,sleepHours:7}]};
test("automatic progression requires explicit opt-in and favorable recorded recovery",()=>{
 assert.equal(automaticProgressionWeek(data,date),"2026-12-14");
 assert.equal(automaticProgressionWeek({...data,coachAuto:false},date),undefined);
 for(const patch of [{sleepHours:5},{fatigue:4},{pain:"stable"},{illness:true},{sleepHours:undefined}])assert.equal(automaticProgressionWeek({...data,checkins:[{...data.checkins[0],...patch}]},date),undefined);
});
test("undo only reverses the exact immediately preceding revision and weight",()=>{
 const p={id:"p",manifest:{revision:2,plan:{variants:[{id:"v",blocks:[{id:"b",type:"sets",load:{unit:"kg-total",value:21}}]}]}}};
 const s={packageId:"p",variantId:"v",blockId:"b",revision:1,unit:"total",weight:21,previousWeight:20};
 assert.equal(reverseLocalProgression(p,s).plan.variants[0].blocks[0].load.value,20);
 assert.equal(p.manifest.plan.variants[0].blocks[0].load.value,21);
 assert.throws(()=>reverseLocalProgression({...p,manifest:{...p.manifest,revision:3}},s),/upraven/);
});
