import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import librarySchema from "../../public/spec/openset/1.2/exercise-library.schema.json" with {type:"json"};
import prescriptionSchema from "../../public/spec/openset/1.2/openset.schema.json" with {type:"json"};
import executionSchema from "../../public/spec/openset/1.2/workout-execution.schema.json" with {type:"json"};
import workoutLibrarySchema from "../../public/spec/openset/1.2/workout-library.schema.json" with {type:"json"};
import vocabulary from "../../public/spec/openset/1.2/dimensions.json" with {type:"json"};
import type {BaseExercise} from "./fitplus.ts";

type Document=Record<string,any>;
export type ExerciseLibrary={openset_version:string;type:"exercise_library";id:string;name:string|Record<string,string>;version:string;provider:string;license:string;exercises:BaseExercise[]};
// Upstream WorkoutDocument uses allOf(Workout, envelope), but Workout closes
// additionalProperties, rejecting openset_version/type on every standalone workout.
// Merge the two property sets ONLY in the validation copy. Stored OpenSet data
// and the publicly pinned upstream schema remain unchanged.
export function compatiblePrescriptionSchema(){
 const schema=structuredClone(prescriptionSchema) as Document;
 const base=schema.$defs.Workout,root=schema.$defs.WorkoutDocument.allOf[1];
 schema.$defs.WorkoutDocument={...base,properties:{...base.properties,...root.properties},required:[...new Set([...base.required,...root.required])]};
 return schema;
}
const ajv=new Ajv2020({strict:false,allErrors:false,validateFormats:true});addFormats(ajv);
const validators=new Map([["exercise_library",ajv.compile(librarySchema)],["workout",ajv.compile(compatiblePrescriptionSchema())],["workout_execution",ajv.compile(executionSchema)],["workout_library",ajv.compile(workoutLibrarySchema)]]);
validators.set("program",validators.get("workout")!);
const bad=(why:string):never=>{throw Error("OpenSet: "+why);};
function inspect(x:unknown){
 const stack:[unknown,number][]=[[x,0]];let n=0;
 while(stack.length){const [v,d]=stack.pop()!;if(d>50||++n>500000)bad("Příliš složitý dokument");if(v!==null&&typeof v==="object")for(const [k,child] of Object.entries(v)){if(["__proto__","constructor","prototype"].includes(k))bad("Nepovolený klíč");stack.push([child,d+1]);}}
}
export function validateOpenSet(value:unknown):Document{
 inspect(value);if(!value||typeof value!=="object"||Array.isArray(value))return bad("Neplatný dokument");
 const doc=value as Document;if(!["1.0","1.1","1.2"].includes(doc.openset_version))return bad("Nepodporovaná verze");
 const validator=validators.get(doc.type);if(!validator)return bad("Nepodporovaný typ");
 if(!validator(doc))return bad(ajv.errorsText(validator.errors));
 if(doc.type==="exercise_library"){
  const ids=new Set<string>();for(const ex of doc.exercises){if(ids.has(ex.id))return bad("Duplicitní cvik "+ex.id);ids.add(ex.id);}
  for(const ex of doc.exercises)for(const k of ["progressions","regressions","variations"])for(const id of ex[k]??[])if(!ids.has(id))return bad("Neznámá varianta "+id);
 }
 if(doc.type==="workout"||doc.type==="program"||doc.type==="workout_library"){
  const workouts:Document[]=doc.type==="workout"?[doc]:doc.type==="program"?doc.phases.flatMap((p:Document)=>p.workouts):doc.workouts;
  if(doc.type==="workout_library"&&new Set(workouts.map(w=>w.id)).size!==workouts.length)return bad("Duplicitní ID tréninku v knihovně");
  for(const w of workouts)for(const block of w.blocks)for(const series of block.series)for(const ex of series.exercises)for(const set of ex.sets){
   if(set.app_fitko_record_load!==undefined&&(!["total","per_hand"].includes(set.app_fitko_record_load)||set.dimensions.includes("load")))return bad("Neplatný režim nepředepsané zátěže");
   const dims=new Set(set.dimensions);for(const d of dims)if(typeof d!=="string"||!Object.hasOwn(set,d))return bad("Chybí předepsaná dimenze "+String(d));
   for(const [a,b] of vocabulary.dimension_conflicts)if(dims.has(a)&&dims.has(b))return bad("Konflikt dimenzí "+a+" a "+b);
   for(const [d,rule] of Object.entries(vocabulary.dimensions)){
    if(!Object.hasOwn(set,d))continue;
    if(d!=="rest_after"&&!dims.has(d))return bad("Nedeklarovaná dimenze "+d);
    const v=set[d];if(v.type==="range"&&v.min>v.max)return bad("Obrácený rozsah "+d);
    if(!(rule.allowedTypes as string[]).includes(v.type))return bad("Nepodporovaný typ hodnoty "+d);
   }
  }
 }
 return doc;
}
export function validateLibrary(value:unknown):ExerciseLibrary{
 const d=validateOpenSet(value);if(d.type!=="exercise_library")return bad("Nejde o knihovnu cviků");return d as ExerciseLibrary;
}
export function resolveExerciseReferences(workout:Document,library:ExerciseLibrary):BaseExercise[]{
 if(workout.type!=="workout")return bad("Očekáván samostatný workout");
 if(workout.library?.id&&workout.library.id!==library.id||workout.library?.version&&workout.library.version!==library.version)return bad("Nekompatibilní knihovna");
 const index=new Map(library.exercises.map(e=>[e.id,e]));
 return workout.blocks.flatMap((b:Document)=>b.series.flatMap((s:Document)=>s.exercises.map((e:Document)=>{if(!e.exercise_id)return bad("Cvik pojmenovaný pouze textem je nutné nejprve přiřadit ke knihovně");const ex=index.get(e.exercise_id);if(!ex)return bad("Neznámý cvik "+e.exercise_id);return ex;})));
}
