import type {BaseExercise} from "./fitplus.ts";
import {validateOpenSet,validateLibrary,type ExerciseLibrary} from "./opensetValidation.ts";
import {expandOpenSet} from "./opensetEngine.ts";
import {sha256} from "./mediaArchive.ts";
import {catalogText} from "./workoutCatalog.ts";
import type {StoredWorkout} from "./opensetStore.ts";
type Doc=Record<string,any>;
export type ShareItem={document:Doc;library:ExerciseLibrary};
export type WorkoutShare={format:"fitko-workouts";version:1;items:ShareItem[]};
const plain=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==="object"&&!Array.isArray(v);
const privateKeys=new Set(["date","app_fitko_daily_recommendation","app_fitko_auto","app_fitko_session_rpe","app_fitko_set_quality","calendarOccurrence","started_at","completed_at","set_executions","app_fitko_collection"]);
function cleanWorkout(doc:Doc){const d=structuredClone(doc);for(const k of privateKeys)delete d[k];return d;}
async function portableLibrary(doc:Doc,library:ExerciseLibrary):Promise<ExerciseLibrary>{
 const steps=expandOpenSet(doc,library),ids=new Set(steps.map(s=>s.exercise.id)),index=new Map(library.exercises.map(e=>[e.id,e]));
 const queue=[...ids];
 for(let i=0;i<queue.length;i++){const e=index.get(queue[i]) as Doc|undefined;if(!e)throw Error("Chybí cvik v knihovně");for(const key of ["variations","progressions","regressions"])for(const id of e[key]??[])if(!ids.has(id)){ids.add(id);queue.push(id);}}
 const exercises=library.exercises.filter(e=>ids.has(e.id));
 const hash=await sha256(new TextEncoder().encode(JSON.stringify({version:library.version,provider:library.provider,license:library.license,exercises})));
 return validateLibrary({openset_version:library.openset_version,type:"exercise_library",id:"fitko-share-"+hash.slice(0,40),name:"Sdílené cviky",version:"1.0.0",provider:library.provider,license:library.license,exercises});
}
export async function makeWorkoutShare(items:ShareItem[]):Promise<WorkoutShare>{
 if(!items.length||items.length>100)throw Error("Sdílení musí obsahovat 1 až 100 tréninků.");
 const result:ShareItem[]=[];
 for(const item of items){const document=cleanWorkout(item.document),library=await portableLibrary(document,item.library);document.library={id:library.id,version:library.version};validateOpenSet(document);expandOpenSet(document,library);result.push({document,library});}
 return {format:"fitko-workouts",version:1,items:result};
}
export function readWorkoutShare(raw:unknown):ShareItem[]|undefined{
 if(!plain(raw)||raw.format!=="fitko-workouts")return undefined;
 if(raw.version!==1||!Array.isArray(raw.items)||raw.items.length<1||raw.items.length>100||Object.keys(raw).some(k=>!["format","version","items"].includes(k)))throw Error("Nepodporovaný sdílený soubor Fitko.");
 return raw.items.map(item=>{if(!plain(item)||Object.keys(item).some(k=>!["document","library"].includes(k)))throw Error("Neplatná položka sdíleného souboru.");
 const doc=validateOpenSet(item.document);if(doc.type!=="workout")throw Error("Sdílený soubor smí obsahovat pouze tréninky.");
 const document=cleanWorkout(doc),library=validateLibrary(item.library);expandOpenSet(document,library);return {document,library};});
}
function canonical(value:unknown):unknown{if(Array.isArray(value))return value.map(canonical);if(plain(value))return Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])]));return value;}
 export function shareIdentity(doc:Doc,library?:ExerciseLibrary){const d=cleanWorkout(doc);delete d.library;const used=library?expandOpenSet(doc,library).map(s=>s.exercise):[];return JSON.stringify(canonical({document:d,used}));}
export function duplicateShareItems(items:ShareItem[],plans:StoredWorkout[],libraryFor:(p:StoredWorkout)=>ExerciseLibrary|undefined=()=>undefined){const existing=new Set(plans.flatMap(p=>{try{const lib=libraryFor(p);return lib?[shareIdentity(p.document,lib)]:[];}catch{return [];}}));return items.filter(item=>{const key=shareIdentity(item.document,item.library);if(existing.has(key))return false;existing.add(key);return true;});}
export function shareFile(bundle:WorkoutShare,title:string){const name=(title.normalize("NFC").replace(/[\\/:*?"<>|\u0000-\u001f]/g,"-").trim()||"trenink").slice(0,100);return new File([JSON.stringify(bundle,null,2)],name+".fitko.json",{type:"application/json"});}
export function saveShareFile(file:File){const url=URL.createObjectURL(file),a=document.createElement("a");a.href=url;a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
export function workoutShareText(items:ShareItem[],display?:(e:BaseExercise)=>string){
 return items.map(({document,library})=>{
 const steps=expandOpenSet(document,library),lines=[catalogText(document.name??document.id)];
 for(const [i,s] of steps.entries()){
 const values=s.prescription.dimensions.map((dim:string)=>{const v=s.prescription[dim];return dim+": "+(v.type==="range"?v.min+"–"+v.max:v.value??v.type)+(v.unit?" "+v.unit:"");}).join(", ");
 const rest=s.rest?" · pauza "+(s.rest.type==="range"?s.rest.min+"–"+s.rest.max:s.rest.value??s.rest.type)+" "+(s.rest.unit??""):"";
 lines.push((i+1)+". "+(display?.(s.exercise)??catalogText(s.exercise.name))+" — "+values+rest+(s.instruction?"\n"+s.instruction:""));
 }
 return lines.join("\n");
 }).join("\n\n");
}
