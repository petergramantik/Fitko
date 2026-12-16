import {validateOpenSet,validateLibrary,resolveExerciseReferences,type ExerciseLibrary} from "./opensetValidation.ts";
import {expandOpenSet,completeOpenSet,recordOpenSet,seconds,emomWindow,seriesKey,amrapWindow,type AmrapClock,type EmomClock,type SetResult} from "./opensetEngine.ts";
import {moduleKeys,packageModules,selectionId} from "./plusModules.ts";
import {decodeFitPlus,encodeFitPlus,plusCompatible,type FitPlus} from "./fitplus.ts";

import {automaticNativeRevision} from "./opensetCoach.ts";
import {advanceAuto,initialAutoState,validateAutoState,type AutoState,type AutoAction} from "./autoEngine.ts";
import type {GroupRecommendation} from "./workoutGroups.ts";
import {sessionVariant,type VariantSelection} from "./dashboardModel.ts";
import type {Data,OccurrenceRef,Equipment} from "./data.ts";
type Document=Record<string,any>;
export type StoredWorkout={id:string;document:Document;importedAt:number;token:string;favorite?:boolean};
export type StoredExecution={id:string;document:Document;workout:Document;library:ExerciseLibrary;planId:string;calendarOccurrence?:OccurrenceRef};
export type StoredPlus={id:string;manifest:FitPlus;bytes:Uint8Array;importedAt:number};
export type NativeTimer={key:string;remainingMs:number;deadline?:number};
export type ActiveOpenSet={id:"active";token:string;planId:string;calendarOccurrence?:OccurrenceRef;workout:Document;library:ExerciseLibrary;startedAt:string;results:SetResult[];timer?:NativeTimer;restUntil?:number;emom?:EmomClock;amrap?:AmrapClock;auto?:AutoState;pendingRevision?:{baseToken:string;document:Document}};
const DB="fitko-openset";
const stores=["workouts","executions","plus","libraries","active","plusSelection"] as const;
type Store=typeof stores[number];
function open():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{
 const r=indexedDB.open(DB,3);
 r.onupgradeneeded=()=>{for(const name of stores)if(!r.result.objectStoreNames.contains(name))r.result.createObjectStore(name,{keyPath:"id"});if(!r.result.objectStoreNames.contains("recovery"))r.result.createObjectStore("recovery");};
 r.onsuccess=()=>{r.result.onversionchange=()=>r.result.close();resolve(r.result);};r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error("Úložiště OpenSet je blokováno"));
});}
async function request<T>(store:Store,mode:IDBTransactionMode,action:(s:IDBObjectStore)=>IDBRequest<T>):Promise<T>{
 const db=await open();try{return await new Promise((resolve,reject)=>{
 const tx=db.transaction(mode==="readwrite"?[store,"recovery"]:store,mode);let req:IDBRequest<T>|undefined,failure:unknown;const work=()=>{req=action(tx.objectStore(store));};if(mode==="readwrite")guard(tx,work,e=>{failure=e;});else work();tx.oncomplete=()=>resolve(req!.result);tx.onabort=()=>reject(failure??tx.error??req?.error??Error("Transakce zrušena"));tx.onerror=()=>reject(failure??tx.error??req?.error);
 });}finally{db.close();}
}
function guard(tx:IDBTransaction,work:()=>void,failed:(e:unknown)=>void){const q=tx.objectStore("recovery").get("pending");q.onsuccess=()=>{try{if(q.result)throw Error("Nejprve dokonči přerušenou obnovu dat v Nastavení.");work();}catch(e){failed(e);tx.abort();}};}
function notify(plusChanged=false){
 if(typeof window==="undefined")return;
 window.dispatchEvent(new Event("fitko-openset-changed"));
 if(plusChanged)window.dispatchEvent(new Event("fitko-plus-changed"));
}
const invalid=(why:string):never=>{throw Error("OpenSet úložiště: "+why);};
const uuid=()=>crypto.randomUUID();
export async function importOpenSetCollection(items:{document:unknown;library:ExerciseLibrary}[]){
 if(!items.length||items.length>100)return invalid("Kolekce musí obsahovat 1 až 100 tréninků");
 const libraries=new Map<string,ExerciseLibrary>();
 const prepared=items.map(({document:value,library})=>{
  const document=structuredClone(validateOpenSet(value));
  if(document.type!=="workout")return invalid("Očekáván samostatný workout");
  if(typeof document.id!=="string"||!document.id.trim())document.id=uuid();
  document.library={id:document.library?.id??library.id,version:document.library?.version??library.version};
  const checked=structuredClone(validateLibrary(library));
  resolveExerciseReferences(document,checked);expandOpenSet(document,checked);
  const key=JSON.stringify([checked.id,checked.version]),previous=libraries.get(key);
  if(previous&&JSON.stringify(previous)!==JSON.stringify(checked))return invalid("Konflikt verzí knihovny");
  libraries.set(key,checked);
  return {id:uuid(),document,importedAt:Date.now(),token:uuid()} satisfies StoredWorkout;
 });
 const db=await open();try{await new Promise<void>((resolve,reject)=>{
  const tx=db.transaction(["workouts","libraries","recovery"],"readwrite"),s=tx.objectStore("libraries");let failure:unknown;
  guard(tx,()=>{let left=libraries.size;
   for(const [id,library] of libraries){const q=s.get(id);q.onsuccess=()=>{try{
    if(q.result&&JSON.stringify(q.result.library)!==JSON.stringify(library))throw Error("Stejná verze knihovny má odlišný obsah");
    if(!q.result)s.add({id,library});
    if(!--left)for(const p of prepared)tx.objectStore("workouts").add(p);
   }catch(e){failure=e;tx.abort();}};}
  },e=>{failure=e;});
  tx.oncomplete=()=>resolve();tx.onabort=()=>reject(failure??tx.error);tx.onerror=()=>reject(failure??tx.error);
 });}finally{db.close();}notify(true);return prepared;
}
export async function importOpenSetWorkout(value:unknown,library:ExerciseLibrary){return (await importOpenSetCollection([{document:value,library}]))[0];}
export const listOpenSetWorkouts=()=>request<StoredWorkout[]>("workouts","readonly",s=>s.getAll());
export async function removeOpenSetWorkout(id:string){await request("workouts","readwrite",s=>s.delete(id));notify();}
export const listOpenSetExecutions=()=>request<StoredExecution[]>("executions","readonly",s=>s.getAll());
export async function installOpenSetLibrary(value:unknown){
 const library=structuredClone(validateLibrary(value));
 // Library ID and version are an immutable identity; a conflicting replacement
 // must have a new version instead of silently changing existing prescriptions.
 const id=JSON.stringify([library.id,library.version]),db=await open();
 try{await new Promise<void>((resolve,reject)=>{
 const tx=db.transaction(["libraries","recovery"],"readwrite"),s=tx.objectStore("libraries");let failure:unknown;
 guard(tx,()=>{const q=s.get(id);q.onsuccess=()=>{try{if(q.result){if(JSON.stringify(q.result.library)!==JSON.stringify(library))throw Error("Stejná verze knihovny má odlišný obsah");}else s.add({id,library});}catch(e){failure=e;tx.abort();}};},e=>{failure=e;});
 tx.oncomplete=()=>resolve();tx.onabort=()=>reject(failure??tx.error);tx.onerror=()=>reject(failure??tx.error);
 });}finally{db.close();}notify(true);return library;
}
export async function listOpenSetLibraries(){return (await request<{id:string;library:ExerciseLibrary}[]>("libraries","readonly",s=>s.getAll())).map(x=>x.library);}
export async function importLocalPlus(bytes:Uint8Array,library:ExerciseLibrary,activate=false){
 const {manifest}=await decodeFitPlus(bytes);
 const ex=library.exercises.find(e=>e.id===manifest.target.exerciseId);
 if(!ex||!await plusCompatible(manifest,library.id,ex))return invalid("Plus nemá kompatibilní cílový cvik");
 const item:StoredPlus={id:uuid(),manifest,bytes:Uint8Array.from(bytes),importedAt:Date.now()};
 const db=await open();try{await new Promise<void>((resolve,reject)=>{
 const tx=db.transaction(["plus","plusSelection","recovery"],"readwrite");let failure:unknown;
 guard(tx,()=>{tx.objectStore("plus").add(item);if(activate)activatePlus(tx,item);},e=>{failure=e;});
 tx.oncomplete=()=>resolve();tx.onabort=()=>reject(failure??tx.error);tx.onerror=()=>reject(failure??tx.error);
 });}finally{db.close();}notify(true);return item;
}
export async function importTextPlus(value:unknown,library:ExerciseLibrary,activate=false){return importLocalPlus(await encodeFitPlus(value,new Map()),library,activate);}
export const listLocalPlus=()=>request<StoredPlus[]>("plus","readonly",s=>s.getAll());
export async function removeLocalPlus(id:string){const db=await open();try{await new Promise<void>((resolve,reject)=>{
 const tx=db.transaction(["plus","plusSelection","recovery"],"readwrite");let failure:unknown;
 guard(tx,()=>{tx.objectStore("plus").delete(id);const s=tx.objectStore("plusSelection"),q=s.getAll();q.onsuccess=()=>{for(const selection of q.result)if(selection.packageId===id)s.delete(selection.id);};},e=>{failure=e;});
 tx.oncomplete=()=>resolve();tx.onabort=()=>reject(failure??tx.error);tx.onerror=()=>reject(failure??tx.error);
 });}finally{db.close();}notify(true);}
