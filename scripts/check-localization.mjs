// V3.4 – dependency-free translation coverage and source-integrity checks.
import {readFileSync,readdirSync} from "node:fs";
function strictJson(raw,label){
 const parsed=JSON.parse(raw);
 const tokens=raw.match(/"(?:\\[\s\S]|[^"\\])*"|[{}\[\]:,]|true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/g)||[];
 let i=0;
 function walk(){
  const t=tokens[i++];
  if(t==="{"){
   const keys=new Set();
   if(tokens[i]==="}"){i++;return;}
   while(true){const k=JSON.parse(tokens[i++]);if(keys.has(k))throw Error(`${label}: duplicate JSON key ${k}`);keys.add(k);i++;walk();if(tokens[i++]==="}")break;}
  }else if(t==="["){
   if(tokens[i]==="]"){i++;return;}
   while(true){walk();if(tokens[i++]==="]")break;}
  }
 }
 walk();return parsed;
}
function validate(sourceRaw,batchFiles,manifestRaw=null,complete=false){
 const library=strictJson(sourceRaw,"catalog-base.json");
 const errors=[],warnings=[],byId=new Map(),seen=new Map(),valid=new Set();
 const str=v=>typeof v==="string"&&v.trim().length>0;
 const en=v=>typeof v==="string"||Array.isArray(v)?v:v?.en;
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const object=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
 const noDescription=["fedb_iron_cross","fedb_one_arm_kettlebell_swings","fedb_push_press","fedb_side_bridge","fedb_side_jackknife"];
 const exceptionSet=new Set(noDescription);
 if(library.id!=="fitko-catalog"||library.version!=="0.1.0"||!Array.isArray(library.exercises)||library.exercises.length!==937)throw Error("Unexpected source library identity or count");
 for(const ex of library.exercises){
  if(!str(ex.id)||byId.has(ex.id))errors.push("Invalid/duplicate source id: "+ex.id);
  if(!str(en(ex.name)))errors.push("Missing original English name: "+ex.id);
  if(exceptionSet.has(ex.id)?en(ex.description)!=="":!str(en(ex.description)))errors.push("Unexpected original English description: "+ex.id);
  byId.set(ex.id,ex);
 }
 for(const id of noDescription)if(!byId.has(id))errors.push("Unknown source exception "+id);
 const fedb=library.exercises.filter(x=>x.id.startsWith("fedb_"));
 if(fedb.length!==887)errors.push("Expected 887 Free Exercise DB IDs");
 let manifest=null;const planned=new Map(),assignments=new Map();
 if(manifestRaw!==null){
  manifest=strictJson(manifestRaw,"work-plan.json");
  if(manifest.sourceLibrary!==library.id||manifest.sourceVersion!==library.version)errors.push("Work plan source mismatch");
  if(!same(manifest.emptySourceDescriptions,noDescription))errors.push("Source exceptions mismatch");
  if(!Array.isArray(manifest.groups)||!Array.isArray(manifest.baselineIds))throw Error("Invalid work plan");
  const baseline=new Set(manifest.baselineIds);
  if(baseline.size!==325||baseline.size!==manifest.baselineIds.length)errors.push("Invalid work plan baseline");
  for(const id of baseline){if(!byId.has(id))errors.push("Unknown baseline id "+id);assignments.set(id,null);}
  for(const group of manifest.groups){
   if(!/^fedb-\d{3}\.json$/.test(group.file)||planned.has(group.file)||!Array.isArray(group.ids))throw Error("Invalid work plan group");
   planned.set(group.file,new Set(group.ids));
   if(group.ids.length!==51||group.ids.length!==planned.get(group.file).size)errors.push("Invalid planned group size/duplicates in "+group.file);
   for(const id of group.ids){if(assignments.has(id)||!byId.has(id)||!id.startsWith("fedb_"))errors.push("Invalid/duplicate planned id "+id);assignments.set(id,group.file);}
  }
  if(manifest.groups.length!==12||assignments.size!==byId.size||manifest.groups.reduce((n,g)=>n+g.ids.length,0)!==612)errors.push("Work plan does not partition source");
 }
 for(const [file,raw] of batchFiles){
  let b;try{b=strictJson(raw,file);}catch(e){errors.push(String(e));continue;}
  if(!/^(openset|fedb-\d{3})\.json$/.test(file)){errors.push("Unexpected batch file: "+file);continue;}
  if(b.locale!=="cs"||b.sourceLibrary!==library.id||b.sourceVersion!==library.version||!object(b.entries)){errors.push("Invalid batch header: "+file);continue;}
  if(Object.keys(b.entries).length===0)errors.push("Empty batch: "+file);
  for(const [id,entry] of Object.entries(b.entries)){
   const prefix=`${file}:${id}`,start=errors.length,ex=byId.get(id);
   if(seen.has(id))errors.push(`${prefix}: duplicate also in ${seen.get(id)}`);
   seen.set(id,file);
   if(!ex){errors.push(`${prefix}: unknown ID`);continue;}
   if((file==="openset.json")===id.startsWith("fedb_"))errors.push(`${prefix}: wrong batch type`);
   if(manifest&&assignments.get(id)!==null&&assignments.get(id)!==file)errors.push(`${prefix}: not assigned to this file`);
   if(manifest&&assignments.get(id)===null&&planned.has(file))errors.push(`${prefix}: baseline record in new batch`);
   if(!object(entry)||!object(entry.source)){errors.push(`${prefix}: invalid entry`);continue;}
   for(const f of ["name","description"]){
    if(entry.source[f]!==en(ex[f]))errors.push(`${prefix}: original ${f} mismatch`);
    if(f==="description"&&exceptionSet.has(id)){
     if(entry.description!=="")errors.push(`${prefix}: empty source description must stay empty`);
    }else if(!str(entry[f]))errors.push(`${prefix}: missing Czech ${f}`);
    else if(entry[f].trim()===en(ex[f])?.trim())warnings.push(`${prefix}: identical ${f} – inspect manually`);
   }
   const aliases=en(ex.aliases);
   if(aliases!==undefined){
    if(!same(entry.source.aliases,aliases))errors.push(`${prefix}: original aliases mismatch`);
    if(!Array.isArray(entry.aliases)||entry.aliases.length!==aliases.length||entry.aliases.some(x=>!str(x)))errors.push(`${prefix}: incomplete Czech aliases`);
   }else if(Object.hasOwn(entry.source,"aliases")||Object.hasOwn(entry,"aliases"))errors.push(`${prefix}: unexpected aliases`);
   if(errors.length===start)valid.add(id);
  }
 }
 const missing=library.exercises.filter(e=>!valid.has(e.id)).map(e=>e.id);
 if(manifest)for(const id of manifest.baselineIds)if(!valid.has(id))errors.push("Missing baseline translation "+id);
 if(complete&&missing.length)errors.push(`Incomplete translation: ${missing.length} missing`);
 return {errors,warnings,missing,translated:valid.size,openSetCount:library.exercises.filter(e=>!e.id.startsWith("fedb_")&&valid.has(e.id)).length,fedbCount:fedb.filter(e=>valid.has(e.id)).length,total:byId.size,sourceWithoutDescription:noDescription,translatedDescriptions:[...valid].filter(id=>!exceptionSet.has(id)).length,groups:manifest?manifest.groups.map(g=>({file:g.file,done:g.ids.filter(id=>valid.has(id)&&seen.get(id)===g.file).length,total:g.ids.length})):[]};
}
const root=new URL("../",import.meta.url);
const read=path=>readFileSync(new URL(path,root),"utf8");
const options=process.argv.slice(2);
if(options.some(x=>!["--complete","--json"].includes(x)))throw Error("Usage: node scripts/check-localization.mjs [--complete] [--json]");
const files=readdirSync(new URL("build/localization/cs/",root)).filter(x=>x.endsWith(".json")).sort();
const report=validate(read("public/spec/catalog-base.json"),files.map(f=>[f,read("build/localization/cs/"+f)]),read("docs/localization/work-plan.json"),options.includes("--complete"));
if(options.includes("--json"))console.log(JSON.stringify(report,null,2));
else {
 console.log("OpenSet: "+report.openSetCount+"/50; Free Exercise DB: "+report.fedbCount+"/887; imported records: "+report.translated+"/"+report.total+"; missing: "+report.missing.length);
 console.log("Translated nonempty descriptions: "+report.translatedDescriptions+"/932; source without description: "+report.sourceWithoutDescription.join(", "));
 for(const g of report.groups)console.log(g.file+": "+g.done+"/"+g.total);
 for(const w of report.warnings)console.warn("REVIEW: "+w);
 for(const e of report.errors)console.error("ERROR: "+e);
 console.log(report.errors.length?"FAIL":"PASS (structural checks only)");
}
process.exitCode=report.errors.length?1:0;
