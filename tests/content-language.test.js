import example from "../public/spec/examples/workout.json" with {type:"json"};
import {classifyWorkout,defaultFilters,matchesCatalog} from "../src/domain/workoutCatalog.ts";
import {workoutShareText} from "../src/domain/workoutShare.ts";
import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {buildOpenSetCatalog} from "../build/opensetCatalog.ts";
import {contentLanguage,exerciseContent,localized,preference} from "../src/domain/contentLanguage.ts";
import {decodeFitPlus,exerciseIdentity,plusCompatible,resolvePlusLocale} from "../src/domain/fitplus.ts";
import {nativeProgress} from "../src/domain/opensetProgress.ts";
import {validateLibrary} from "../src/domain/opensetValidation.ts";

const {library,legacy,legacyNames,packages}=await buildOpenSetCatalog();
const catalog={library,index:{legacyNames}};
const cs=exerciseContent("cs",catalog),en=exerciseContent("en",catalog);
const find=(lib,id)=>lib.exercises.find(ex=>ex.id===id);

test("0.3.0 preserves every previous identity, source text and alias",()=>{
 assert.equal(createHash("sha256").update(JSON.stringify(legacy)).digest("hex"),"3655fbc90dc6a17098c62a95f1776ba69c2046d5c78f65f830c5483f41070c2e");
 assert.equal(validateLibrary(library).version,"0.3.0");
 assert.equal(library.exercises.length,982);
 assert.equal(library.exercises.filter(e=>e.id.startsWith("fitko_")).length,45);
 assert.equal(library.exercises.filter(e=>e.description.cs).length,977);
 for(const ex of library.exercises){
  const old=find(legacy,ex.id);
  assert.equal(exerciseIdentity(ex),exerciseIdentity(old),ex.id);
  assert.ok(ex.name.cs.trim());
  if(ex.id.startsWith("fitko_")){assert.deepEqual(ex,old);continue;}
  assert.equal(ex.name.en,old.name.en??old.name);
  assert.equal(ex.description.en,old.description.en??old.description);
  assert.deepEqual(ex.aliases?.en,old.aliases);
  assert.equal(ex.aliases?.cs.length,old.aliases?.length);
  assert.equal(cs.name(old),cs.name(ex));
  assert.equal(cs.description(old),cs.description(ex));
  assert.equal(en.name(old),en.name(ex));
 }
});

test("language preference, regional tags and Plus use deterministic fallback",()=>{
 assert.equal(preference("invalid"),"auto");
 assert.equal(contentLanguage("auto",["de","CS-cz","en"]),"cs");
 assert.equal(contentLanguage("auto",["en-GB","cs"]),"en");
 assert.equal(contentLanguage("auto",["ja"]),"en");
 assert.equal(contentLanguage("cs",["en"]),"cs");
 assert.equal(localized({"cs-CZ":"Česky",en:"English"},"cs"),"Česky");
 assert.equal(localized({en:"",cs:"Česky"},"en"),"Česky");
 assert.equal(resolvePlusLocale({locales:{en:{setup:"English"},"cs-CZ":{setup:"Česky"}}},"cs").setup,"Česky");
 assert.equal(resolvePlusLocale({locales:{cs:{setup:"Česky"}}},"en").setup,"Česky");
});

test("both languages search names, aliases and old names regardless of case and accents",()=>{
 for(const view of [cs,en]){
  for(const query of ["zadni drep S CINKOU","Barbell Back Squat","DŘEP","back_squat"])
   assert.ok(view.matching(query)(find(legacy,"back_squat")),query);
  assert.ok(view.matching("tlaky s velkou cinkou vleze")(find(library,"bench_press")));
  const ex=library.exercises.find(e=>e.id.startsWith("fitko_"));
  assert.equal(view.name(ex),ex.name.cs);
  assert.equal(view.description(ex),ex.description.cs);
  assert.match(view.description(find(library,"fedb_iron_cross")),/není k dispozici|unavailable/);
 }
});

test("a private rename, edited instructions and different movements remain authoritative",()=>{
 const copy=structuredClone(find(legacy,"bench_press"));
 const before=JSON.stringify(copy);
 assert.equal(cs.name(copy),"Tlaky s velkou činkou na rovné lavici");
 assert.equal(JSON.stringify(copy),before);
 copy.name="Můj pohyb";
 assert.equal(en.name(copy),"Můj pohyb");
 copy.description={en:copy.description,cs:"Moje poznámka"};
 assert.equal(cs.description(copy),"Moje poznámka");
 const changed={...find(legacy,"back_squat"),equipment:["other"]};
 assert.equal(cs.name(changed),changed.name.cs);
 assert.equal(cs.description(changed),changed.description);
 assert.equal(cs.matching("zadni drep s cinkou")(changed),false);
});

test("progress across versions keeps a single series and switches only the label",()=>{
 const runs=[legacy,library].map(library=>({library,workout:{name:"Test"},document:{
  completed_at:"2026-01-02T10:00:00Z",set_executions:[{exercise_id:"bench_press",dimensions:{reps:{value:8}}}]
 }}));
 for(const view of [cs,en]){
  const groups=nativeProgress(runs,view.name);
  assert.equal(groups.size,1);
  const [g]=groups.values();
  assert.equal(g.name,view.name(find(library,"bench_press")));
  assert.equal(g.metrics[0].points.length,2);
 }
});

test("every bundled Plus guide still matches both library versions",async()=>{
 assert.equal(packages.size,67);
 for(const bytes of packages.values()){
  const {manifest}=await decodeFitPlus(bytes);
  for(const lib of [legacy,library]){
   assert.ok(await plusCompatible(manifest,lib.id,find(lib,manifest.target.exerciseId)));
  }
 }
});

test("plan search and readable sharing localize copies without changing the workout",()=>{
 const document=structuredClone(example);
 document.library.version=legacy.version;
 document.blocks[0].series[0].exercises[0].exercise_id="bench_press";
 const before=JSON.stringify(document);
 const plan={id:"example",document};
 const item=classifyWorkout(plan,legacy,[],{},[],"2026-01-01",false,en.searchText);
 for(const query of ["tlaky s velkou cinkou vleze","flat bench press"]){
  assert.ok(matchesCatalog(item,{...defaultFilters,query},new Set()));
 }
 const items=[{document,library:legacy}];
 assert.match(workoutShareText(items,cs.name),/Tlaky s velkou činkou na rovné lavici/);
 assert.match(workoutShareText(items,en.name),/Bench Press/);
 assert.equal(JSON.stringify(document),before);
});
