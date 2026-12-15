import {validateOpenSet,type ExerciseLibrary} from "./opensetValidation.ts";
import {expandOpenSet} from "./opensetEngine.ts";
type Doc=Record<string,any>;
export function chooseOpenSetLibrary(w:Doc,libs:ExerciseLibrary[],base:ExerciseLibrary){
 const id=w.library?.id??base.id,version=w.library?.version;
 const matches=libs.filter(l=>l.id===id&&(!version||l.version===version));
 if(!matches.length)throw Error("Nejprve importuj požadovanou knihovnu "+id);
 if(!version&&matches.length>1){const current=matches.find(l=>l.id===base.id&&l.version===base.version);if(current)return current;throw Error("Upřesni verzi knihovny v tréninku");}
 return matches[0];
}
function localized(value:unknown){if(typeof value==="string")return value;if(value&&typeof value==="object"){const v=value as Record<string,string>;return v.cs??v.en??Object.values(v)[0]??"";}return "";}
export function prepareOpenSetCollection(value:unknown,libs:ExerciseLibrary[],base:ExerciseLibrary){
 const source=validateOpenSet(value);
 if(!["workout","program","workout_library"].includes(source.type))throw Error("Očekáván OpenSet trénink, program nebo knihovna tréninků");
 const rows:{raw:Doc;phase?:Doc}[]=source.type==="workout"?[{raw:source}]:source.type==="program"?source.phases.flatMap((phase:Doc)=>phase.workouts.map((raw:Doc)=>({raw,phase}))):source.workouts.map((raw:Doc)=>({raw}));
 if(!rows.length||rows.length>100)throw Error("Kolekce musí obsahovat 1 až 100 tréninků");
 return rows.map(({raw,phase},index)=>{
  const document=structuredClone(raw);
  if(source.type!=="workout"){
   document.openset_version=source.openset_version;document.type="workout";
   if(source.type==="workout_library"){
    const description=document.description;delete document.description;
    document.name=localized(raw.name);
    document.app_fitko_collection={type:source.type,id:source.id,name:source.name,version:source.version,provider:source.provider,license:source.license,index,...(description!==undefined?{description}:{})};
   }else{
    document.app_fitko_collection={type:source.type,id:source.id??null,name:source.name,phase:phase?.name,phaseId:phase?.id??null,weekStart:phase?.week_start??null,weekEnd:phase?.week_end??null,goal:phase?.goal??null,index};
   }
   document.x_extensions=[...new Set([...(document.x_extensions??[]),"app_fitko"])];
  }
  const library=chooseOpenSetLibrary(document,libs,base);
  document.library={id:library.id,version:library.version};
  validateOpenSet(document);expandOpenSet(document,library);
  return {document,library};
 });
}
