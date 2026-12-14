import {decodeFitkoV2,encodeFitkoV2,type Manifest} from "./fitkoV2.ts";
export type StoredPackage={id:string;manifest:Manifest;archive:Blob;importedAt:number};
const DB="fitko-portable-packages", STORE="packages";
function open():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const r=indexedDB.open(DB,2);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains(STORE))r.result.createObjectStore(STORE,{keyPath:"id"});if(!r.result.objectStoreNames.contains("runs"))r.result.createObjectStore("runs",{keyPath:"id"});};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error("Úložiště je blokováno"));});}
async function run<T>(mode:IDBTransactionMode,action:(s:IDBObjectStore)=>IDBRequest<T>,store=STORE):Promise<T>{const db=await open();try{return await new Promise<T>((resolve,reject)=>{const tx=db.transaction(store,mode);const req=action(tx.objectStore(store));tx.oncomplete=()=>resolve(req.result);tx.onabort=()=>reject(tx.error??req.error??Error("Transakce zrušena"));tx.onerror=()=>reject(tx.error??req.error);});}finally{db.close();}}
export async function importPackage(file:Blob):Promise<StoredPackage>{if(file.size>50*1024**2)throw Error("Balíček překračuje limit");const bytes=new Uint8Array(await file.arrayBuffer());const {manifest}=await decodeFitkoV2(bytes);const item:StoredPackage={id:crypto.randomUUID(),manifest,archive:new Blob([bytes],{type:"application/zip"}),importedAt:Date.now()};await run("readwrite",s=>s.add(item));return item;}
export const listPackages=()=>run<StoredPackage[]>("readonly",s=>s.getAll());
export const getPackage=(id:string)=>run<StoredPackage|undefined>("readonly",s=>s.get(id));
export const removePackage=(id:string)=>run("readwrite",s=>s.delete(id));
export async function updatePackage(id:string,manifest:Manifest,media?:Map<string,Uint8Array>){const old=await getPackage(id);if(!old)throw Error("Plán nenalezen");if(manifest.revision!==old.manifest.revision)throw Error("Plán byl mezitím změněn; otevři editor znovu.");const entries=media??(await decodeFitkoV2(new Uint8Array(await old.archive.arrayBuffer()))).entries;const next={...manifest,packageId:old.manifest.packageId,revision:old.manifest.revision+1};const bytes=await encodeFitkoV2(next,entries);const item={...old,manifest:next,archive:new Blob([bytes],{type:"application/zip"})};await run("readwrite",s=>s.put(item));return item;}
export async function exportPackage(id:string){const p=await getPackage(id);if(!p)throw Error("Plán nenalezen");return new File([p.archive],p.manifest.plan.name.replace(/[^\p{L}\p{N} -]/gu,"_")+".fitko",{type:"application/zip"});}

export type PortableRun={id:string;packageId:string;variantId:string;manifest:Manifest;archive:Blob;createdAt:number;index:number;remaining:number;deadline?:number;results:Record<string,unknown>;reps:string;weight:string;feedback:Record<string,string|number|boolean>;finishedAt?:number};
export const listRuns=()=>run<PortableRun[]>("readonly",s=>s.getAll(),"runs");
export const saveRun=(item:PortableRun)=>run("readwrite",s=>s.put(item),"runs");
export const deleteRun=(id:string)=>run("readwrite",s=>s.delete(id),"runs");
export async function beginRun(p:StoredPackage,variantId:string):Promise<PortableRun>{
 const item:PortableRun={id:"active",packageId:p.id,variantId,manifest:structuredClone(p.manifest),archive:p.archive,createdAt:Date.now(),index:-1,remaining:0,results:{},reps:"",weight:"",feedback:{}};
 await run("readwrite",s=>s.add(item),"runs");return item;
}
export async function activeRun(){return run<PortableRun|undefined>("readonly",s=>s.get("active"),"runs");}
export async function finishRun(item:PortableRun){const db=await open();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction("runs","readwrite"),s=tx.objectStore("runs");s.add({...item,id:crypto.randomUUID(),finishedAt:Date.now(),deadline:undefined});s.delete("active");tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error??Error("Uložení selhalo"));tx.onerror=()=>reject(tx.error);});}finally{db.close();}}
