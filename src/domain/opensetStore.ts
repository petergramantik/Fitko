import {validateOpenSet,validateLibrary,resolveExerciseReferences,type ExerciseLibrary} from "./opensetValidation.ts";
import {expandOpenSet,completeOpenSet,type SetResult} from "./opensetEngine.ts";
import {decodeFitPlus,encodeFitPlus,plusCompatible,type FitPlus} from "./fitplus.ts";

type Document=Record<string,any>;
export type StoredWorkout={id:string;document:Document;importedAt:number;token:string};
export type StoredExecution={id:string;document:Document;workout:Document};
export type StoredPlus={id:string;manifest:FitPlus;bytes:Uint8Array;importedAt:number};
export type ActiveOpenSet={id:"active";token:string;workout:Document;library:ExerciseLibrary;startedAt:string;results:SetResult[]};
const DB="fitko-openset";
const stores=["workouts","executions","plus","libraries","active","plusSelection"] as const;
type Store=typeof stores[number];
function open():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{
 const r=indexedDB.open(DB,2);
 r.onupgradeneeded=()=>{for(const name of stores)if(!r.result.objectStoreNames.contains(name))r.result.createObjectStore(name,{keyPath:"id"});};
 r.onsuccess=()=>{r.result.onversionchange=()=>r.result.close();resolve(r.result);};r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error("Úložiště OpenSet je blokováno"));
});}
async function request<T>(store:Store,mode:IDBTransactionMode,action:(s:IDBObjectStore)=>IDBRequest<T>):Promise<T>{
 const db=await open();try{return await new Promise((resolve,reject)=>{
 const tx=db.transaction(store,mode);const req=action(tx.objectStore(store));tx.oncomplete=()=>resolve(req.result);tx.onabort=()=>reject(tx.error??req.error??Error("Transakce zrušena"));tx.onerror=()=>reject(tx.error??req.error);
 });}finally{db.close();}
}
function notify(){if(typeof window!=="undefined")window.dispatchEvent(new Event("fitko-openset-changed"));}
const invalid=(why:string):never=>{throw Error("OpenSet úložiště: "+why);};
const uuid=()=>crypto.randomUUID();
export async function importOpenSetWorkout(value:unknown,library:ExerciseLibrary){
 const document=structuredClone(validateOpenSet(value));
 if(document.type!=="workout")return invalid("Očekáván samostatný workout");
 if(typeof document.id!=="string"||!document.id.trim())document.id=uuid();
 document.library={id:document.library?.id??library.id,version:document.library?.version??library.version};
 resolveExerciseReferences(document,library);expandOpenSet(document,library);
 const item:StoredWorkout={id:uuid(),document,importedAt:Date.now(),token:uuid()};
 await installOpenSetLibrary(library);
 await request("workouts","readwrite",s=>s.add(item));notify();return item;
}
export const listOpenSetWorkouts=()=>request<StoredWorkout[]>("workouts","readonly",s=>s.getAll());
export async function removeOpenSetWorkout(id:string){await request("workouts","readwrite",s=>s.delete(id));notify();}
export const listOpenSetExecutions=()=>request<StoredExecution[]>("executions","readonly",s=>s.getAll());
export async function installOpenSetLibrary(value:unknown){
 const library=structuredClone(validateLibrary(value));
 // Library ID and version are an immutable identity; a conflicting replacement
 // must have a new version instead of silently changing existing prescriptions.
 const id=JSON.stringify([library.id,library.version]),db=await open();
 try{await new Promise<void>((resolve,reject)=>{
 const tx=db.transaction("libraries","readwrite"),s=tx.objectStore("libraries");let failure:unknown;
 const q=s.get(id);q.onsuccess=()=>{try{if(q.result){if(JSON.stringify(q.result.library)!==JSON.stringify(library))throw Error("Stejná verze knihovny má odlišný obsah");}else s.add({id,library});}catch(e){failure=e;tx.abort();}};
 tx.oncomplete=()=>resolve();tx.onabort=()=>reject(failure??tx.error);tx.onerror=()=>reject(failure??tx.error);
 });}finally{db.close();}notify();return library;
}
export async function listOpenSetLibraries(){return (await request<{id:string;library:ExerciseLibrary}[]>("libraries","readonly",s=>s.getAll())).map(x=>x.library);}
export async function importLocalPlus(bytes:Uint8Array,library:ExerciseLibrary){
 const {manifest}=await decodeFitPlus(bytes);
 const ex=library.exercises.find(e=>e.id===manifest.target.exerciseId);
 if(!ex||!await plusCompatible(manifest,library.id,ex))return invalid("Plus nemá kompatibilní cílový cvik");
 const item:StoredPlus={id:uuid(),manifest,bytes:Uint8Array.from(bytes),importedAt:Date.now()};
 await request("plus","readwrite",s=>s.add(item));notify();return item;
}
export async function importTextPlus(value:unknown,library:ExerciseLibrary){return importLocalPlus(await encodeFitPlus(value,new Map()),library);}
export const listLocalPlus=()=>request<StoredPlus[]>("plus","readonly",s=>s.getAll());
export async function removeLocalPlus(id:string){await request("plus","readwrite",s=>s.delete(id));notify();}
export const getActiveOpenSet=()=>request<ActiveOpenSet|undefined>("active","readonly",s=>s.get("active"));
export async function beginOpenSet(item:StoredWorkout,library:ExerciseLibrary){
 expandOpenSet(item.document,library);
 const used=new Set(resolveExerciseReferences(item.document,library).map(e=>e.id));
 // Save only the referenced exercise definitions, without relationships to
 // omitted library entries. A running session never depends on later updates.
 const snapshot={...library,exercises:library.exercises.filter(e=>used.has(e.id)).map(e=>{const copy={...e} as typeof e & Record<string,any>;for(const k of ["variations","progressions","regressions"])if(Array.isArray(copy[k]))copy[k]=copy[k].filter((id:string)=>used.has(id));return copy;})};
 const active:ActiveOpenSet={id:"active",token:uuid(),workout:structuredClone(item.document),library:structuredClone(snapshot),startedAt:new Date().toISOString(),results:[]};
 const db=await open();try{await new Promise<void>((resolve,reject)=>{
 const tx=db.transaction(["workouts","active"],"readwrite"),q=tx.objectStore("workouts").get(item.id),s=tx.objectStore("active");let failure:unknown;
 q.onsuccess=()=>{try{if(q.result?.token!==item.token)throw Error("Trénink se mezitím změnil");s.add(active);}catch(e){failure=e;tx.abort();}};
 tx.oncomplete=()=>resolve();tx.onabort=()=>reject(failure??tx.error??Error("Jiný trénink je rozpracován"));tx.onerror=()=>reject(failure??tx.error);
 });}finally{db.close();}notify();return active;
}
async function changeActive<T>(expected:ActiveOpenSet,work:(tx:IDBTransaction,current:ActiveOpenSet)=>T){
 const db=await open();try{return await new Promise<T>((resolve,reject)=>{
 const tx=db.transaction(["active","executions"],"readwrite"),s=tx.objectStore("active"),q=s.get("active");let result:T,failure:unknown;
 q.onsuccess=()=>{try{const current=q.result as ActiveOpenSet|undefined;if(!current||current.token!==expected.token)throw Error("Trénink byl změněn v jiné kartě");result=work(tx,current);}catch(e){failure=e;tx.abort();}};
 tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(failure??tx.error);tx.onerror=()=>reject(failure??tx.error);
 });}finally{db.close();}
}
export async function appendOpenSetResult(expected:ActiveOpenSet,result:SetResult){
 const next=await changeActive(expected,(tx,current)=>{
 const step=expandOpenSet(current.workout,current.library)[current.results.length];
 if(!step||step.key!==result.key)return invalid("Nesprávné pořadí sérií");
 const next={...current,token:uuid(),results:[...current.results,structuredClone(result)]};tx.objectStore("active").put(next);return next;
 });notify();return next;
}
export async function finishOpenSet(expected:ActiveOpenSet,feedback?:string){
 const next=await changeActive(expected,(tx,current)=>{
 const id=uuid(),document=completeOpenSet(current.workout,current.library,current.results,{id,started_at:current.startedAt,completed_at:new Date().toISOString(),feedback});
 const item:StoredExecution={id,document,workout:current.workout};tx.objectStore("executions").add(item);tx.objectStore("active").delete("active");return item;
 });notify();return next;
}
export async function cancelOpenSet(expected:ActiveOpenSet){await changeActive(expected,tx=>{tx.objectStore("active").delete("active");});notify();}

