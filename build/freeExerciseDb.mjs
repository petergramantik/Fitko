// Deterministic conversion of the pinned, public-domain Free Exercise DB text data.
export function fromFreeExerciseDb(rows) {
 const ids=new Set();
 const token=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_+|_+$/g,"");
 return rows.map(e=>{
  const id="fedb_"+token(e.id);
  if(ids.has(id)||!e.id||!e.name||!Array.isArray(e.instructions)||!Array.isArray(e.primaryMuscles)||!Array.isArray(e.secondaryMuscles))throw Error("Invalid or colliding source ID: "+e.id);
  ids.add(id);
  const loaded=["barbell","dumbbell","kettlebells","cable","machine","e-z curl bar","medicine ball"].includes(e.equipment);
  const common_dimensions=e.category==="cardio"?[["duration"],["distance","duration"]]:e.category==="stretching"?[["duration"],["reps"]]:loaded?[["reps","load"],["reps"]]:[["reps"]];
  return {exercise:{id,name:{en:e.name},description:{en:e.instructions.join("\n")},...(e.equipment&&e.equipment!=="body only"?{equipment:[token(e.equipment)]}:{}),target_muscles:e.primaryMuscles.map(token),synergist_muscles:e.secondaryMuscles.map(token),...(["beginner","intermediate","advanced"].includes(e.level)?{level:e.level}:{}),...(["compound","isolation"].includes(e.mechanic)?{mechanic:e.mechanic}:{}),common_dimensions},source:{provider:"free-exercise-db",sourceId:e.id,license:"Unlicense",category:e.category,force:e.force}};
 });
}
