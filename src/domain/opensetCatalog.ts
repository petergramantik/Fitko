import {validateLibrary,type ExerciseLibrary} from "./opensetValidation.ts";
import {decodeFitPlus,plusCompatible,exerciseIdentity,type FitPlus,type BaseExercise} from "./fitplus.ts";
import {getLocalPlus} from "./opensetStore.ts";
import {hasTranslations,localSource,moduleKeys,type ActiveModules,type PlusModule,type LocalSource} from "./plusModules.ts";
export type PlusEntry={path:string;revision:number;review:string;locale:string;legacyId?:string;fingerprint?:string;modules?:PlusModule[]};
export type CatalogIndex={provenance:{exercises:Record<string,{provider:string;sourceId:string;license:string}>};plus:Record<string,PlusEntry>;legacyNames?:Record<string,string>;languages?:string[];fingerprints?:Record<string,string>};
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

// A copied exercise inherits each missing local module only for the same ID and movement.
export function exercisePlus(active:ActiveModules,catalog?:Catalog){
 const canonical=new Map(catalog?.library.exercises.map(ex=>[ex.id,ex]));
 const languages=new Set(catalog?.index.languages);
 return (libraryId:string,exercise:BaseExercise)=>{
  const original=canonical.get(exercise.id);
  const compatible=original&&(original===exercise||exerciseIdentity(original)===exerciseIdentity(exercise));
  const sources:Partial<Record<PlusModule,LocalSource>>={};
  for(const key of moduleKeys){
   const local=localSource(active,libraryId,exercise,key)??
    (compatible&&catalog&&libraryId!==catalog.library.id?localSource(active,catalog.library.id,original,key):undefined);
   if(local)sources[key]=local;
  }
  const builtIn=compatible&&catalog&&Object.hasOwn(catalog.index.plus,exercise.id)?catalog.index.plus[exercise.id]:undefined;
  const modules=moduleKeys.filter(key=>sources[key]||(key==="language"?
   compatible&&languages.has(exercise.id)||exercise!==original&&libraryId!==catalog?.library.id&&hasTranslations(exercise):
   builtIn?.modules?.includes(key)));
  return {sources,modules,builtIn,catalog:compatible?catalog:undefined,original:compatible?original:undefined};
 };
}

export async function loadPlusMedia(source:LocalSource){
 const item=await getLocalPlus(source.id);
 if(!item||JSON.stringify(item.manifest)!==JSON.stringify(source.manifest))throw Error("Plus balíček není dostupný");
 return decodeFitPlus(item.bytes);
}

export async function loadLegacyCatalog(){
 const library=validateLibrary(await json("spec/catalog-0.2.0.json"));
 if(library.id!=="fitko-catalog"||library.version!=="0.2.0")throw Error("Chybná verze historického katalogu");
 return library;
}

// A standalone export may refer to the previous built-in version even on a fresh device.
export async function importLibraries(doc:Record<string,any>,libraries:ExerciseLibrary[]){
 const workouts=doc.type==="program"?doc.phases.flatMap((p:Record<string,any>)=>p.workouts):doc.workouts??[doc];
 const legacy=(l?:{id?:string;version?:string})=>l?.id==="fitko-catalog"&&l.version==="0.2.0";
 if(libraries.some(legacy)||!workouts.some((w:Record<string,any>)=>legacy(w.library)))return libraries;
 const old=await loadLegacyCatalog();
 return [...libraries,old];
}
