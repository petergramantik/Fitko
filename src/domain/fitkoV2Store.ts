import {validateExerciseDocument,type StoredExercise} from "./fitkoAuthoring.ts";
import {decodeFitkoV2,encodeFitkoV2,type Manifest} from "./fitkoV2.ts";
export type StoredPackage={id:string;manifest:Manifest;archive:Blob;importedAt:number;versionToken?:string;archived?:boolean};
// Store archive bytes, not Blob/File objects: some WebKit IndexedDB environments reject Blob serialization.
type Disk<T extends {archive:Blob}>=Omit<T,"archive">&{archive:Blob|Uint8Array};
async function pack<T extends {archive:Blob}>(item:T):Promise<Disk<T>>{return {...item,archive:new Uint8Array(await item.archive.arrayBuffer())};}
function unpack<T extends {archive:Blob}>(item:Disk<T>):T{return {...item,archive:item.archive instanceof Blob?item.archive:new Blob([Uint8Array.from(item.archive)],{type:"application/zip"})} as T;}
type DiskSnapshot={packages:Disk<StoredPackage>[];runs:Disk<PortableRun>[];exercises?:StoredExercise[]};
type DiskFullSnapshot=DiskSnapshot&{data:import("./data.ts").Data;createdAt:number};
async function packSnapshot<T extends import("./fitkoBackup.ts").PortableSnapshot>(s:T){return {...s,packages:await Promise.all(s.packages.map(pack)),runs:await Promise.all(s.runs.map(pack))};}
function unpackSnapshot(s:DiskSnapshot):import("./fitkoBackup.ts").PortableSnapshot{return {packages:s.packages.map(x=>unpack<StoredPackage>(x)),runs:s.runs.map(x=>unpack<PortableRun>(x)),...(s.exercises?{exercises:s.exercises}:{})};}
const DB="fitko-portable-packages", STORE="packages";
function open():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const r=indexedDB.open(DB,4);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains(STORE))r.result.createObjectStore(STORE,{keyPath:"id"});if(!r.result.objectStoreNames.contains("runs"))r.result.createObjectStore("runs",{keyPath:"id"});if(!r.result.objectStoreNames.contains("exercises"))r.result.createObjectStore("exercises",{keyPath:"id"});if(!r.result.objectStoreNames.contains("recovery"))r.result.createObjectStore("recovery");};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error("Úložiště je blokováno"));});}
const restorePendingError=()=>Error("Nejprve dokonči nebo vyřeš přerušenou obnovu zálohy v Nastavení.");
function beforeMutation(tx:IDBTransaction,work:()=>void,fail:(e:unknown)=>void){
 const check=tx.objectStore("recovery").get("pending");
 check.onsuccess=()=>{try{if(check.result)throw restorePendingError();work();}catch(e){fail(e);tx.abort();}};
}
async function run<T>(mode:IDBTransactionMode,action:(s:IDBObjectStore)=>IDBRequest<T>,store=STORE):Promise<T>{const db=await open();try{return await new Promise<T>((resolve,reject)=>{
 const guarded=mode==="readwrite"&&store!=="recovery",tx=db.transaction(guarded?[store,"recovery"]:store,mode);let req:IDBRequest<T>|undefined;let failure:unknown;
 const work=()=>{req=action(tx.objectStore(store));};
 if(guarded)beforeMutation(tx,work,e=>{failure=e;});else work();
 tx.oncomplete=()=>resolve(req!.result);tx.onabort=()=>reject(failure??tx.error??req?.error??Error("Transakce zrušena"));tx.onerror=()=>reject(failure??tx.error??req?.error);
});}finally{db.close();}}
export async function importPackage(file:Blob):Promise<StoredPackage>{if(file.size>50*1024**2)throw Error("Balíček překračuje limit");const bytes=new Uint8Array(await file.arrayBuffer());const {manifest}=await decodeFitkoV2(bytes);const item:StoredPackage={id:crypto.randomUUID(),versionToken:crypto.randomUUID(),manifest,archive:new Blob([bytes],{type:"application/zip"}),importedAt:Date.now()};await run("readwrite",s=>s.add({...item,archive:bytes}));return item;}
export const listPackages=async()=>(await run<Disk<StoredPackage>[]>("readonly",s=>s.getAll())).map(x=>unpack<StoredPackage>(x));
export const getPackage=async(id:string)=>{const x=await run<Disk<StoredPackage>|undefined>("readonly",s=>s.get(id));return x&&unpack<StoredPackage>(x);};
export const removePackage=(id:string)=>run("readwrite",s=>s.delete(id));
export function samePackageVersion(current:Disk<StoredPackage>|undefined,expected:StoredPackage){return !!current&&current.id===expected.id&&current.manifest.revision===expected.manifest.revision&&current.importedAt===expected.importedAt&&current.manifest.packageId===expected.manifest.packageId&&current.versionToken===expected.versionToken;}
export async function updatePackage(expected:StoredPackage,manifest:Manifest,media?:Map<string,Uint8Array>){const id=expected.id;const old=await getPackage(id);if(!old)throw Error("Plán nenalezen");if(!samePackageVersion(old,expected)||manifest.revision!==old.manifest.revision)throw Error("Plán byl mezitím změněn; otevři editor znovu.");const entries=media??(await decodeFitkoV2(new Uint8Array(await old.archive.arrayBuffer()))).entries;const next={...manifest,packageId:old.manifest.packageId,revision:old.manifest.revision+1};const bytes=await encodeFitkoV2(next,entries);const item={...old,versionToken:crypto.randomUUID(),manifest:next,archive:new Blob([bytes],{type:"application/zip"})};await guardedUpdate<Disk<StoredPackage>>(STORE,id,current=>{if(!samePackageVersion(current,expected))throw Error("Plán byl mezitím změněn; otevři editor znovu.");return {...item,archive:bytes};});return item;}
export async function exportPackage(id:string){const p=await getPackage(id);if(!p)throw Error("Plán nenalezen");return new File([p.archive],p.manifest.plan.name.replace(/[^\p{L}\p{N} -]/gu,"_")+".fitko",{type:"application/zip"});}