export const getActiveOpenSet=()=>request<ActiveOpenSet|undefined>("active","readonly",s=>s.get("active"));
export async function beginOpenSet(item:StoredWorkout,library:ExerciseLibrary,calendarOccurrence?:OccurrenceRef,automatic?:{data:Data;date:string;expectedRaw:string|null},choice?:{base:ExerciseLibrary;variants:VariantSelection;equipment?:Equipment[]},recommendation?:GroupRecommendation,autoPrepareMs?:number){
 const prepared=choice?sessionVariant(item.document,library,choice.base,choice.variants,choice.equipment):{document:item.document,library};
 expandOpenSet(prepared.document,prepared.library);
 const used=new Set(resolveExerciseReferences(prepared.document,prepared.library).map(e=>e.id));
 library=prepared.library;
 const snapshot={...library,exercises:library.exercises.filter(e=>used.has(e.id)).map(e=>{const copy={...e} as typeof e & Record<string,any>;for(const k of ["variations","progressions","regressions"])if(Array.isArray(copy[k]))copy[k]=copy[k].filter((id:string)=>used.has(id));return copy;})};
 const db=await open();let active:ActiveOpenSet;
 try{await new Promise<void>((resolve,reject)=>{
 const tx=db.transaction(["workouts","active","executions","recovery"],"readwrite"),s=tx.objectStore("active"),w=tx.objectStore("workouts");let failure:unknown;
 guard(tx,()=>{const q=w.get(item.id);q.onsuccess=()=>{try{
  if(q.result?.token!==item.token)throw Error("Trénink se mezitím změnil");
  const existing=s.get("active");existing.onsuccess=()=>{try{
   if(existing.result)throw Error("Jiný trénink je rozpracován");
   const runs=tx.objectStore("executions").getAll();runs.onsuccess=()=>{try{
    if(calendarOccurrence&&runs.result.some((run:StoredExecution)=>run.calendarOccurrence?.eventId===calendarOccurrence.eventId&&run.calendarOccurrence.originalDate===calendarOccurrence.originalDate))throw Error("Tato aktivita již byla dokončena");
    let document=prepared.document,pendingRevision:ActiveOpenSet["pendingRevision"];
    if(!choice&&automatic?.data.coachAuto&&typeof localStorage!=="undefined"&&localStorage.getItem("fitko-data-v1")===automatic.expectedRaw){
     const result=automaticNativeRevision(automatic.data,item,runs.result,automatic.date,false);
     if(result.suggestions.length){
      document=validateOpenSet(result.document);expandOpenSet(document,library);
      pendingRevision={baseToken:item.token,document:structuredClone(document)};
     }
    }
    if(recommendation)document={...document,x_extensions:[...new Set([...(document.x_extensions??[]),"app_fitko"])],app_fitko_daily_recommendation:structuredClone(recommendation)};
    active={id:"active",token:uuid(),planId:item.id,...(calendarOccurrence?{calendarOccurrence}:{}),workout:structuredClone(document),library:structuredClone(snapshot),startedAt:new Date().toISOString(),results:[],...(pendingRevision?{pendingRevision}:{})};
    if(autoPrepareMs!==undefined)active.auto=initialAutoState(expandOpenSet(active.workout,active.library),Date.parse(active.startedAt),autoPrepareMs);
    s.add(active);
   }catch(e){failure=e;tx.abort();}};
  }catch(e){failure=e;tx.abort();}};
 }catch(e){failure=e;tx.abort();}};},e=>{failure=e;});
 tx.oncomplete=()=>resolve();tx.onabort=()=>reject(failure??tx.error??Error("Jiný trénink je rozpracován"));tx.onerror=()=>reject(failure??tx.error);
 });}finally{db.close();}notify();return active!;
}
async function changeActive<T>(expected:ActiveOpenSet,work:(tx:IDBTransaction,current:ActiveOpenSet)=>T,includeWorkouts=false){
 const db=await open();try{return await new Promise<T>((resolve,reject)=>{
 const tx=db.transaction(includeWorkouts?["active","executions","recovery","workouts"]:["active","executions","recovery"],"readwrite"),s=tx.objectStore("active");let result:T,failure:unknown;
 guard(tx,()=>{const q=s.get("active");q.onsuccess=()=>{try{const current=q.result as ActiveOpenSet|undefined;if(!current||current.token!==expected.token)throw Error("Trénink byl změněn v jiné kartě");result=work(tx,current);}catch(e){failure=e;tx.abort();}};},e=>{failure=e;});
 tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(failure??tx.error);tx.onerror=()=>reject(failure??tx.error);
 });}finally{db.close();}
}
export async function updateAutoSession(expected:ActiveOpenSet,action:AutoAction){
 const next=await changeActive(expected,(tx,current)=>{
  if(!current.auto)return invalid("AUTO režim není aktivní");
  const steps=expandOpenSet(current.workout,current.library),now=Date.now();
  validateAutoState(current.auto,steps,current.results.length,Date.parse(current.startedAt),now);
  const changed=advanceAuto(steps,current.results,current.auto,action,now);
  validateAutoState(changed.auto,steps,changed.results.length,Date.parse(current.startedAt),now);
  const next={...current,...changed,token:uuid()};tx.objectStore("active").put(next);return next;
 });return next;
}
export async function appendOpenSetResult(expected:ActiveOpenSet,result:SetResult){
 const next=await changeActive(expected,(tx,current)=>{
 if(current.auto)return invalid("Použij ovládání AUTO režimu");
 const step=expandOpenSet(current.workout,current.library)[current.results.length];
 if(current.amrap?.endedAt!==undefined)return invalid("AMRAP byl ukončen");
 if(current.restUntil!==undefined&&current.restUntil>Date.now())return invalid("Nejprve dokonči nebo přeskoč odpočinek");
 if(!step||step.key!==result.key)return invalid("Nesprávné pořadí sérií");
 if(step.mode==="EMOM"){const window=emomWindow(step,current.emom,Date.now());if(!window||window.waitMs>0)return invalid("Nejprve spusť příslušnou minutu EMOM");if(Date.parse(result.started_at)<window.startsAt)return invalid("Série začíná před příslušnou minutou EMOM");}
 if(step.mode==="AMRAP"){const clock=current.amrap,window=amrapWindow(step,clock,Date.now());if(!clock||!window||Date.parse(result.started_at)<clock.startedAt||Date.parse(result.started_at)>=window.endsAt&&result.status!=="skipped")return invalid("Výkon mimo čas AMRAP");}
 const actuals=Object.fromEntries(Object.entries(result.dimensions).map(([k,v])=>[k,{value:v.value,...(v.unit!==undefined?{unit:v.unit}:{})}]));
 const checked=recordOpenSet(step,{actuals,skip:result.status==="skipped",started_at:result.started_at,completed_at:result.completed_at,rpe:result.rpe,rest_actual:result.rest_actual,feedback:result.feedback,quality:result.quality});
 if(Date.parse(checked.started_at)<Date.parse(current.startedAt))return invalid("Série začíná před tréninkem");
 const rest=step.mode==="EMOM"?undefined:seconds(step.rest);
 const following=expandOpenSet(current.workout,current.library)[current.results.length+1];
 const emom=following?.mode==="EMOM"&&current.emom?.seriesKey===seriesKey(following)?current.emom:undefined;
 const next={...current,token:uuid(),results:[...current.results,checked],timer:undefined,emom,restUntil:checked.status!=="skipped"&&rest&&current.results.length+1<expandOpenSet(current.workout,current.library).length?Date.now()+rest*1000:undefined};tx.objectStore("active").put(next);return next;
 });notify();return next;
}
export async function finishOpenSet(expected:ActiveOpenSet,feedback?:string,sessionRpe?:number){
 const next=await changeActive(expected,(tx,current)=>{
 const id=uuid();let document=completeOpenSet(current.workout,current.library,current.results,{id,started_at:current.startedAt,completed_at:new Date().toISOString(),feedback,sessionRpe,amrap:current.amrap});
 if(current.auto){if(current.auto.phase!=="done")return invalid("AUTO trénink ještě není ukončen");document=validateOpenSet({...document,x_extensions:[...new Set([...(document.x_extensions??[]),"app_fitko"])],app_fitko_auto:{activeMs:current.auto.activeMs,restMs:current.auto.restMs}});}
 const item:StoredExecution={id,document,workout:current.workout,library:current.library,planId:current.planId,calendarOccurrence:current.calendarOccurrence};tx.objectStore("executions").add(item);tx.objectStore("active").delete("active");
 if(current.pendingRevision){const revision=current.pendingRevision,store=tx.objectStore("workouts"),q=store.get(current.planId);q.onsuccess=()=>{try{if(q.result?.token===revision.baseToken)store.put({...q.result,document:revision.document,token:uuid()});}catch{tx.abort();}};}
 return item;
 },true);notify();return next;
}
export async function cancelOpenSet(expected:ActiveOpenSet){await changeActive(expected,tx=>{tx.objectStore("active").delete("active");});notify();}

