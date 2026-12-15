// Public Fitko Plus fingerprint algorithm v1. Works in Node.js 22+ and modern browsers.
export function canonicalExercise(ex){
 const sorted=x=>[...(x??[])].sort();
 const text=x=>typeof x==="string"?x:x?.en??x?.cs??(x?Object.keys(x).sort().map(k=>x[k])[0]:undefined);
 return JSON.stringify({id:ex.id,description:text(ex.description)??"",equipment:sorted(ex.equipment),category:ex.category??"",laterality:ex.laterality??"",mechanic:ex.mechanic??"",target_muscles:sorted(ex.target_muscles),synergist_muscles:sorted(ex.synergist_muscles),dimensions:ex.common_dimensions.map(x=>[...x].sort().join(",")).sort()});
}
export async function exerciseFingerprint(ex){
 const bytes=new TextEncoder().encode(canonicalExercise(ex));
 const hash=await crypto.subtle.digest("SHA-256",bytes);
 return Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,"0")).join("");
}