export type MigrationProgress={strength:import("./data.ts").Draft}|{timed:import("./data.ts").TimedDraft};
export type PortableRun={migrationProgress?:MigrationProgress;id:string;versionToken?:string;packageId:string;variantId:string;manifest:Manifest;archive:Blob;createdAt:number;index:number;remaining:number;deadline?:number;results:Record<string,unknown>;reps:string;weight:string;rir?:number;techniqueStable?:boolean;feedback:Record<string,string|number|boolean>;finishedAt?:number;durationMin?:number;calendarOccurrence?:{eventId:string;originalDate:string}};
export const listRuns=async()=>(await run<Disk<PortableRun>[]>("readonly",s=>s.getAll(),"runs")).map(x=>unpack<PortableRun>(x));
async function guardedUpdate<T>(store:string,id:string,update:(current:T|undefined)=>T|undefined):Promise<T|undefined>{const db=await open();try{return await new Promise((resolve,reject)=>{const tx=db.transaction([store,"recovery"],"readwrite"),s=tx.objectStore(store);let result:T|undefined;let failure:unknown;beforeMutation(tx,()=>{const q=s.get(id);q.onsuccess=()=>{try{result=update(q.result);if(result===undefined)s.delete(id);else s.put(result);}catch(e){failure=e;tx.abort();}};},e=>{failure=e;});tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(failure??tx.error??Error("Změnu nelze uložit"));tx.onerror=()=>reject(failure??tx.error);});}finally{db.close();}}
export function sameRunVersion(current:Disk<PortableRun>|undefined,expected:PortableRun){return !!current&&current.id==="active"&&expected.id==="active"&&current.createdAt===expected.createdAt&&current.packageId===expected.packageId&&current.variantId===expected.variantId&&current.versionToken===expected.versionToken;}
function assertRun(current:Disk<PortableRun>|undefined,expected:PortableRun){if(!sameRunVersion(current,expected))throw Error("Trénink byl změněn v jiné kartě. Otevři jej znovu.");}
export async function saveRun(item:PortableRun){
 const next={...item,versionToken:crypto.randomUUID()},legacyArchive=Error("Legacy archive conversion");
 try{await guardedUpdate<Disk<PortableRun>>("runs","active",current=>{assertRun(current,item);if(!(current?.archive instanceof Uint8Array))throw legacyArchive;return {...next,archive:current.archive};});}
 catch(e){if(e!==legacyArchive)throw e;const disk=await pack(next);await guardedUpdate<Disk<PortableRun>>("runs","active",current=>{assertRun(current,item);return {...disk,archive:current?.archive instanceof Uint8Array?current.archive:disk.archive};});}
 return next;
}
export async function cancelRun(item:PortableRun){await guardedUpdate<Disk<PortableRun>>("runs","active",current=>{assertRun(current,item);return undefined;});notify();}

