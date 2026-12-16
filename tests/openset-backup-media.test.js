import {activeModules,moduleKeys,moduleLocale,packageModules,selectionId} from "../src/domain/plusModules.ts";
import {exercisePlus} from "../src/domain/opensetCatalog.ts";
import {exerciseContent} from "../src/domain/contentLanguage.ts";
import test from "node:test";import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import {encodeOpenSetBackup,decodeOpenSetBackup} from "../src/domain/opensetBackup.ts";
import {encodeFitPlus,decodeFitPlus,exerciseFingerprint,validatePlus} from "../src/domain/fitplus.ts";
import {readZip,sha256} from "../src/domain/mediaArchive.ts";
import {expandOpenSet} from "../src/domain/opensetEngine.ts";
const lib=JSON.parse(readFileSync(new URL("../public/spec/catalog-base.json",import.meta.url),"utf8"));
const exercise=lib.exercises.find(e=>e.id==="bench_press");
const workout={openset_version:"1.2",type:"workout",id:"demo",name:"Example only",library:{id:lib.id,version:lib.version},blocks:[{series:[{execution_mode:"SEQUENTIAL",exercises:[{exercise_id:exercise.id,sets:[{dimensions:["duration"],duration:{type:"fixed",value:10,unit:"s"}}]}]}]}]};
const png=Uint8Array.from(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=","base64"));
async function fixture(){const asset={id:"picture",path:"assets/picture.png",mime:"image/png",bytes:png.length,sha256:await sha256(png),alt:"Example",license:"MIT",credit:"Example",width:1,height:1};const manifest={format:"fitko-plus",version:"1.0.0",id:"example",revision:1,target:{libraryId:lib.id,exerciseId:exercise.id,libraryVersion:lib.version,fingerprint:await exerciseFingerprint(exercise)},author:"Example",license:"MIT",review:{status:"unreviewed"},sources:[],locales:{en:{phases:[{title:"Setup",instruction:"Example",media:{assetId:asset.id,alt:asset.alt}}]}},assets:[asset]};const bytes=await encodeFitPlus(manifest,new Map([[asset.path,png]]));const plus={id:"plus",importedAt:100,manifest,bytes};const startedAt="2026-12-15T12:00:00Z";return {data:{test:"original"},createdAt:Date.parse(startedAt)+5000,snapshot:{workouts:[{id:"p",document:workout,token:"old",importedAt:1}],executions:[],libraries:[{id:JSON.stringify([lib.id,lib.version]),library:lib}],plus:[plus,{...plus,id:"second"}],plusSelection:[{id:JSON.stringify([lib.id,exercise.id]),packageId:"plus"}],active:[{id:"active",token:"old",planId:"p",workout,library:lib,startedAt,results:[],timer:{key:expandOpenSet(workout,lib)[0].key,remainingMs:10000,deadline:Date.parse(startedAt)+10000}}]}};}
test("native backup deduplicates archives and restores interrupted timer paused",async()=>{const b=await fixture(),raw=await encodeOpenSetBackup(b);assert.equal(Object.keys(JSON.parse(raw).archives).length,1);const restored=await decodeOpenSetBackup(raw,v=>v);assert.deepEqual(restored.data,b.data);assert.equal(restored.snapshot.active[0].timer.remainingMs,5000);assert.equal(restored.snapshot.active[0].timer.deadline,undefined);assert.notEqual(restored.snapshot.workouts[0].token,"old");assert.deepEqual(restored.snapshot.plus[0].bytes,b.snapshot.plus[0].bytes);});
test("native backup rejects malformed references, duplicate identities and corrupted archive",async()=>{const raw=await encodeOpenSetBackup(await fixture());for(const corrupt of [b=>b.snapshot.workouts.push(b.snapshot.workouts[0]),b=>b.snapshot.libraries=[],b=>b.snapshot.plusSelection[0].packageId="missing",b=>b.archives[Object.keys(b.archives)[0]]="AAAA"]){const b=JSON.parse(raw);corrupt(b);await assert.rejects(decodeOpenSetBackup(JSON.stringify(b),v=>v));}});
test("Plus archive protects media, malformed ZIP flags and correct/error separation",async()=>{const b=await fixture(),p=b.snapshot.plus[0];assert.deepEqual((await decodeFitPlus(p.bytes)).entries.get("assets/picture.png"),png);const encrypted=p.bytes.slice();encrypted[6]|=1;await assert.rejects(readZip(encrypted));const broken=png.slice();broken[4]^=1;await assert.rejects(encodeFitPlus(p.manifest,new Map([["assets/picture.png",broken]])));const m=structuredClone(p.manifest);m.locales.en.mistakes=[{mistake:"Error",correction:"Correct",illustration:{assetId:"picture",alt:"Incorrect"}}];assert.throws(()=>validatePlus(m));});

test("expired rest from an older active snapshot does not conflict with paused work timer",async()=>{
 const b=await fixture();b.snapshot.active[0].restUntil=b.createdAt-1000;
 const restored=await decodeOpenSetBackup(await encodeOpenSetBackup(b),v=>v);
 assert.equal(restored.snapshot.active[0].restUntil,undefined);
 assert.equal(restored.snapshot.active[0].timer.remainingMs,5000);
});

test("Plus 1.1 archives represent all eight module combinations with independent locale fallback",async()=>{
 const schema=JSON.parse(readFileSync(new URL("../public/spec/fitplus.schema.json",import.meta.url),"utf8"));
 const validate=addFormats(new Ajv2020({strict:false})).compile(schema);
 const {manifest}=((await fixture()).snapshot.plus)[0];
 assert.ok(validate(manifest),JSON.stringify(validate.errors));
 const [asset]=manifest.assets;
 const phase={title:"Photo",media:{assetId:asset.id,alt:asset.alt}};
 for(let mask=0;mask<8;mask++){
  const p={...manifest,version:"1.1.0",locales:{fr:{mediaNote:"Notice seule"}},assets:[]};
  if(mask&1)p.locales.cs={translation:{name:"Nový název"}};
  if(mask&2)p.locales.en={setup:"Setup"};
  if(mask&4){p.locales.fr.phases=[phase];p.assets=[asset];}
  const files=new Map(p.assets.map(a=>[a.path,png]));
  const archive=await decodeFitPlus(await encodeFitPlus(p,files));
  assert.ok(validate(archive.manifest),JSON.stringify(validate.errors));
  assert.deepEqual(packageModules(archive.manifest),moduleKeys.filter((_,i)=>mask&(1<<i)));
  assert.equal(moduleLocale(p,"language","en")?.translation?.name,mask&1?"Nový název":undefined);
  assert.equal(moduleLocale(p,"technique","cs")?.setup,mask&2?"Setup":undefined);
  assert.equal(moduleLocale(p,"media","cs")?.phases[0].title,mask&4?"Photo":undefined);
 }
 const standalone={...manifest,version:"1.1.0",locales:{en:{phases:[phase]}}};
 assert.equal(validate({...standalone,version:"1.0.0"}),false);
 assert.equal(validate({...standalone,locales:{cs:{phases:[{title:"Empty"}]}}}),false);
 assert.throws(()=>validatePlus({...standalone,version:"1.0.0"}));
 assert.throws(()=>validatePlus({...standalone,assets:[]}));
});

test("backups restore independent selections beside the legacy default and reject mismatched modules",async()=>{
 const b=await fixture(),legacy=b.snapshot.plus[0];
 const extension=async(id,locales)=>{
  const manifest={...legacy.manifest,id,version:"1.1.0",locales,assets:[]};
  return {id,manifest,bytes:await encodeFitPlus(manifest,new Map()),importedAt:100};
 };
 const language=await extension("language",{cs:{translation:{name:"Český název",aliases:["Zkušební název"]}}});
 const technique=await extension("technique",{en:{setup:"New instructions"}});
 b.snapshot.plus.push(language,technique);
 const target=key=>selectionId(lib.id,exercise.id,key);
 b.snapshot.plusSelection.push({id:target("language"),packageId:language.id},{id:target("technique"),packageId:technique.id});
 const raw=await encodeOpenSetBackup(b);
 const {snapshot}=await decodeOpenSetBackup(raw,v=>v);
 const active=await activeModules(snapshot.plusSelection,snapshot.plus,[lib]);
 const base={library:lib,index:{plus:{},provenance:{exercises:{}}}};
 const resolve=exercisePlus(active,base);
 const copy=structuredClone(exercise);
 const inherited=resolve("copied",copy);
 assert.deepEqual(inherited.modules,moduleKeys);
 assert.equal(inherited.sources.media.id,legacy.id);
 assert.equal(inherited.sources.technique.id,technique.id);
 assert.equal(inherited.sources.language.id,language.id);
 const cs=exerciseContent("cs",base,resolve);
 assert.equal(cs.name(copy,"copied"),"Český název");
 assert.equal(cs.matching("zkusebni nazev","copied")(copy),true);
 assert.deepEqual(exercise,copy);
 assert.deepEqual(resolve(lib.id,{...copy,equipment:["other"]}).modules,[]);
 assert.deepEqual(resolve(lib.id,{...copy,id:"different"}).modules,[]);
 const faulty=JSON.parse(raw);
 faulty.snapshot.plusSelection[1].id=target("media");
 await assert.rejects(decodeOpenSetBackup(JSON.stringify(faulty),v=>v),/Chybí zvolené rozšíření/);
});