export type PlusSelection={id:string;packageId:string};
function activatePlus(tx:IDBTransaction,item:StoredPlus){
 const {libraryId,exerciseId}=item.manifest.target;
 const selection=tx.objectStore("plusSelection");
 for(const key of packageModules(item.manifest)){
  selection.put({id:selectionId(libraryId,exerciseId,key),packageId:item.id});
 }
}
export async function listSelectedPlus(){
 const db=await open();
 try{return await new Promise<{selections:PlusSelection[];packages:Pick<StoredPlus,"id"|"manifest">[]}>((resolve,reject)=>{
  const tx=db.transaction(["plus","plusSelection"],"readonly"),store=tx.objectStore("plus");
  const selected=tx.objectStore("plusSelection").getAll() as IDBRequest<PlusSelection[]>;
  const packages:Pick<StoredPlus,"id"|"manifest">[]=[];
  selected.onsuccess=()=>{
   for(const id of new Set(selected.result.map(s=>s.packageId))){
    const q=store.get(id) as IDBRequest<StoredPlus|undefined>;
    q.onsuccess=()=>{if(q.result)packages.push({id,manifest:q.result.manifest});};
   }
  };
  tx.oncomplete=()=>resolve({selections:selected.result,packages});
  tx.onabort=()=>reject(tx.error);
 });}finally{db.close();}
}
export const getLocalPlus=(id:string)=>request<StoredPlus|undefined>("plus","readonly",s=>s.get(id));
export async function selectLocalPlus(item:StoredPlus,library:ExerciseLibrary){
 const ex=library.exercises.find(e=>e.id===item.manifest.target.exerciseId);
 if(!ex||!await plusCompatible(item.manifest,library.id,ex))return invalid("Nekompatibilní rozšíření");
 const db=await open();try{await new Promise<void>((resolve,reject)=>{
 const tx=db.transaction(["plus","plusSelection","recovery"],"readwrite");let failure:unknown;
 guard(tx,()=>{const q=tx.objectStore("plus").get(item.id);q.onsuccess=()=>{try{if(!q.result||JSON.stringify(q.result.manifest)!==JSON.stringify(item.manifest))throw Error("Plus balíček již není dostupný");activatePlus(tx,item);}catch(e){failure=e;tx.abort();}};},e=>{failure=e;});
 tx.oncomplete=()=>resolve();tx.onabort=()=>reject(failure??tx.error);tx.onerror=()=>reject(failure??tx.error);
 });}finally{db.close();}notify(true);
}
export async function resetPlusSelection(libraryId:string,exerciseId:string){
 const db=await open();
 try{await new Promise<void>((resolve,reject)=>{
  const tx=db.transaction(["plusSelection","recovery"],"readwrite"),s=tx.objectStore("plusSelection");
  let failure:unknown;
  guard(tx,()=>{
   for(const key of [undefined,...moduleKeys])s.delete(selectionId(libraryId,exerciseId,key));
  },e=>{failure=e;});
  tx.oncomplete=()=>resolve();
  tx.onabort=()=>reject(failure??tx.error);
 });}finally{db.close();}
 notify(true);
}