function notify(){if(typeof window!=="undefined")window.dispatchEvent(new Event("fitko-portable-changed"));}
export const deleteRun=async(id:string)=>{if(id==="active")throw Error("Aktivní trénink vyžaduje kontrolu verze");await run("readwrite",s=>s.delete(id),"runs");notify();};
export async function beginRun(p:StoredPackage,variantId:string,calendarOccurrence?:PortableRun["calendarOccurrence"],replace?:PortableRun):Promise<PortableRun>{
 if(p.archived||!p.manifest.plan.variants.some((v:Manifest)=>v.id===variantId))throw Error("Vybraný plán nebo varianta není dostupná.");
 const item:PortableRun={id:"active",versionToken:crypto.randomUUID(),packageId:p.id,variantId,manifest:structuredClone(p.manifest),archive:p.archive,createdAt:Date.now(),calendarOccurrence,index:-1,remaining:0,results:{},reps:"",weight:"",feedback:{}};
 const disk=await pack(item),db=await open();try{await new Promise<void>((resolve,reject)=>{
 const tx=db.transaction([STORE,"runs","recovery"],"readwrite"),plans=tx.objectStore(STORE),runs=tx.objectStore("runs");let failure:unknown;
 beforeMutation(tx,()=>{const q=plans.get(p.id),a=runs.get("active");a.onsuccess=()=>{try{if(!samePackageVersion(q.result,p)||q.result.archived)throw Error("Plán byl mezitím změněn nebo archivován.");if(replace){assertRun(a.result,replace);runs.put(disk);}else{if(a.result)throw Error("Jiný trénink byl mezitím otevřen.");runs.add(disk);}}catch(e){failure=e;tx.abort();}};},e=>{failure=e;});
 tx.oncomplete=()=>{notify();resolve();};tx.onabort=()=>reject(failure??tx.error??Error("Trénink nelze otevřít"));tx.onerror=()=>reject(failure??tx.error);
 });}finally{db.close();}return item;
}
export async function activeRun(){const x=await run<Disk<PortableRun>|undefined>("readonly",s=>s.get("active"),"runs");return x&&unpack<PortableRun>(x);}
export async function finishRun(item:PortableRun){const disk=await pack(item);const db=await open();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction(["runs","recovery"],"readwrite"),s=tx.objectStore("runs");let failure:unknown;beforeMutation(tx,()=>{const q=s.get("active");q.onsuccess=()=>{try{assertRun(q.result,item);s.add({...disk,id:crypto.randomUUID(),finishedAt:Date.now(),deadline:undefined});s.delete("active");}catch(e){failure=e;tx.abort();}};},e=>{failure=e;});tx.oncomplete=()=>{notify();resolve();};tx.onabort=()=>reject(failure??tx.error??Error("Uložení selhalo"));tx.onerror=()=>reject(failure??tx.error);});}finally{db.close();}}

