import {localeValue} from "./localeValue.ts";
import {contentLabel} from "./contentLabels.ts";
import {exerciseIdentity,type BaseExercise,type LocalizedText} from "./fitplus.ts";
import {moduleLocale} from "./plusModules.ts";
import type {Catalog,exercisePlus} from "./opensetCatalog.ts";

export type Preference="auto"|"cs"|"en";
export const preferenceKey="fitko-content-language";
export function preference(value:string|null):Preference{
 return value==="cs"||value==="en"?value:"auto";
}
export function contentLanguage(choice:Preference,languages:readonly string[]){
 if(choice!=="auto")return choice;
 for(const tag of languages){
  const primary=tag.toLowerCase().split("-")[0];
  if(primary==="cs"||primary==="en")return primary;
 }
 return "en";
}
export function localized(text:LocalizedText|undefined,language="cs"){
 if(typeof text==="string")return text;
 return text?localeValue(text,language)??"":"";
}
const normalize=(s:string)=>s.toLowerCase().normalize("NFD").replace(/\p{Mark}/gu,"").trim();
const values=(text:LocalizedText|undefined)=>typeof text==="string"?[text]:Object.values(text??{});
const aliases=(ex:BaseExercise)=>Array.isArray(ex.aliases)?ex.aliases:Object.values(ex.aliases??{}).flat();

// A view only. Never merge translations into stored definitions, exports or fingerprints.
export function exerciseContent(language:"cs"|"en",catalog?:Catalog,plus?:ReturnType<typeof exercisePlus>){
 const byId=new Map(catalog?.library.exercises.map(e=>[e.id,e]));
 function compatible(ex:BaseExercise){
  const current=byId.get(ex.id);
  return current&&(current===ex||exerciseIdentity(current)===exerciseIdentity(ex))?current:undefined;
 }
 function nameText(ex:BaseExercise){
  const current=compatible(ex);
  if(current&&current!==ex){
   const english=localized(current.name,"en");
   const oldName=catalog?.index.legacyNames?.[ex.id];
   // A private rename must win even if it is the only language available.
   const stored=ex.name;
   const original=typeof stored==="string"?stored===english:
    stored.en===english&&Object.keys(stored).every(k=>k==="en"||k==="cs"&&stored.cs===oldName);
   if(original)return current.name;
  }
  return ex.name;
 }
 function descriptionText(ex:BaseExercise){
  const current=compatible(ex);
  const own=ex.description;
  const sourceOnly=typeof own==="string"||Object.keys(own??{}).every(k=>k==="en");
  return current&&sourceOnly?current.description:own;
 }
 function translation(ex:BaseExercise,libraryId?:string){
  return libraryId?plus?.(libraryId,ex).sources.language?.manifest:undefined;
 }
 function translated(ex:BaseExercise,text:LocalizedText|undefined,field:"name"|"description",libraryId?:string){
  const manifest=translation(ex,libraryId);
  if(manifest){
   const requested=(tag:string)=>tag.toLowerCase().split("-")[0]===language;
   const exact=Object.fromEntries(Object.entries(manifest.locales).filter(([tag])=>requested(tag)));
   const translated=moduleLocale({...manifest,locales:exact},"language",language)?.translation?.[field];
   if(translated)return translated;
   if(!text||typeof text==="string"||!Object.keys(text).some(requested)){
    const fallback=moduleLocale(manifest,"language",language)?.translation?.[field];
    if(fallback)return fallback;
   }
  }
  return localized(text,language);
 }
 function name(ex:BaseExercise,libraryId?:string){
  return translated(ex,nameText(ex),"name",libraryId)||ex.id;
 }
 function description(ex:BaseExercise,libraryId?:string){
  const text=translated(ex,descriptionText(ex),"description",libraryId);
  return text.trim()?text:language==="cs"?"Základní návod není k dispozici.":"Base instructions are unavailable.";
 }
 function searchText(ex:BaseExercise,libraryId?:string){
  const current=compatible(ex);
  const codes=[...(ex.equipment??[]),...(ex.target_muscles??[])];
  const terms=[ex.id,...values(ex.name),...aliases(ex),...codes,...codes.map(k=>contentLabel(k,"cs")),...codes.map(k=>contentLabel(k,"en"))];
  if(current){
   terms.push(catalog?.index.legacyNames?.[ex.id]??"");
   if(current!==ex)terms.push(...values(current.name),...aliases(current));
  }
  const manifest=translation(ex,libraryId);
  for(const entry of Object.values(manifest?.locales??{}))if(entry.translation)terms.push(entry.translation.name,...entry.translation.aliases??[]);
  return normalize(terms.join(" "));
 }
 function matching(query:string,libraryId?:string){
  const words=normalize(query).split(/\s+/);
  return (ex:BaseExercise)=>{
   if(!words[0])return true;
   const text=searchText(ex,libraryId);
   return words.every(w=>text.includes(w));
  };
 }
 return {language,name,description,matching,searchText,label:(value:string)=>contentLabel(value,language)};
}