export async function updateOpenSetWorkout(expected:StoredWorkout,value:unknown,library:ExerciseLibrary){
 const document=structuredClone(validateOpenSet(value));if(document.type!=="workout"||document.id!==expected.document.id)return invalid("Identitu tréninku nelze změnit");
 document.library={id:library.id,version:library.version};expandOpenSet(document,library);await installOpenSetLibrary(library);
 const next:StoredWorkout={...expected,document,token:uuid()};
 const db=await open();try{await new Promise<void>((resolve,reject)=>{
 const tx=db.transaction(["workouts","recovery"],"readwrite"),s=tx.objectStore("workouts");let failure:unknown;
 guard(tx,()=>{const q=s.get(expected.id);q.onsuccess=()=>{try{if(q.result?.token!==expected.token)throw Error("Trénink byl změněn v jiné kartě");s.put(next);}catch(e){failure=e;tx.abort();}};},e=>{failure=e;});
 tx.oncomplete=()=>resolve();tx.onabort=()=>reject(failure??tx.error);tx.onerror=()=>reject(failure??tx.error);
 });}finally{db.close();}notify();return next;
}
export async function toggleOpenSetFavorite(expected:StoredWorkout){const db=await open();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction(["workouts","recovery"],"readwrite"),s=tx.objectStore("workouts");let failure:unknown;guard(tx,()=>{const q=s.get(expected.id);q.onsuccess=()=>{try{if(q.result?.token!==expected.token)throw Error("Trénink se mezitím změnil");s.put({...q.result,favorite:!q.result.favorite,token:uuid()});}catch(e){failure=e;tx.abort();}};},e=>{failure=e;});tx.oncomplete=()=>resolve();tx.onabort=()=>reject(failure??tx.error);tx.onerror=()=>reject(failure??tx.error);});}finally{db.close();}notify();}
export async function deleteOpenSetExecution(id:string){await request("executions","readwrite",s=>s.delete(id));notify();}
export type OpenSetSnapshot={workouts:StoredWorkout[];executions:StoredExecution[];plus:StoredPlus[];libraries:{id:string;library:ExerciseLibrary}[];active:ActiveOpenSet[];plusSelection:PlusSelection[]};
export type Recovery={snapshot:OpenSetSnapshot;data:Data;createdAt:number};
export function emptyOpenSetSnapshot():OpenSetSnapshot{return {workouts:[],executions:[],plus:[],libraries:[],active:[],plusSelection:[]};}
function readAll(tx:IDBTransaction,done:(snapshot:OpenSetSnapshot)=>void){const snapshot=emptyOpenSetSnapshot();let left=stores.length;for(const name of stores){const q=tx.objectStore(name).getAll();q.onsuccess=()=>{(snapshot as Record<string,unknown>)[name]=q.result;if(!--left)done(snapshot);};}}
export async function snapshotOpenSet():Promise<OpenSetSnapshot>{const db=await open();try{return await new Promise((resolve,reject)=>{const tx=db.transaction([...stores],"readonly");let result:OpenSetSnapshot;readAll(tx,s=>{result=s;});tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(tx.error);tx.onerror=()=>reject(tx.error);});}finally{db.close();}}
function putSnapshot(tx:IDBTransaction,snapshot:OpenSetSnapshot){for(const name of stores){const s=tx.objectStore(name);s.clear();for(const item of snapshot[name])s.put(item);}}
export async function openSetRecovery():Promise<Recovery|undefined>{const db=await open();try{return await new Promise((resolve,reject)=>{const tx=db.transaction("recovery","readonly"),q=tx.objectStore("recovery").get("pending");tx.oncomplete=()=>resolve(q.result);tx.onabort=()=>reject(tx.error);tx.onerror=()=>reject(tx.error);});}finally{db.close();}}
export async function replaceOpenSetSnapshot(next:OpenSetSnapshot,previousData:Data){
 const db=await open();try{await new Promise<void>((resolve,reject)=>{
 const tx=db.transaction([...stores,"recovery"],"readwrite");let failure:unknown;
 guard(tx,()=>readAll(tx,snapshot=>{try{tx.objectStore("recovery").put({snapshot,data:previousData,createdAt:Date.now()},"pending");putSnapshot(tx,next);}catch(e){failure=e;tx.abort();}}),e=>{failure=e;});
 tx.oncomplete=()=>resolve();tx.onabort=()=>reject(failure??tx.error);tx.onerror=()=>reject(failure??tx.error);
 });}finally{db.close();}notify(true);
}
export async function rollbackOpenSetRestore(){const db=await open();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction([...stores,"recovery"],"readwrite"),q=tx.objectStore("recovery").get("pending");let failure:unknown;q.onsuccess=()=>{try{if(!q.result)throw Error("Chybí záchranná kopie");putSnapshot(tx,q.result.snapshot);}catch(e){failure=e;tx.abort();}};tx.oncomplete=()=>resolve();tx.onabort=()=>reject(failure??tx.error);tx.onerror=()=>reject(failure??tx.error);});}finally{db.close();}notify(true);}
export async function acknowledgeOpenSetRestore(){const db=await open();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction("recovery","readwrite");tx.objectStore("recovery").delete("pending");tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error);tx.onerror=()=>reject(tx.error);});}finally{db.close();}notify(true);}

