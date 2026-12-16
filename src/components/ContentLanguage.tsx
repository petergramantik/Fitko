import {createContext,useContext,useEffect,useMemo,useState,type ReactNode} from "react";
import {contentLanguage,exerciseContent,preference,preferenceKey,type Preference} from "../domain/contentLanguage";
import {loadCatalog,type Catalog} from "../domain/opensetCatalog";

function read():Preference{
 try{return preference(localStorage.getItem(preferenceKey));}catch{return "auto";}
}
type Context={choice:Preference;change:(value:string)=>boolean;content:ReturnType<typeof exerciseContent>};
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
 function change(value:string){
  const next=preference(value);
  setChoice(next);
  try{localStorage.setItem(preferenceKey,next);return true;}catch{return false;}
 }
 const language=contentLanguage(choice,languages);
 const content=useMemo(()=>exerciseContent(language,catalog),[language,catalog]);
 return <Language.Provider value={{choice,change,content}}>{children}</Language.Provider>;
}
