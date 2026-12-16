import {createContext,useContext,useEffect,useMemo,useState,type ReactNode} from "react";
import {contentLanguage,exerciseContent,preference,preferenceKey,type Preference} from "../domain/contentLanguage";
import {exercisePlus,loadCatalog,loadLegacyCatalog,type Catalog} from "../domain/opensetCatalog";

import {activeModules,type ActiveModules} from "../domain/plusModules";
import {listOpenSetLibraries,listSelectedPlus} from "../domain/opensetStore";

function read():Preference{
 try{return preference(localStorage.getItem(preferenceKey));}catch{return "auto";}
}
type Context={choice:Preference;change:(value:string)=>boolean;content:ReturnType<typeof exerciseContent>;plus:ReturnType<typeof exercisePlus>};
const Language=createContext<Context|null>(null);
export function useLanguage(){
 const context=useContext(Language);
 if(!context)throw Error("Missing ContentLanguageProvider");
 return context;
}
export function ContentLanguageProvider({children}:{children:ReactNode}){
 const [choice,setChoice]=useState(read);
 const [languages,setLanguages]=useState(()=>navigator.languages);
 const [catalog,setCatalog]=useState<Catalog>();
 const [active,setActive]=useState<ActiveModules>(()=>new Map());
 useEffect(()=>{
  let alive=true;
  // History can still display its own snapshot when the catalog is unavailable.
  void loadCatalog().then(c=>{if(alive)setCatalog(c);}).catch(()=>{});
  const device=()=>setLanguages(navigator.languages);
  const storage=(event:StorageEvent)=>{if(!event.key||event.key===preferenceKey)setChoice(read());};
  window.addEventListener("languagechange",device);
  window.addEventListener("storage",storage);
  return ()=>{alive=false;window.removeEventListener("languagechange",device);window.removeEventListener("storage",storage);};
 },[]);
 useEffect(()=>{
  let alive=true,sequence=0;
  async function refresh(){
   const current=++sequence;
   const {selections,packages}=await listSelectedPlus();
   let updated:ActiveModules=new Map();
   if(packages.length){
    const libraries=await listOpenSetLibraries();
    if(catalog)libraries.push(catalog.library);
    if(packages.some(p=>p.manifest.target.libraryId==="fitko-catalog"&&p.manifest.target.libraryVersion==="0.2.0")){
     const legacy=await loadLegacyCatalog().catch(()=>undefined);
     if(legacy)libraries.push(legacy);
    }
    updated=await activeModules(selections,packages,libraries);
   }
   if(alive&&current===sequence)setActive(updated);
  }
  const run=()=>void refresh().catch(()=>{});
  run();
  window.addEventListener("fitko-plus-changed",run);
  return ()=>{alive=false;window.removeEventListener("fitko-plus-changed",run);};
 },[catalog]);
 function change(value:string){
  const next=preference(value);
  setChoice(next);
  try{localStorage.setItem(preferenceKey,next);return true;}catch{return false;}
 }
 const language=contentLanguage(choice,languages);
 const plus=useMemo(()=>exercisePlus(active,catalog),[active,catalog]);
 const content=useMemo(()=>exerciseContent(language,catalog,plus),[language,catalog,plus]);
 return <Language.Provider value={{choice,change,content,plus}}>{children}</Language.Provider>;
}
