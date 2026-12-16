import {validateLibrary,type ExerciseLibrary} from "./opensetValidation.ts";
import {decodeFitPlus,plusCompatible,exerciseFingerprint,type FitPlus,type BaseExercise} from "./fitplus.ts";
export type PlusEntry={path:string;revision:number;review:string;locale:string;legacyId?:string;fingerprint?:string};
export type CatalogIndex={provenance:{exercises:Record<string,{provider:string;sourceId:string;license:string}>};plus:Record<string,PlusEntry>;legacyNames?:Record<string,string>;fingerprints?:Record<string,string>};
export type Catalog={library:ExerciseLibrary;index:CatalogIndex};
export type LoadedPlus={manifest:FitPlus;entries:Map<string,Uint8Array>};
export {localized} from "./contentLanguage.ts";
const path=(relative:string)=>import.meta.env.BASE_URL+relative;
let pending:Promise<Catalog>|undefined;
async function json(relative:string){const response=await fetch(path(relative));if(!response.ok)throw Error("Katalog není dostupný: "+response.status);return response.json();}
export function loadCatalog(){return pending??=(async()=>{const [raw,index]=await Promise.all([json("spec/catalog.json"),json("spec/catalog-index.json")]);return {library:validateLibrary(raw),index:index as CatalogIndex};})().catch(error=>{pending=undefined;throw error;});}
export async function loadBuiltInPlus(catalog:Catalog,exercise:BaseExercise):Promise<LoadedPlus|undefined>{
 if(catalog.library.id!=="fitko-catalog"||!Object.hasOwn(catalog.index.plus,exercise.id))return undefined;
 const info=catalog.index.plus[exercise.id];
 if(info.path!=="spec/plus/"+exercise.id+".fitplus")throw Error("Neplatná cesta Plus");
 const r=await fetch(path(info.path));if(!r.ok)throw Error("Plus balíček není dostupný");
 const plus=await decodeFitPlus(new Uint8Array(await r.arrayBuffer()));
 if(!await plusCompatible(plus.manifest,catalog.library.id,exercise))return undefined;
 return plus;
}

/** A standard library may copy definitions from Fitko for a mixed workout.
 * Inheritance is safe only when the exact canonical ID and fingerprint match.
 * The private library remains authoritative and its own selected Plus wins.
 */
export async function loadExercisePlus(catalog:Catalog,exercise:BaseExercise):Promise<LoadedPlus|undefined>{
 const {selectedLocalPlus}=await import("./opensetStore.ts");
 const local=await selectedLocalPlus(catalog.library,exercise.id);
 if(local)return decodeFitPlus(local.bytes);
 if(catalog.library.id==="fitko-catalog")return loadBuiltInPlus(catalog,exercise);
 const base=await loadCatalog(),original=base.library.exercises.find(e=>e.id===exercise.id);
 if(!original||await exerciseFingerprint(original)!==await exerciseFingerprint(exercise))return undefined;
 const inherited=await selectedLocalPlus(base.library,original.id);
 if(inherited)return decodeFitPlus(inherited.bytes);
 return loadBuiltInPlus(base,original);
}

// A standalone export may refer to the previous built-in version even on a fresh device.
export async function importLibraries(doc:Record<string,any>,libraries:ExerciseLibrary[]){
 const workouts=doc.type==="program"?doc.phases.flatMap((p:Record<string,any>)=>p.workouts):doc.workouts??[doc];
 const legacy=(l?:{id?:string;version?:string})=>l?.id==="fitko-catalog"&&l.version==="0.2.0";
 if(libraries.some(legacy)||!workouts.some((w:Record<string,any>)=>legacy(w.library)))return libraries;
 const old=validateLibrary(await json("spec/catalog-0.2.0.json"));
 if(!legacy(old))throw Error("Chybná verze historického katalogu");
 return [...libraries,old];
}
