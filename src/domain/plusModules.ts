import {exerciseIdentity,plusCompatible,type BaseExercise,type FitPlus,type PlusLocale} from "./fitplus.ts";
import {localeValue} from "./localeValue.ts";
import type {ExerciseLibrary} from "./opensetValidation.ts";
import type {StoredPlus,PlusSelection} from "./opensetStore.ts";

export const moduleKeys=["language","technique","media"] as const;
export type PlusModule=typeof moduleKeys[number];
export const moduleLabels={
 cs:{language:"Jazykové mutace",technique:"Technika",media:"Multimédia"},
 en:{language:"Language",technique:"Technique",media:"Media"},
};

export function containsModule(c:PlusLocale,key:PlusModule):boolean{
 switch(key){
  case "language":return !!c.translation;
  case "technique":return !!(c.setup||c.breathing||c.checkpoints?.length||c.safety?.length||
   c.phases?.some(p=>p.instruction)||c.details?.some(p=>p.instruction)||c.mistakes?.some(m=>m.mistake)||c.muscles?.length);
  case "media":return !!(c.illustrations?.length||c.phases?.some(p=>p.media)||
   c.details?.some(p=>p.media)||c.mistakes?.some(m=>m.illustration||m.comparison));
 }
}
export function packageModules(manifest:FitPlus){
 return moduleKeys.filter(key=>Object.values(manifest.locales).some(c=>containsModule(c,key)));
}
export function moduleLocale(manifest:FitPlus,key:PlusModule,language:string){
 return localeValue(Object.fromEntries(Object.entries(manifest.locales).filter(([,c])=>containsModule(c,key))),language);
}
export function hasTranslations(ex:BaseExercise){
 return [ex.name,ex.description,ex.aliases].some(field=>{
  if(!field||typeof field==="string"||Array.isArray(field))return false;
  const languages=Object.entries(field).filter(([,value])=>
   typeof value==="string"?value.trim():value.some((s:string)=>s.trim()));
  return new Set(languages.map(([tag])=>tag.toLowerCase())).size>1;
 });
}
export function selectionId(libraryId:string,exerciseId:string,key?:PlusModule){
 return JSON.stringify(key?[libraryId,exerciseId,key]:[libraryId,exerciseId]);
}

export function selectedModules(manifest:FitPlus,id:string){
 const {libraryId,exerciseId}=manifest.target;
 const all=packageModules(manifest);
 return id===selectionId(libraryId,exerciseId)?all:all.filter(k=>selectionId(libraryId,exerciseId,k)===id);
}

export type LocalSource=Pick<StoredPlus,"manifest"|"id">;
export type ActiveModules=Map<string,Map<string,LocalSource>>;
export async function activeModules(selections:PlusSelection[],packages:LocalSource[],libraries:ExerciseLibrary[]){
 const byId=new Map(packages.map(p=>[p.id,p]));
 const result:ActiveModules=new Map();
 // An explicit module choice takes precedence over a legacy package selection.
 const ordered=[...selections].sort((a,b)=>a.id.length-b.id.length);
 const matches=await Promise.all(ordered.map(async entry=>{
  const item=byId.get(entry.packageId);
  if(!item)return undefined;
  const {libraryId,exerciseId}=item.manifest.target;
  const keys=selectedModules(item.manifest,entry.id);
  if(!keys.length)return undefined;
  for(const lib of libraries){
   if(lib.id!==libraryId)continue;
   const ex=lib.exercises.find(e=>e.id===exerciseId);
   if(ex&&await plusCompatible(item.manifest,lib.id,ex))return {item,keys,identity:exerciseIdentity(ex)};
  }
 }));
  for(const match of matches){
   if(!match)continue;
   const {item,keys,identity}=match;
   const {libraryId,exerciseId}=item.manifest.target;
   for(const key of keys){
    const id=selectionId(libraryId,exerciseId,key);
    const byMovement=result.get(id)??new Map<string,LocalSource>();
    byMovement.set(identity,item);
    result.set(id,byMovement);
   }
  }
 return result;
}

export function localSource(active:ActiveModules,libraryId:string,ex:BaseExercise,key:PlusModule){
 return active.get(selectionId(libraryId,ex.id,key))?.get(exerciseIdentity(ex));
}
