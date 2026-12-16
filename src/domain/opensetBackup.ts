import {selectedModules,selectionId} from "./plusModules.ts";
import {validateAutoState} from "./autoEngine.ts";
import type {Data} from "./data.ts";
import {validateOpenSet,validateLibrary,type ExerciseLibrary} from "./opensetValidation.ts";
import {decodeFitPlus} from "./fitplus.ts";
import {expandOpenSet,recordOpenSet,completeOpenSet,seconds,seriesKey,executionSteps,type SetResult} from "./opensetEngine.ts";
import type {OpenSetSnapshot,StoredWorkout,StoredExecution,ActiveOpenSet,StoredPlus,PlusSelection} from "./opensetStore.ts";
import {sha256} from "./mediaArchive.ts";
const MiB=1024**2;
export const MAX_OPENSET_BACKUP=150*MiB;
const fail=(s:string):never=>{throw Error("Záloha OpenSet: "+s);};
const obj=(x:unknown):x is Record<string,any>=>!!x&&typeof x==="object"&&!Array.isArray(x);
const id=(x:unknown):x is string=>typeof x==="string"&&x.length>0&&x.length<=200;
const time=(x:unknown):x is number=>typeof x==="number"&&Number.isSafeInteger(x)&&x>=0;
const date=(x:unknown):x is string=>typeof x==="string"&&Number.isFinite(Date.parse(x));
const rows=(x:unknown,max:number):Record<string,any>[]=>{if(!Array.isArray(x)||x.length>max||!x.every(obj))return fail("Neplatný seznam");return x;};
const keys=(xs:{id:string}[],valid=(key:string)=>id(key))=>{const s=new Set<string>();for(const x of xs){if(!valid(x.id)||s.has(x.id))fail("Neplatná nebo duplicitní identita");s.add(x.id);}};
function base64(b:Uint8Array){let out="";for(let i=0;i<b.length;i+=24576)out+=btoa(String.fromCharCode(...b.subarray(i,i+24576)));return out;}
function unbase64(s:unknown){if(typeof s!=="string"||!s.length||s.length%4||s.length>Math.ceil(50*MiB/3)*4||!/^[A-Za-z0-9+/]*={0,2}$/.test(s))return fail("Neplatný archiv Plus");const a=new Uint8Array(s.length/4*3-(s.endsWith("==")?2:s.endsWith("=")?1:0));let pos=0;for(let i=0;i<s.length;i+=32768){const raw=atob(s.slice(i,i+32768));for(let j=0;j<raw.length;j++)a[pos++]=raw.charCodeAt(j);}if(pos!==a.length||base64(a)!==s)return fail("Neplatná délka archivu");return a;}
function calendar(v:unknown){if(v===undefined)return undefined;if(!obj(v)||!id(v.eventId)||typeof v.originalDate!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(v.originalDate))return fail("Neplatná vazba na kalendář");return {eventId:v.eventId,originalDate:v.originalDate};}
export type NativeBackup={data:Data;snapshot:OpenSetSnapshot;createdAt:number};
export async function encodeOpenSetBackup(b:NativeBackup){
 const archives:Record<string,string>={},plus=[];let total=0;
 for(const p of b.snapshot.plus){const hash=await sha256(p.bytes);if(!Object.hasOwn(archives,hash)){total+=p.bytes.length;if(total>100*MiB)fail("Média přesahují 100 MiB");archives[hash]=base64(p.bytes);}plus.push({id:p.id,importedAt:p.importedAt,archive:hash});}
 const raw=JSON.stringify({format:"fitko-openset-backup",version:1,data:b.data,createdAt:b.createdAt,snapshot:{...b.snapshot,plus},archives});
 if(new Blob([raw]).size>MAX_OPENSET_BACKUP)fail("Příliš velká záloha");return raw;
}
export async function decodeOpenSetBackup(raw:string,validateData:(v:unknown)=>Data):Promise<NativeBackup>{
 if(raw.length>MAX_OPENSET_BACKUP)return fail("Příliš velká záloha");const b=JSON.parse(raw);
 if(!obj(b)||b.format!=="fitko-openset-backup"||b.version!==1||!time(b.createdAt)||!obj(b.snapshot)||!obj(b.archives))return fail("Neplatný formát");
 const data=validateData(b.data),s=b.snapshot;
 const libraries=rows(s.libraries,1000).map(x=>{const library=validateLibrary(x.library);return {id:JSON.stringify([library.id,library.version]),library};});
 if(new Set(libraries.map(x=>x.id)).size!==libraries.length)fail("Duplicitní knihovna");
 const find=(w:Record<string,any>)=>{const l=libraries.find(x=>x.library.id===w.library?.id&&x.library.version===w.library?.version)?.library;if(!l)return fail("Chybí knihovna tréninku");return l;};
 const workouts:StoredWorkout[]=rows(s.workouts,1000).map(x=>{const document=validateOpenSet(x.document);if(document.type!=="workout"||!id(document.id)||!id(x.id)||!time(x.importedAt))return fail("Neplatný trénink");expandOpenSet(document,find(document));if(x.favorite!==undefined&&typeof x.favorite!=="boolean")return fail("Neplatná oblíbenost");return {id:x.id,document,importedAt:x.importedAt,token:crypto.randomUUID(),...(x.favorite!==undefined?{favorite:x.favorite}:{})};});keys(workouts);
 function checkedResult(step:ReturnType<typeof expandOpenSet>[number],r:Record<string,any>){
  if(!obj(r.dimensions)||r.key!==step.key||!["skipped","partial","completed"].includes(r.status)||!date(r.started_at)||!date(r.completed_at))return fail("Neplatná série");
  const actuals=Object.fromEntries(Object.entries(r.dimensions).map(([k,v])=>{if(!obj(v))return fail("Neplatná hodnota série");return [k,{value:v.value,...(v.unit!==undefined?{unit:v.unit}:{})}];}));
  const checked=recordOpenSet(step,{actuals,skip:r.status==="skipped",started_at:r.started_at,completed_at:r.completed_at,rpe:r.rpe,rest_actual:r.rest_actual,feedback:r.feedback,quality:r.quality});
  if(checked.status!==r.status||JSON.stringify(checked.dimensions)!==JSON.stringify(r.dimensions))return fail("Neshoda skutečných hodnot");
  return checked;
 }
 const executions:StoredExecution[]=rows(s.executions,10000).map(x=>{
  const document=validateOpenSet(x.document),workout=validateOpenSet(x.workout),library=validateLibrary(x.library);
  if(document.type!=="workout_execution"||workout.type!=="workout"||!id(x.id)||!id(x.planId)||document.execution_id!==x.id||document.workout_ref.workout_id!==workout.id)return fail("Neplatný výkon");
  const auto=document.app_fitko_auto;if(auto!==undefined&&(!obj(auto)||!time(auto.activeMs)||!time(auto.restMs)||auto.activeMs+auto.restMs>Date.parse(document.completed_at)-Date.parse(document.started_at)+2000))return fail("Neplatný AUTO souhrn");
  const steps=executionSteps(workout,library,document.set_executions.length,document.app_fitko_amrap,document.started_at,document.completed_at);
  if(document.set_executions.length!==steps.length)return fail("Neshoda počtu sérií");
  const quality=document.app_fitko_set_quality;if(quality!==undefined&&(!Array.isArray(quality)||quality.length!==steps.length))return fail("Neplatné hodnocení sérií");
  const results:SetResult[]=document.set_executions.map((r:Record<string,any>,i:number)=>{const step=steps[i];if(Object.entries(step.ref).some(([k,v])=>r.set_ref[k]!==v)||r.exercise_id!==step.exercise.id)return fail("Neshoda odkazu na cvik");return checkedResult(step,{...r,key:step.key,quality:quality?.[i]===null?undefined:quality?.[i]});});
  completeOpenSet(workout,library,results,{id:x.id,started_at:document.started_at,completed_at:document.completed_at,feedback:document.feedback,sessionRpe:document.app_fitko_session_rpe,amrap:document.app_fitko_amrap});
  return {id:x.id,document,workout,library,planId:x.planId,calendarOccurrence:calendar(x.calendarOccurrence)};
 });keys(executions);
 const active:ActiveOpenSet[]=rows(s.active,1).map(x=>{
  const workout=validateOpenSet(x.workout),library=validateLibrary(x.library);
  if(workout.type!=="workout"||x.id!=="active"||!id(x.planId)||!date(x.startedAt))return fail("Neplatný rozpracovaný trénink");
  const steps=expandOpenSet(workout,library),results=rows(x.results,steps.length).map((r,i)=>checkedResult(steps[i],r));
  if(results.some(r=>Date.parse(r.started_at)<Date.parse(x.startedAt)))return fail("Neplatný čas rozpracovaného tréninku");
  const next=steps[results.length];let timer:ActiveOpenSet["timer"];if(x.timer!==undefined){const t=x.timer,d=next&&seconds(next.prescription.duration??next.prescription.duration_per_side);if(!obj(t)||!next||t.key!==next.key||d===undefined||typeof t.remainingMs!=="number"||!Number.isFinite(t.remainingMs)||t.remainingMs<0||t.remainingMs>d*1000||t.deadline!==undefined&&!time(t.deadline))return fail("Neplatný časovač");timer={key:t.key,remainingMs:t.deadline===undefined?t.remainingMs:Math.max(0,Math.min(t.remainingMs,t.deadline-b.createdAt))};}
  let emom:ActiveOpenSet["emom"];
  if(x.emom!==undefined){const c=x.emom;if(!obj(c)||!next||next.mode!=="EMOM"||c.seriesKey!==seriesKey(next)||!time(c.startedAt)||c.startedAt<Date.parse(x.startedAt)||c.startedAt>b.createdAt)return fail("Neplatný časovač EMOM");emom={seriesKey:c.seriesKey,startedAt:c.startedAt};}
  let amrap:ActiveOpenSet["amrap"];
  if(x.amrap!==undefined){const c=x.amrap,first=steps.find(s=>s.mode==="AMRAP");if(!obj(c)||!first||c.seriesKey!==seriesKey(first)||!time(c.startedAt)||c.startedAt<Date.parse(x.startedAt)||c.startedAt>b.createdAt||c.endedAt!==undefined&&(!time(c.endedAt)||c.endedAt<c.startedAt||c.endedAt>b.createdAt))return fail("Neplatný AMRAP časovač");amrap={seriesKey:c.seriesKey,startedAt:c.startedAt,...(c.endedAt!==undefined?{endedAt:c.endedAt}:{})};if(amrap.endedAt!==undefined)executionSteps(workout,library,results.length,amrap,x.startedAt,new Date(b.createdAt).toISOString());if(results.some((r,i)=>steps[i].mode==="AMRAP"&&(Date.parse(r.started_at)<c.startedAt||Date.parse(r.started_at)>=c.startedAt+first.amrapSeconds!*1000&&r.status!=="skipped"||c.endedAt!==undefined&&Date.parse(r.completed_at)>c.endedAt)))return fail("Výkon mimo AMRAP");}
  else if(results.some((_,i)=>steps[i].mode==="AMRAP"))return fail("Chybí časovač AMRAP");
  let restUntil:number|undefined;
  if(x.restUntil!==undefined&&!time(x.restUntil))return fail("Neplatná pauza");
  if(x.restUntil!==undefined&&x.restUntil>b.createdAt){if(!next||!results.length||timer||amrap?.endedAt!==undefined)return fail("Neplatná pauza");const prior=steps[results.length-1],rest=seconds(prior.rest);if(rest===undefined||rest<=0||results.at(-1)?.status==="skipped"||x.restUntil<Date.parse(results.at(-1)!.completed_at)||x.restUntil>b.createdAt+rest*1000+2000)return fail("Neplatná pauza");const remaining=Math.max(0,Math.min(rest*1000,x.restUntil-b.createdAt));if(remaining>0)restUntil=Date.now()+remaining;}
  const auto=x.auto===undefined?undefined:validateAutoState(x.auto,steps,results.length,Date.parse(x.startedAt),b.createdAt);if(auto&&(timer||emom||amrap||restUntil))return fail("Konflikt AUTO časovače");
  let pendingRevision:ActiveOpenSet["pendingRevision"];
  if(x.pendingRevision!==undefined){
   const p=x.pendingRevision;if(!obj(p)||!id(p.baseToken))return fail("Neplatná rozpracovaná progrese");
   const revision=validateOpenSet(p.document),saved=workouts.find(w=>w.id===x.planId),rawPlan=s.workouts.find((w:Record<string,any>)=>w.id===x.planId);
   if(revision.type!=="workout"||revision.id!==workout.id||revision.library?.id!==library.id||revision.library?.version!==library.version)return fail("Neplatná revize plánu");
   expandOpenSet(revision,library);
   if(saved&&rawPlan?.token===p.baseToken)pendingRevision={baseToken:saved.token,document:revision};
  }
  return {id:"active",token:crypto.randomUUID(),planId:x.planId,calendarOccurrence:calendar(x.calendarOccurrence),workout,library,startedAt:x.startedAt,results,timer,emom,amrap,restUntil,...(auto?{auto}:{}),...(pendingRevision?{pendingRevision}:{})};
 });
 const archives=new Map<string,Uint8Array>();let total=0;
 if(Object.keys(b.archives).length>1000)fail("Příliš mnoho archivů");
 for(const [hash,value] of Object.entries(b.archives)){if(!/^[a-f0-9]{64}$/.test(hash))fail("Neplatný hash");const bytes=unbase64(value);total+=bytes.length;if(total>100*MiB||await sha256(bytes)!==hash)fail("Neshoda integrity archivu");archives.set(hash,bytes);}
 const plus:StoredPlus[]=[];for(const x of rows(s.plus,1000)){if(!id(x.id)||!time(x.importedAt))fail("Neplatná identita Plus");const bytes=archives.get(x.archive);if(!bytes)return fail("Chybí archiv Plus");const {manifest}=await decodeFitPlus(bytes);plus.push({id:x.id,importedAt:x.importedAt,manifest,bytes});}keys(plus);
 const plusById=new Map(plus.map(p=>[p.id,p]));
 const plusSelection:PlusSelection[]=rows(s.plusSelection,4000).map(x=>{
  if(typeof x.id!=="string"||!id(x.packageId))return fail("Neplatná volba Plus");
  const p=plusById.get(x.packageId);
  if(!p||selectionId(p.manifest.target.libraryId,p.manifest.target.exerciseId)!==x.id&&!selectedModules(p.manifest,x.id).length){
   return fail("Chybí zvolené rozšíření");
  }
  return {id:x.id,packageId:x.packageId};
 });
 keys(plusSelection,()=>true);
 return {data,createdAt:b.createdAt,snapshot:{workouts,executions,plus,libraries,active,plusSelection}};
}