export async function importExercise(value:unknown):Promise<StoredExercise>{
 const document=await validateExerciseDocument(value),item={id:crypto.randomUUID(),document,importedAt:Date.now()};
 await run("readwrite",s=>s.add(item),"exercises");notify();return item;
}
export const listLocalExercises=()=>run<StoredExercise[]>("readonly",s=>s.getAll(),"exercises");
export const getLocalExercise=(id:string)=>run<StoredExercise|undefined>("readonly",s=>s.get(id),"exercises");
export async function removeLocalExercise(id:string){await run("readwrite",s=>s.delete(id),"exercises");notify();}
export async function snapshotPortable():Promise<import("./fitkoBackup.ts").PortableSnapshot>{const db=await open();try{return await new Promise((resolve,reject)=>{const tx=db.transaction([STORE,"runs","exercises"],"readonly");const p=tx.objectStore(STORE).getAll(),r=tx.objectStore("runs").getAll(),e=tx.objectStore("exercises").getAll();tx.oncomplete=()=>{try{resolve(unpackSnapshot({packages:p.result,runs:r.result,exercises:e.result}));}catch(e){reject(e);}};tx.onabort=()=>reject(tx.error??Error("Čtení selhalo"));tx.onerror=()=>reject(tx.error);});}finally{db.close();}}
export async function replacePortable(next:import("./fitkoBackup.ts").PortableSnapshot,previous?:import("./fitkoBackup.ts").FullSnapshot){const disk=await packSnapshot(next),recovery=previous?await packSnapshot(previous):undefined;const db=await open();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction([STORE,"runs","recovery","exercises"],"readwrite");const p=tx.objectStore(STORE),r=tx.objectStore("runs"),e=tx.objectStore("exercises");let failure:unknown;const replace=()=>{p.clear();r.clear();e.clear();for(const x of disk.exercises??[])e.add(x);for(const x of disk.packages)p.add({...x,versionToken:crypto.randomUUID()});for(const x of disk.runs)r.add({...x,versionToken:crypto.randomUUID()});tx.objectStore("recovery").delete("local-coach-undo");if(recovery){tx.objectStore("recovery").put(recovery,"previous");tx.objectStore("recovery").put(true,"pending");}};
 if(recovery)beforeMutation(tx,replace,e=>{failure=e;});else replace();
 tx.oncomplete=()=>{notify();resolve();};tx.onabort=()=>reject(failure??tx.error??Error("Obnova selhala"));tx.onerror=()=>reject(failure??tx.error);});}finally{db.close();}}
export const fullRecovery=async():Promise<import("./fitkoBackup.ts").FullSnapshot|undefined>=>{const x=await run<DiskFullSnapshot|undefined>("readonly",s=>s.get("previous"),"recovery");return x&&{...x,...unpackSnapshot(x)};};

export const pendingFullRestore=async()=>!!await run<boolean|undefined>("readonly",s=>s.get("pending"),"recovery");
export const acknowledgeFullRestore=async()=>{await run("readwrite",s=>s.delete("pending"),"recovery");notify();};

/** A successful batch is durable before any legacy plan can be removed.
 * The journal contains only identity mappings, never personal training results.
 * Interrupted localStorage cleanup can retry without re-inserting packages.
 */
export type LocalPlanMigrationJournal={sourceHash:string;draftHash?:string;bindings:Record<string,{packageId:string;variantId:string}>;packageIds:string[]};
export const localPlanMigrationJournal=()=>run<LocalPlanMigrationJournal|undefined>("readonly",s=>s.get("local-plan-migration-v2"),"recovery");
export async function stageLocalPlanMigration(items:StoredPackage[],journal:LocalPlanMigrationJournal,active?:PortableRun,source?:{raw:string|null;draftRaw:string|null}){
 if(!/^[a-f0-9]{64}$/.test(journal.sourceHash)||items.length!==journal.packageIds.length||new Set(journal.packageIds).size!==items.length||items.some(p=>!journal.packageIds.includes(p.id)))throw Error("Neplatný migrační záznam");
 if(active&&active.id!=="active")throw Error("Neplatný rozpracovaný trénink");
 const disk=await Promise.all(items.map(pack)),activeDisk=active?await pack(active):undefined;const db=await open();
 try{await new Promise<void>((resolve,reject)=>{
  const tx=db.transaction([STORE,"runs","recovery"],"readwrite"),p=tx.objectStore(STORE),r=tx.objectStore("recovery");let failure:unknown;
  beforeMutation(tx,()=>{const q=r.get("local-plan-migration-v2");q.onsuccess=()=>{try{
   const previous=q.result as LocalPlanMigrationJournal|undefined;
   if(previous){if(previous.sourceHash!==journal.sourceHash||previous.draftHash!==journal.draftHash)throw Error("Zdrojové plány se během převodu změnily. Původní data zůstala zachována.");return;}
   for(const item of disk)p.add({...item,versionToken:crypto.randomUUID()});
   if(activeDisk)tx.objectStore("runs").add({...activeDisk,versionToken:crypto.randomUUID()});
   r.add(journal,"local-plan-migration-v2");
   if(source)r.put(source,"local-plan-migration-source");
  }catch(e){failure=e;tx.abort();}};},e=>{failure=e;});
  tx.oncomplete=()=>{notify();resolve();};tx.onabort=()=>reject(failure??tx.error??Error("Převod plánů selhal"));tx.onerror=()=>reject(failure??tx.error);
 });}finally{db.close();}
 return (await localPlanMigrationJournal())!;
}
export async function setPackageArchived(expected:StoredPackage,archived:boolean){
 await guardedUpdate<Disk<StoredPackage>>(STORE,expected.id,current=>{if(!samePackageVersion(current,expected))throw Error("Plán byl mezitím změněn.");return {...current!,archived,versionToken:crypto.randomUUID()};});
 notify();
}

