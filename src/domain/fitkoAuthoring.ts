import {encodeFitkoV2,decodeFitkoV2,type Manifest} from "./fitkoV2.ts";
import {makeMediaAsset} from "./fitkoMedia.ts";

export type ExerciseDocument={format:"fitko-exercise",version:"1.0.0",locale:string,revision:number,exercise:Manifest,equipment:Manifest[],media:{asset:Manifest;base64:string}[],extensions?:Manifest};
export type CatalogReference={id:string,catalogId:string};
export type StoredExercise={id:string;importedAt:number;document:ExerciseDocument};
const validationIcon=()=>Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII="),c=>c.charCodeAt(0));
export type AuthoringPlan={format:"fitko-authoring-plan",version:"1.0.0",locale:string,plan:Manifest,exercises:({id:string;catalogId:string}|{id:string;localId:string}|{id:string;definition:ExerciseDocument})[]};
const MiB=1024**2;
const fail=(message:string):never=>{throw Error("FITKO AI: "+message);};
const id=(x:unknown):x is string=>typeof x==="string"&&/^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/.test(x);
const object=(x:unknown):x is Manifest=>x!==null&&typeof x==="object"&&!Array.isArray(x);
const exact=(x:unknown,keys:string[]):x is Manifest=>object(x)&&Object.keys(x).every(k=>keys.includes(k));
function inspect(value:unknown){
 const stack:[unknown,number][]=[[value,0]];let n=0;
 while(stack.length){const [x,d]=stack.pop()!;if(++n>150000||d>40)fail("Příliš složitý dokument");if(x!==null&&typeof x==="object")for(const [k,v] of Object.entries(x)){if(["__proto__","constructor","prototype"].includes(k))fail("Nepovolený klíč");stack.push([v,d+1]);}}
}
export function parseAuthoring(raw:string):unknown{if(raw.length>70*MiB)fail("Příliš velký dokument");const x:unknown=JSON.parse(raw);inspect(x);return x;}
function base64(bytes:Uint8Array){let out="";for(let i=0;i<bytes.length;i+=24576)out+=btoa(String.fromCharCode(...bytes.subarray(i,i+24576)));return out;}
function unbase64(s:unknown){if(typeof s!=="string"||!s.length||s.length>40*MiB||s.length%4||!/^[A-Za-z0-9+/]*={0,2}$/.test(s))return fail("Neplatná média base64");const result=new Uint8Array(s.length/4*3-(s.endsWith("==")?2:s.endsWith("=")?1:0));let pos=0;for(let i=0;i<s.length;i+=32768){const raw=atob(s.slice(i,i+32768));for(let j=0;j<raw.length;j++)result[pos++]=raw.charCodeAt(j);}return result;}
function checkHeader(x:Manifest,format:string){if(x.format!==format||x.version!=="1.0.0"||typeof x.locale!=="string"||!/^[A-Za-z]{2,8}(-[A-Za-z0-9]{1,8})*$/.test(x.locale))fail("Neznámý formát, verze nebo jazyk");}
function manifest(locale:string,plan:Manifest,icon:Manifest):Manifest{return {format:"fitko-package",version:"2.0.0",packageId:crypto.randomUUID(),revision:1,locale,requiredFeatures:[],optionalFeatures:[],plan:{...plan,iconAssetId:icon.id,equipment:[]},exercises:[],assets:[icon]};}
function features(blocks:Manifest[],out:Set<string>){for(const b of blocks){if(!object(b)||typeof b.type!=="string")fail("Neplatný blok");out.add(b.type);if(b.type==="repeat"){if(!Array.isArray(b.blocks))fail("Neplatné opakování");features(b.blocks,out);}}}
function validateExtensionShape(x:unknown){if(x===undefined)return;if(!exact(x,["cz.fitko.visual","cz.fitko.legacy"]))fail("Nepodporované rozšíření cviku");const e=x as Manifest;if(e["cz.fitko.legacy"]!==undefined&&!exact(e["cz.fitko.legacy"],["unpairedErrors"]))fail("Nepovolená historická data");}
async function resolveExercise(value:unknown,iconBytes:Uint8Array){
 inspect(value);
 if(!exact(value,["format","version","locale","revision","exercise","equipment","media","extensions"]))return fail("Neplatný dokument cviku");
 checkHeader(value,"fitko-exercise");if(!Number.isSafeInteger(value.revision)||value.revision<1||value.revision>2147483647||!object(value.exercise)||!Array.isArray(value.equipment)||value.equipment.length>100||!Array.isArray(value.media)||value.media.length>498)return fail("Neplatná struktura cviku");
 validateExtensionShape(value.extensions);
 const icon=await makeMediaAsset(iconBytes,"image/png","icon","FITKO");
 const m=manifest(value.locale,{id:"validation",name:"Validation",sport:"general",category:"general",scheduleMode:"one-off",description:"",goals:[],safetyNotes:[],variants:[{id:"v",name:"Validation",blocks:[{id:"b",type:"manual",title:"Validation",phase:"work",exerciseId:value.exercise.id}]}]},icon);
 m.requiredFeatures=["manual"];m.exercises=[value.exercise];m.plan.equipment=value.equipment;
 if(value.extensions!==undefined)m.extensions=value.extensions;const media=new Map<string,Uint8Array>([[icon.path,iconBytes]]);let total=iconBytes.length;
 for(const entry of value.media){if(!exact(entry,["asset","base64"])||!object(entry.asset)||entry.asset.role!=="technique")return fail("Neplatná položka média");const bytes=unbase64(entry.base64);total+=bytes.length;if(total>48*MiB||media.has(entry.asset.path))return fail("Příliš velká nebo duplicitní média");m.assets.push(entry.asset);media.set(entry.asset.path,bytes);}
 await encodeFitkoV2(m,media);
 return {document:value as ExerciseDocument,media};
}
export async function validateExerciseDocument(value:unknown,iconBytes:Uint8Array=validationIcon()){return (await resolveExercise(value,iconBytes)).document;}
export async function exerciseFromPackage(archive:Blob,exerciseId:string):Promise<ExerciseDocument>{
 const {manifest:m,entries}=await decodeFitkoV2(new Uint8Array(await archive.arrayBuffer()));
 const exercise=m.exercises.find((e:Manifest)=>e.id===exerciseId);if(!exercise)return fail("Cvik nenalezen");
 const visual=m.extensions?.["cz.fitko.visual"];const visuals=visual?.version==="1.0.0"?visual.items.filter((x:Manifest)=>x.exerciseId===exerciseId):[];
 const errors=(m.extensions?.["cz.fitko.legacy"]?.unpairedErrors??[]).filter((x:Manifest)=>x.exerciseId===exerciseId);
 const assetIds=new Set([...exercise.technique,...visuals,...errors].map((x:Manifest)=>x.assetId));
 return {format:"fitko-exercise",version:"1.0.0",locale:m.locale,revision:1,exercise:structuredClone(exercise),equipment:m.plan.equipment.filter((e:Manifest)=>exercise.equipment.includes(e.id)),media:m.assets.filter((a:Manifest)=>assetIds.has(a.id)).map((asset:Manifest)=>({asset,base64:base64(entries.get(asset.path)!)})),...(visuals.length||errors.length?{extensions:{...(visuals.length?{"cz.fitko.visual":{version:"1.0.0",items:visuals}}:{}),...(errors.length?{"cz.fitko.legacy":{unpairedErrors:errors}}:{})}}:{})};
}
export async function compileAuthoringPlan(value:unknown,resolveCatalog:(catalogId:string)=>Promise<ExerciseDocument>,iconBytes:Uint8Array,resolveLocal?:(localId:string)=>Promise<ExerciseDocument>){
 inspect(value);
 if(!exact(value,["format","version","locale","plan","exercises"]))return fail("Neplatný dokument plánu");
 checkHeader(value,"fitko-authoring-plan");if(!object(value.plan)||Object.hasOwn(value.plan,"equipment")||Object.hasOwn(value.plan,"iconAssetId")||!Array.isArray(value.exercises)||value.exercises.length>100)return fail("Neplatná struktura plánu");
 const icon=await makeMediaAsset(iconBytes,"image/png","icon","FITKO");const m=manifest(value.locale,structuredClone(value.plan),icon),media=new Map<string,Uint8Array>([[icon.path,iconBytes]]);
 const seen=new Set<string>(),visuals:Manifest[]=[],errors:Manifest[]=[];let total=iconBytes.length;
 for(const ref of value.exercises){
 if(!exact(ref,["id","catalogId","localId","definition"])||!id(ref.id)||seen.has(ref.id)||["catalogId","localId","definition"].filter(k=>Object.hasOwn(ref,k)).length!==1)return fail("Neplatný nebo duplicitní odkaz na cvik");seen.add(ref.id);
 if(Object.hasOwn(ref,"catalogId")&&!id(ref.catalogId))return fail("Neplatné katalogové ID");
 if(Object.hasOwn(ref,"localId")&&(!id(ref.localId)||!resolveLocal))return fail("Neplatný lokální odkaz");
 const source=Object.hasOwn(ref,"catalogId")?await resolveCatalog(ref.catalogId):Object.hasOwn(ref,"localId")?await resolveLocal!(ref.localId):ref.definition;
 const resolved=await resolveExercise(source,iconBytes),doc=resolved.document,ex=structuredClone(doc.exercise),eq=new Map<string,string>(),assets=new Map<string,string>();
 for(const e of doc.equipment){const next=crypto.randomUUID();eq.set(e.id,next);m.plan.equipment.push({...e,id:next});}
 for(const {asset} of doc.media){const bytes=resolved.media.get(asset.path)!;total+=bytes.length;if(total>48*MiB||m.assets.length>=499)return fail("Příliš velký trénink");const next=crypto.randomUUID(),path="assets/"+next+"."+asset.path.split(".").at(-1);assets.set(asset.id,next);m.assets.push({...asset,id:next,path});media.set(path,bytes);}
 ex.id=ref.id;ex.equipment=ex.equipment.map((x:string)=>eq.get(x));ex.technique=ex.technique.map((t:Manifest)=>({...t,assetId:assets.get(t.assetId)}));m.exercises.push(ex);
 for(const x of doc.extensions?.["cz.fitko.visual"]?.items??[])visuals.push({...x,exerciseId:ref.id,assetId:assets.get(x.assetId)});
 for(const x of doc.extensions?.["cz.fitko.legacy"]?.unpairedErrors??[])errors.push({...x,exerciseId:ref.id,assetId:assets.get(x.assetId)});
 }
 if(visuals.length||errors.length)m.extensions={...(visuals.length?{"cz.fitko.visual":{version:"1.0.0",items:visuals}}:{}),...(errors.length?{"cz.fitko.legacy":{unpairedErrors:errors}}:{})};
 if(!Array.isArray(m.plan.variants))return fail("Chybí varianty");const used=new Set<string>();for(const v of m.plan.variants){if(!object(v)||!Array.isArray(v.blocks))return fail("Chybí bloky");features(v.blocks,used);}m.requiredFeatures=[...used];
 return new Blob([Uint8Array.from(await encodeFitkoV2(m,media))],{type:"application/zip"});
}
