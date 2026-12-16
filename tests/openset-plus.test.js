import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {validateLibrary,validateOpenSet,resolveExerciseReferences} from "../src/domain/opensetValidation.ts";
import {validatePlus,exerciseFingerprint,plusCompatible,encodeFitPlus,decodeFitPlus,resolvePlusLocale} from "../src/domain/fitplus.ts";
const json=p=>JSON.parse(readFileSync(new URL("../public/spec/"+p,import.meta.url),"utf8"));
const lib=validateLibrary(json("catalog-base.json"));
const base=lib.exercises.find(e=>e.id==="bench_press");
const workout={openset_version:"1.2",type:"workout",id:"demo",name:"Demo",library:{id:lib.id,version:lib.version},blocks:[{series:[{execution_mode:"SEQUENTIAL",exercises:[{exercise_id:base.id,sets:[{dimensions:["reps","load"],reps:{type:"fixed",value:8},load:{type:"fixed",value:20,unit:"kg"}}]}]}]}]};
const plus=async()=>({format:"fitko-plus",version:"1.0.0",id:"example",revision:1,target:{libraryId:lib.id,exerciseId:base.id,libraryVersion:lib.version,fingerprint:await exerciseFingerprint(base)},author:"Example",license:"MIT",review:{status:"unreviewed"},sources:[],locales:{cs:{setup:"Příprava",checkpoints:["Kontrola"]}},assets:[]});
test("all pinned upstream source records survive conversion, with stable unique IDs",()=>{
 const index=json("catalog-provenance.json");
 assert.equal(lib.exercises.length,937);
 assert.equal(new Set(lib.exercises.map(e=>e.id)).size,937);
 assert.equal(Object.values(index.exercises).filter(e=>e.provider==="free-exercise-db").length,887);
 assert.equal(Object.values(index.exercises).filter(e=>e.provider==="openset-default").length,50);
 assert.ok(lib.exercises.every(e=>!e.id.startsWith("fedb_")||!e.media));
});
test("OpenSet workout validates and resolves without Plus",()=>{
 assert.equal(validateOpenSet(workout),workout);
 assert.equal(resolveExerciseReferences(workout,lib)[0].id,base.id);
 const invalid=structuredClone(workout);invalid.blocks[0].series[0].exercises[0].exercise_id="does_not_exist";
 assert.throws(()=>resolveExerciseReferences(invalid,lib),/Neznámý/);
});
test("independent Plus archive round trip and compatibility",async()=>{
 const p=await plus();validatePlus(p);
 const encoded=await encodeFitPlus(p,new Map());
 assert.deepEqual((await decodeFitPlus(encoded)).manifest,p);
 assert.equal(await plusCompatible(p,lib.id,base),true);
 assert.equal(await plusCompatible(p,lib.id,{...base,equipment:["other"]}),false);
 assert.equal(resolvePlusLocale(p,"cs-CZ").setup,"Příprava");
 const corrupted=encoded.slice();corrupted[70]^=1;await assert.rejects(()=>decodeFitPlus(corrupted));
});
test("Plus cannot add prescriptions or claim expert verification without metadata",async()=>{
 const p=await plus();
 assert.throws(()=>validatePlus({...p,sets:5}));
 assert.throws(()=>validatePlus({...p,review:{status:"expert"}}));
});

test("public AI fingerprint helper exactly matches the application for every source record",async()=>{
 const {exerciseFingerprint:publicFingerprint}=await import("../public/spec/fingerprint.mjs");
 for(const e of lib.exercises)assert.equal(await publicFingerprint(e),await exerciseFingerprint(e),e.id);
 const newExercise={id:"new_test",name:{cs:"Nový cvik"},description:{cs:"Příprava",en:"Setup"},equipment:["b","a"],common_dimensions:[["duration","load"],["reps"]]};
 assert.equal(await publicFingerprint(newExercise),await exerciseFingerprint(newExercise));
});

test("reviewed Fitko aliases reuse upstream identities and retarget all Plus content",async()=>{
 const {buildOpenSetCatalog}=await import("../build/opensetCatalog.ts");
 const result=await buildOpenSetCatalog();
 const mapping={"db-row":"fedb_one_arm_dumbbell_row","seated-leg-curl":"fedb_seated_leg_curl","band-external-rotation":"fedb_external_rotation_with_band","db-incline-press":"fedb_incline_dumbbell_press","lat":"lat_pulldown","rdl-db":"romanian_deadlift","rdl-barbell":"fedb_romanian_deadlift","trx-row":"inverted_row","floor-glute-bridge":"fedb_butt_lift_bridge","jumping-jack":"fedb_jumping_jacks","kb-snatch":"fedb_one_arm_kettlebell_snatch","half-kneeling-hip-flexor":"fedb_kneeling_hip_flexor"};
 assert.equal(result.library.exercises.length,982);
 assert.equal(result.packages.size,67);
 assert.deepEqual(new Set(result.languages),new Set(lib.exercises.map(e=>e.id)));
 const entries=Object.values(result.plusIndex);
 assert.equal(entries.filter(entry=>entry.modules.includes("technique")).length,67);
 assert.equal(entries.filter(entry=>entry.modules.includes("media")).length,59);
 for(const [id,entry] of Object.entries(result.plusIndex)){
  const {manifest}=await decodeFitPlus(result.packages.get(entry.path));
  assert.equal(manifest.target.exerciseId,id);
  assert.equal(entry.modules.includes("media"),manifest.assets.length>0,id);
 }
 for(const [old,id] of Object.entries(mapping)){
  const source=lib.exercises.find(e=>e.id===id),base=result.library.exercises.find(e=>e.id===id);
  assert.ok(source&&base,old);
  assert.equal(await exerciseFingerprint(source),await exerciseFingerprint(base),id);
  assert.ok(!result.library.exercises.some(e=>e.id==="fitko_"+old.replace(/-/g,"_")),old);
  const pkg=await decodeFitPlus(result.packages.get("spec/plus/"+id+".fitplus"));
  assert.equal(pkg.manifest.target.exerciseId,id);
  assert.equal(await plusCompatible(pkg.manifest,result.library.id,base),true);
  assert.ok(pkg.manifest.locales.cs.setup&&pkg.manifest.locales.cs.phases.length>=3,old);
  assert.equal(result.plusIndex[id].legacyId,old);
 }
});