/** Retire the staging journal only after the new localStorage document is durable.
 * The private source snapshot remains available for emergency recovery, not plan sharing.
 */
export async function completeLocalPlanMigration(sourceHash:string,draftHash:string|undefined){
 const db=await open();try{await new Promise<void>((resolve,reject)=>{
  const tx=db.transaction("recovery","readwrite"),s=tx.objectStore("recovery");const q=s.get("local-plan-migration-v2");
  q.onsuccess=()=>{const j=q.result as LocalPlanMigrationJournal|undefined;if(j?.sourceHash===sourceHash&&j.draftHash===draftHash)s.delete("local-plan-migration-v2");};
  tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error??Error("Migrační potvrzení selhalo"));tx.onerror=()=>reject(tx.error);
 });}finally{db.close();}
}
export const localPlanMigrationSource=()=>run<{raw:string|null;draftRaw:string|null}|undefined>("readonly",s=>s.get("local-plan-migration-source"),"recovery");

export type ProgressionUndo={suggestion:import("./localPlanProgression.ts").LocalProgression;versionToken:string};
export const lastProgressionUndo=()=>run<ProgressionUndo|undefined>("readonly",s=>s.get("local-coach-undo"),"recovery");
export const lastAutomaticProgressionWeek=()=>run<string|undefined>("readonly",s=>s.get("local-coach-week"),"recovery");
/** Compare the plan revision, evidence, active run and weekly throttle in one transaction. */
export async function commitCoachedPackage(expected:StoredPackage,manifest:Manifest,operation:{suggestion:import("./localPlanProgression.ts").LocalProgression;week?:string;undo?:ProgressionUndo}){
 const old=await getPackage(expected.id);if(!old||!samePackageVersion(old,expected)||manifest.revision!==expected.manifest.revision)throw Error("Plán byl mezitím změněn.");
 const entries=(await decodeFitkoV2(new Uint8Array(await old.archive.arrayBuffer()))).entries;
 const next={...manifest,packageId:old.manifest.packageId,revision:old.manifest.revision+1};
 const bytes=await encodeFitkoV2(next,entries);
 const versionToken=crypto.randomUUID(),item={...old,manifest:next,versionToken,archive:bytes};
 const db=await open();try{await new Promise<void>((resolve,reject)=>{
  const tx=db.transaction([STORE,"runs","recovery"],"readwrite"),plans=tx.objectStore(STORE),runs=tx.objectStore("runs"),recovery=tx.objectStore("recovery");let failure:unknown;
  beforeMutation(tx,()=>{
   const q=plans.get(old.id),a=runs.get("active"),proof=runs.get(operation.suggestion.runId),w=recovery.get("local-coach-week"),u=recovery.get("local-coach-undo");
   u.onsuccess=()=>{try{
    if(!samePackageVersion(q.result,expected)||q.result.archived||a.result)throw Error("Plán se změnil nebo je rozpracovaný trénink.");
    if(operation.undo){
     if(u.result?.versionToken!==operation.undo.versionToken||expected.versionToken!==operation.undo.versionToken)throw Error("Poslední změnu již nelze vrátit.");
     recovery.delete("local-coach-undo");
    }else{
     if(!proof.result||proof.result.finishedAt===undefined||proof.result.packageId!==expected.id||proof.result.variantId!==operation.suggestion.variantId||proof.result.manifest.revision!==expected.manifest.revision)throw Error("Záznam tréninku již neodpovídá návrhu.");
     if(operation.week&&w.result===operation.week)throw Error("Automatická progrese již tento týden proběhla.");
     if(operation.week)recovery.put(operation.week,"local-coach-week");
     recovery.put({suggestion:operation.suggestion,versionToken},"local-coach-undo");
    }
    plans.put(item);
   }catch(e){failure=e;tx.abort();}};
  },e=>{failure=e;});
  tx.oncomplete=()=>{notify();resolve();};tx.onabort=()=>reject(failure??tx.error??Error("Změnu nelze uložit"));tx.onerror=()=>reject(failure??tx.error);
 });}finally{db.close();}
}
