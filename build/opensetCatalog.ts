import {packageModules} from "../src/domain/plusModules.ts";
import {readLocalization} from "../scripts/localization.mjs";
import {readFileSync} from "node:fs";
import type {Plugin} from "vite";
import {exerciseDatabase} from "../src/data/exercises.ts";
import {pendingGraphicReason,expertConsultationRecommended,expertConsultationNote} from "../src/domain/fitkoImagePolicy.ts";
import {encodeFitPlus,exerciseFingerprint,type BaseExercise,type FitPlus,type PlusAsset,type PlusLocale} from "../src/domain/fitplus.ts";
import {sha256} from "../src/domain/mediaArchive.ts";
import {validateLibrary,validateOpenSet,compatiblePrescriptionSchema,type ExerciseLibrary} from "../src/domain/opensetValidation.ts";
const baseFile=new URL("../public/spec/catalog-base.json",import.meta.url);
const provenanceFile=new URL("../public/spec/catalog-provenance.json",import.meta.url);
const explicitNative:Record<string,string>={"bench":"bench_press","squat":"back_squat","deadlift":"deadlift","pull-up":"pull_up","row":"barbell_row","db-flat-press":"dumbbell_bench_press","bench-hip-thrust":"hip_thrust","leg-extension":"leg_extension","kb-swing":"kettlebell_swing","floor-push-up":"push_up","db-row":"fedb_one_arm_dumbbell_row","seated-leg-curl":"fedb_seated_leg_curl","band-external-rotation":"fedb_external_rotation_with_band","db-incline-press":"fedb_incline_dumbbell_press","lat":"lat_pulldown","rdl-db":"romanian_deadlift","rdl-barbell":"fedb_romanian_deadlift","trx-row":"inverted_row","floor-glute-bridge":"fedb_butt_lift_bridge","jumping-jack":"fedb_jumping_jacks","kb-snatch":"fedb_one_arm_kettlebell_snatch","half-kneeling-hip-flexor":"fedb_kneeling_hip_flexor"};
const license="LicenseRef-Fitko-Unspecified";
export async function buildOpenSetCatalog(){
 const library=JSON.parse(readFileSync(baseFile,"utf8")) as ExerciseLibrary;
 const provenance=JSON.parse(readFileSync(provenanceFile,"utf8"));library.version="0.2.0";library.license="MIT AND Unlicense AND "+license;
 const byId=new Map(library.exercises.map(e=>[e.id,e]));
 const canonical=new Map<string,string>(),packages=new Map<string,Uint8Array>(),plusIndex:Record<string,unknown>={};
 // Generic cards that only ask the user to select a concrete movement are
 // intentionally not promoted to real exercise definitions.
 for(const [oldId,e] of Object.entries(exerciseDatabase)){
  const t=e.technique;if(!t)continue;
  const id=Object.hasOwn(explicitNative,oldId)?explicitNative[oldId]:"fitko_"+oldId.replace(/-/g,"_");
  if([...canonical.values()].includes(id))throw Error("Duplicate Fitko mapping "+id);
  canonical.set(oldId,id);
  const native=byId.get(id);
  if(native){
   native.name={en:typeof native.name==="string"?native.name:native.name.en??e.name,cs:e.name};
   provenance.exercises[id].fitkoCardId=oldId;
  }else{
   if(Object.hasOwn(explicitNative,oldId))throw Error("Missing mapped native exercise "+id);
   const ex:BaseExercise={id,name:{cs:e.name},description:{cs:[t.setup,t.phases[1][1]].join("\n")},equipment:[e.equipment],...(e.perSide?{laterality:"unilateral"}:{}),common_dimensions:e.repetitionUnit==="seconds"?[["duration"]]:e.repetitionUnit==="steps"?[["reps"]]:e.defaultLoad&&e.defaultLoad!=="bodyweight"&&e.defaultLoad!=="unmeasured"?[["reps","load"],["reps"]]:[["reps"],["duration"]]};
   library.exercises.push(ex);byId.set(id,ex);provenance.exercises[id]={provider:"fitko",sourceId:oldId,license};
  }
 }
 // Freeze the previous public document for standalone imports pinned to 0.2.0.
 const legacy=structuredClone(library);
 const {report,batches}=readLocalization(true);
 if(report.errors.length)throw Error(report.errors.join("\n"));
 library.version="0.3.0";
 const legacyNames:Record<string,string>={},languages:string[]=[];
 for(const [,raw] of batches){
  const entries:Record<string,{name:string;description:string;aliases?:string[];source:{name:string;description:string;aliases?:string[]}}>=JSON.parse(raw).entries;
  for(const [id,t] of Object.entries(entries)){
   languages.push(id);
   const ex=byId.get(id)!;
   if(typeof ex.name!=="string"&&ex.name.cs)legacyNames[id]=ex.name.cs;
   ex.name={en:t.source.name,cs:t.name};
   ex.description={en:t.source.description,cs:t.description};
   if(t.aliases)ex.aliases={en:t.source.aliases!,cs:t.aliases};
  }
 }
 if(library.exercises.length!==982||library.exercises.some(e=>typeof e.name==="string"||!e.name.cs?.trim()))
  throw Error("Expected 982 Czech exercise names");
 for(const [oldId,id] of canonical){
  const e=exerciseDatabase[oldId],t=e.technique!,base=byId.get(id)!;
  // Preserve the detailed technique separately. The source does not establish
  // credentialed expert review or a new redistribution license.
  const content:PlusLocale={setup:t.setup,phases:t.phases.map(([title,instruction])=>({title,instruction})),breathing:t.breathing,checkpoints:[t.check],mistakes:t.errors.map(([mistake,correction])=>({mistake,correction})),safety:[t.safety,...(expertConsultationRecommended(oldId)?[expertConsultationNote]:[])],details:[{title:"Varianta v návodu",instruction:e.name},{title:"Zapojené svaly",instruction:e.muscles},{title:"Vybavení",instruction:e.equipment}]};
  const media=new Map<string,Uint8Array>(),assets:PlusAsset[]=[];
  async function add(name:string,alt:string,dimensions?:{width:number;height:number}){
   if(!/^[a-z0-9-]+$/.test(name))throw Error("Invalid source asset "+name);
   const bytes=new Uint8Array(readFileSync(new URL("../src/assets/exercises/"+name+".webp",import.meta.url))),path="assets/"+name+".webp";
   assets.push({id:name,path,mime:"image/webp",bytes:bytes.length,sha256:await sha256(bytes),alt,license,credit:"Fitko – stávající ilustrace",...dimensions});
   media.set(path,bytes);return name;
  }
  const diagram=e.phaseIllustrations,pending=diagram&&pendingGraphicReason(diagram.asset);
  if(diagram&&!pending){
   const aid=await add(diagram.asset,diagram.note,{width:diagram.width,height:diagram.height});
   content.mediaNote=diagram.note;
   for(const [i,p] of content.phases!.entries()){const f=diagram.frames[i];if(f)p.media={assetId:aid,alt:f.alt,crop:f.crop};}
  }else if(pending)content.mediaNote="Ilustrace se dočasně nezobrazuje: "+pending+" Textový návod je zachován.";
  for(const illustration of e.illustrations??[]){
   const aid=await add(illustration.asset,illustration.alt);
   (content.illustrations??=[]).push({kind:"incorrect",caption:illustration.label,media:{assetId:aid,alt:illustration.alt}});
  }
  const manifest:FitPlus={format:"fitko-plus",version:"1.0.0",id:"plus_"+id,revision:1,target:{libraryId:library.id,exerciseId:id,libraryVersion:library.version,fingerprint:await exerciseFingerprint(base)},author:"Fitko",license,review:{status:"unreviewed"},sources:t.sources.map(s=>({...s})),locales:{cs:content},assets};
  const path="spec/plus/"+id+".fitplus";
  packages.set(path,await encodeFitPlus(manifest,media));
  plusIndex[id]={path,modules:packageModules(manifest),revision:1,review:manifest.review.status,locale:"cs",legacyId:oldId,fingerprint:manifest.target.fingerprint};
 }
 provenance.sources.fitko={license,description:"Existing Fitko technical cards; no new license granted"};
 validateLibrary(library);
 const fingerprints=Object.fromEntries(await Promise.all(library.exercises.map(async e=>[e.id,await exerciseFingerprint(e)])));
 return {library,legacy,legacyNames,languages,provenance,packages,plusIndex,fingerprints};
}
export function opensetCatalog():Plugin{return {name:"fitko-openset-catalog",apply:"build",async generateBundle(){
 const result=await buildOpenSetCatalog();
 this.emitFile({type:"asset",fileName:"spec/catalog-0.2.0.json",source:JSON.stringify(result.legacy)});
 this.emitFile({type:"asset",fileName:"spec/catalog.json",source:JSON.stringify(result.library)});
 this.emitFile({type:"asset",fileName:"spec/openset/1.2/fitko-compatible-workout.schema.json",source:JSON.stringify(compatiblePrescriptionSchema(),null,2)});
 const example=JSON.parse(readFileSync(new URL("../public/spec/examples/workout.json",import.meta.url),"utf8"));
 validateOpenSet(example);
 if(example.library.id!==result.library.id||example.library.version!==result.library.version||!result.library.exercises.some(e=>e.id===example.blocks[0].series[0].exercises[0].exercise_id))throw Error("Invalid public workout example");
 const exercise={id:"example_standing_balance",name:{en:"Standing balance example"},description:{en:"Stand upright near a stable support."},common_dimensions:[["duration"]]};
 const lib={openset_version:"1.2",type:"exercise_library",id:"example-library",name:"Example only",version:"1.0.0",provider:"Example",license:"MIT",exercises:[exercise]};
 validateLibrary(lib);
 const manifest:FitPlus={format:"fitko-plus",version:"1.0.0",id:"example_plus",revision:1,target:{libraryId:lib.id,exerciseId:exercise.id,libraryVersion:lib.version,fingerprint:await exerciseFingerprint(exercise)},author:"Example",license:"MIT",review:{status:"unreviewed"},sources:[],locales:{en:{setup:"Stand near stable support.",safety:["Stop if dizzy or unsteady."]}},assets:[]};
 await encodeFitPlus(manifest,new Map());
 this.emitFile({type:"asset",fileName:"spec/examples/new-library.json",source:JSON.stringify(lib,null,2)});
 this.emitFile({type:"asset",fileName:"spec/examples/new-exercise-plus.json",source:JSON.stringify(manifest,null,2)});
 this.emitFile({type:"asset",fileName:"spec/catalog-index.json",source:JSON.stringify({provenance:result.provenance,legacyNames:result.legacyNames,languages:result.languages,plus:result.plusIndex,fingerprints:result.fingerprints},null,2)});
 for(const [fileName,source] of result.packages)this.emitFile({type:"asset",fileName,source});
 console.log("Fitko OpenSet catalog: "+result.library.exercises.length+" records; "+result.packages.size+" Plus packages");
}};}
