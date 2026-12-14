import type {Data} from "./data.ts";
import type {StoredPackage,PortableRun} from "./fitkoV2Store.ts";
import {decodeFitkoV2,sha256} from "./fitkoV2.ts";
import {expandProgram} from "./fitkoV2Program.ts";
export type PortableSnapshot={packages:StoredPackage[];runs:PortableRun[]};
export type FullSnapshot=PortableSnapshot&{data:Data;createdAt:number};
const MiB=1024**2;
export const MAX_BACKUP_FILE=150*MiB;
const MAX_ARCHIVES=100*MiB;
const obj=(x:unknown):x is Record<string,any>=>x!==null&&typeof x==="object"&&!Array.isArray(x);
const safeId=(x:unknown):x is string=>typeof x==="string"&&/^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/.test(x);
const time=(x:unknown):x is number=>typeof x==="number"&&Number.isSafeInteger(x)&&x>=0;
function fail(msg:string):never{throw Error("Záloha FITKO: "+msg);}
function toBase64(bytes:Uint8Array){let out="";for(let i=0;i<bytes.length;i+=24576)out+=btoa(String.fromCharCode(...bytes.subarray(i,i+24576)));return out;}
function fromBase64(s:string){if(s.length%4||!/^[A-Za-z0-9+/]*={0,2}$/.test(s))fail("Neplatný base64");const a=new Uint8Array(s.length/4*3-(s.endsWith("==")?2:s.endsWith("=")?1:0));let pos=0;for(let i=0;i<s.length;i+=32768){const raw=atob(s.slice(i,i+32768));for(let j=0;j<raw.length;j++)a[pos++]=raw.charCodeAt(j);}if(pos!==a.length)fail("Neplatná délka archivu");return a;}
export async function encodeFullBackup(snapshot:FullSnapshot){
 const archives:Record<string,string>={};let total=0;const byBlob=new Map<Blob,string>();
 async function archive(blob:Blob){const cached=byBlob.get(blob);if(cached)return cached;if(blob.size>50*MiB||!blob.size)fail("Neplatná velikost plánu");const bytes=new Uint8Array(await blob.arrayBuffer());const hash=await sha256(bytes);if(!Object.hasOwn(archives,hash)){total+=bytes.length;if(total>MAX_ARCHIVES)fail("Média přesahují 100 MiB");archives[hash]=toBase64(bytes);}byBlob.set(blob,hash);return hash;}
 const packages=[];for(const p of snapshot.packages)packages.push({id:p.id,importedAt:p.importedAt,...(p.archived?{archived:true}:{}),archive:await archive(p.archive)});
 const runs=[];for(const r of snapshot.runs){const {archive:blob,manifest:_,versionToken:__,...state}=r;runs.push({...state,archive:await archive(blob)});}
 const raw=JSON.stringify({format:"fitko-full-backup",version:1,createdAt:snapshot.createdAt,data:snapshot.data,archives,packages,runs});if(new Blob([raw]).size>MAX_BACKUP_FILE)fail("Soubor je příliš velký");return raw;
}
export async function decodeFullBackup(raw:string,validate:(v:unknown)=>Data):Promise<FullSnapshot>{
 if(raw.length>MAX_BACKUP_FILE)fail("Soubor je příliš velký");const root=JSON.parse(raw);
 if(!obj(root)||root.format!=="fitko-full-backup"||root.version!==1||!time(root.createdAt)||!obj(root.archives)||!Array.isArray(root.packages)||!Array.isArray(root.runs)||root.packages.length>500||root.runs.length>5000||Object.keys(root.archives).length>5500)fail("Neplatná struktura");
 const data=validate(root.data);const decoded=new Map<string,{archive:Blob;manifest:Record<string,any>}>();let total=0;
 for(const [hash,value] of Object.entries(root.archives)){if(!/^[a-f0-9]{64}$/.test(hash)||typeof value!=="string"||value.length>Math.ceil(50*MiB/3)*4)fail("Neplatný archiv");total+=Math.floor(value.length*3/4);if(total>MAX_ARCHIVES+11000)fail("Média přesahují limit");const bytes=fromBase64(value);if(!bytes.length||bytes.length>50*MiB||await sha256(bytes)!==hash)fail("Neshoda integrity archivu");const {manifest}=await decodeFitkoV2(bytes);decoded.set(hash,{archive:new Blob([Uint8Array.from(bytes)],{type:"application/zip"}),manifest});}
 const used=new Set<string>();function get(hash:unknown){if(typeof hash!=="string")fail("Neplatný odkaz");const a=decoded.get(hash);if(!a)fail("Chybí archiv");used.add(hash);return a;}
 const packages:StoredPackage[]=[],runs:PortableRun[]=[];const packageIds=new Set(),runIds=new Set();
 for(const p of root.packages){if(!obj(p)||!safeId(p.id)||packageIds.has(p.id)||!time(p.importedAt)||p.archived!==undefined&&typeof p.archived!=="boolean")fail("Neplatný záznam plánu");packageIds.add(p.id);packages.push({id:p.id,importedAt:p.importedAt,...(p.archived?{archived:true}:{}),...get(p.archive)});}
 for(const r of root.runs){if(!obj(r)||!safeId(r.id)||runIds.has(r.id)||!safeId(r.packageId)||!safeId(r.variantId)||!time(r.createdAt)||!Number.isSafeInteger(r.index)||r.index< -1||!time(r.remaining)||r.remaining>86400||r.deadline!==undefined&&!time(r.deadline)||r.finishedAt!==undefined&&(!time(r.finishedAt)||r.finishedAt<r.createdAt)||((r.id==="active")!==(r.finishedAt===undefined))||r.durationMin!==undefined&&(typeof r.durationMin!=="number"||!Number.isFinite(r.durationMin)||r.durationMin<=0||r.durationMin>10080)||r.calendarOccurrence!==undefined&&(!obj(r.calendarOccurrence)||!safeId(r.calendarOccurrence.eventId)||typeof r.calendarOccurrence.originalDate!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(r.calendarOccurrence.originalDate))||!obj(r.results)||!obj(r.feedback)||typeof r.reps!=="string"||r.reps.length>80||typeof r.weight!=="string"||r.weight.length>80)fail("Neplatný záznam tréninku");
 const a=get(r.archive),variant=a.manifest.plan.variants.find((v:Record<string,any>)=>v.id===r.variantId);if(!variant)fail("Chybí varianta");const steps=expandProgram(variant.blocks);if(r.index>steps.length||r.finishedAt!==undefined&&r.index!==steps.length)fail("Neplatná pozice tréninku");
 const keys=new Set(steps.map(s=>s.key));for(const [k,v] of Object.entries(r.results)){if(!keys.has(k)||!obj(v)||Object.keys(v).some(k=>!["skipped","reps","weight","loadUnit","elapsedSec"].includes(k)))fail("Neplatný výsledek");for(const field of ["reps","weight","elapsedSec"])if(v[field]!==undefined&&(typeof v[field]!=="number"||!Number.isFinite(v[field])||v[field]<0))fail("Neplatná hodnota výsledku");if(v.skipped!==undefined&&typeof v.skipped!=="boolean"||v.loadUnit!==undefined&&!["kg-total","kg-per-hand","kg-assistance","kg-landmine-plates","bodyweight","unmeasured"].includes(v.loadUnit))fail("Neplatný výsledek");}
 const feedback:Record<string,string|number|boolean>={};for(const [k,v] of Object.entries(r.feedback)){if(!safeId(k)||!["string","number","boolean"].includes(typeof v)||typeof v==="number"&&!Number.isFinite(v)||typeof v==="string"&&v.length>10000||Object.keys(feedback).length>=50)fail("Neplatné hodnocení");Object.defineProperty(feedback,k,{value:v,enumerable:true,writable:true,configurable:true});}
 let migrationProgress:PortableRun["migrationProgress"];if(r.migrationProgress!==undefined){const p=r.migrationProgress;if(!obj(p)||Object.keys(p).length!==1||(!p.strength&&!p.timed))fail("Neplatný původní průběh");const verified=validate({workouts:[],sessions:[],events:[],measurements:[],health:[],nutrition:[],...(p.strength?{draft:p.strength}:{timedDraft:p.timed})});if(p.strength&&verified.draft)migrationProgress={strength:verified.draft};else if(p.timed&&verified.timedDraft)migrationProgress={timed:verified.timedDraft};else fail("Neplatný původní průběh");}
 const remaining=r.deadline===undefined?r.remaining:Math.min(r.remaining,Math.max(0,Math.ceil((r.deadline-root.createdAt)/1000)));runIds.add(r.id);runs.push({id:r.id,packageId:r.packageId,variantId:r.variantId,...a,createdAt:r.createdAt,index:r.index,remaining,results:r.results,reps:r.reps,weight:r.weight,feedback,durationMin:r.durationMin,calendarOccurrence:r.calendarOccurrence,finishedAt:r.finishedAt,...(migrationProgress?{migrationProgress}:{})});
 }
 if(used.size!==decoded.size)fail("Nedeklarovaný archiv");return {data,createdAt:root.createdAt,packages,runs};
}