export async function saveOpenSetTimer(expected:ActiveOpenSet,timer:NativeTimer|undefined){
 const next=await changeActive(expected,(tx,current)=>{
  const step=expandOpenSet(current.workout,current.library)[current.results.length],duration=step&&seconds(step.prescription.duration??step.prescription.duration_per_side);
  if(timer&&(!step||timer.key!==step.key||duration===undefined||!Number.isFinite(timer.remainingMs)||timer.remainingMs<0||timer.remainingMs>duration*1000||timer.deadline!==undefined&&(!Number.isFinite(timer.deadline)||timer.deadline>Date.now()+timer.remainingMs+2000)))return invalid("Neplatný časovač");
  if(current.restUntil!==undefined&&current.restUntil>Date.now())return invalid("Nejprve dokonči odpočinek");
  const next={...current,token:uuid(),timer,restUntil:undefined};tx.objectStore("active").put(next);return next;
 });notify();return next;
}
export async function clearOpenSetRest(expected:ActiveOpenSet){
 const next=await changeActive(expected,(tx,current)=>{const next={...current,token:uuid(),restUntil:undefined};tx.objectStore("active").put(next);return next;});notify();return next;
}

export async function startEmomClock(expected:ActiveOpenSet){
 const next=await changeActive(expected,(tx,current)=>{
  const step=expandOpenSet(current.workout,current.library)[current.results.length];
  if(!step||step.mode!=="EMOM"||step.round!==0)return invalid("Časovač EMOM lze spustit jen na začátku série");
  if(current.emom||current.restUntil!==undefined&&current.restUntil>Date.now())return invalid("Časovač EMOM nelze spustit");
  const next={...current,token:uuid(),restUntil:undefined,emom:{seriesKey:seriesKey(step),startedAt:Date.now()}};
  tx.objectStore("active").put(next);return next;
 });notify();return next;
}

export async function startAmrapClock(expected:ActiveOpenSet){
 const next=await changeActive(expected,(tx,current)=>{
  const step=expandOpenSet(current.workout,current.library)[current.results.length];
  if(!step||step.mode!=="AMRAP"||step.round!==0||current.amrap||current.restUntil!==undefined&&current.restUntil>Date.now())return invalid("AMRAP nelze spustit");
  const next={...current,token:uuid(),restUntil:undefined,amrap:{seriesKey:seriesKey(step),startedAt:Date.now()}};
  tx.objectStore("active").put(next);return next;
 });notify();return next;
}
export async function endAmrapClock(expected:ActiveOpenSet){
 const next=await changeActive(expected,(tx,current)=>{
  const clock=current.amrap;if(!clock||clock.endedAt!==undefined)return invalid("AMRAP neběží");
  const next={...current,token:uuid(),amrap:{...clock,endedAt:Date.now()},timer:undefined,restUntil:undefined};
  tx.objectStore("active").put(next);return next;
 });notify();return next;
}