export type PlusSelection={id:string;packageId:string};
const selectionId=(libraryId:string,exerciseId:string)=>JSON.stringify([libraryId,exerciseId]);
export async function selectLocalPlus(item:StoredPlus,library:ExerciseLibrary){
 const ex=library.exercises.find(e=>e.id===item.manifest.target.exerciseId);
 if(!ex||!await plusCompatible(item.manifest,library.id,ex))return invalid("Nekompatibilní rozšíření");
 await request("plusSelection","readwrite",s=>s.put({id:selectionId(library.id,ex.id),packageId:item.id}));notify();
}
export async function selectedLocalPlus(library:ExerciseLibrary,exerciseId:string){
 const ex=library.exercises.find(e=>e.id===exerciseId);if(!ex)return undefined;
 const selection=await request<PlusSelection|undefined>("plusSelection","readonly",s=>s.get(selectionId(library.id,exerciseId)));
 if(!selection)return undefined;
 const item=await request<StoredPlus|undefined>("plus","readonly",s=>s.get(selection.packageId));
 if(!item||!await plusCompatible(item.manifest,library.id,ex))return undefined;return item;
}
export async function resetPlusSelection(libraryId:string,exerciseId:string){await request("plusSelection","readwrite",s=>s.delete(selectionId(libraryId,exerciseId)));notify();}
