import type {Occurrence} from "./calendar.ts";
import type {StoredWorkout} from "./opensetStore.ts";
import type {DailyCheckin} from "./data.ts";
import {addDays} from "./date.ts";
import {nearDive} from "../engine/diveSpacing.ts";

type Doc=Record<string,any>;
export type LoadArea="upper"|"lower"|"general";
export type VariantGroup={id:string;label:string;minutes:number;area:LoadArea};
export type GroupContext={checkin?:DailyCheckin;ill?:boolean;areas?:ReadonlySet<string>};
export type GroupRecommendation={groupId:string;recommendedWorkoutId:string;selectedWorkoutId:string;reason:string;date:string};
export type DailyGroup={id:string;label:string;options:StoredWorkout[];reason:string;minutes:number};

function nameOf(doc:Doc):string {const n=doc.name??doc.id;if(typeof n==="string")return n;if(!n||typeof n!=="object")return "";const value=n.cs??n.en??Object.values(n).find(v=>typeof v==="string");return typeof value==="string"?value:"";}
function normalize(s:string){return s.normalize("NFD").replace(/\p{Mark}/gu,"").trim().toLowerCase().replace(/\s+/g," ");}
function positiveMinutes(value:unknown):value is number{return typeof value==="number"&&Number.isFinite(value)&&value>0&&value<=1440;}

// Explicit metadata takes priority. For previously imported plans, infer only
// an exact common base name with a terminal duration; never install private plans.
export function workoutGroup(doc:Doc,kind:string):VariantGroup|undefined{
 const g=doc.app_fitko_variant_group;
 if(g!==undefined){
  if(g&&typeof g.id==="string"&&g.id.trim()&&typeof g.label==="string"&&g.label.trim()&&positiveMinutes(g.minutes)&&["upper","lower","general"].includes(g.area))return {id:"explicit:"+kind+":"+g.id.trim(),label:g.label.trim(),minutes:g.minutes,area:g.area};
  // Older imported extension payloads may not match the current metadata shape.
  // Fall back to the exact displayed name rather than silently losing grouping.
 }
 if(kind==="strength")return undefined;
 const name=nameOf(doc);
 const m=name.match(/^(.*?)\s*[\s·–—\-:,(]*\s*(?:(?:kr[aá]tk[yýáaé]|zkr[aá]cen[yýáaé]|dlouh[yýáaé]|pln[yýáaé]|short|long|full)(?:\s+varianta)?[\s·–—\-:,(]*)?(\d{1,3})\s*(?:min(?:ut(?:y|a)?)?\.?|m)\s*\)?\s*$/iu)
  ??(kind==="table-tennis"?name.match(/^(.*?)\s+(\d{1,3})\s*$/u):null);
 if(!m)return undefined;
 const label=m[1].replace(/[\s·–—\-:,(]+$/u,"").trim(),minutes=Number(m[2]),base=normalize(label);
 if(!base||!positiveMinutes(minutes))return undefined;
 const area:LoadArea=kind==="table-tennis"&&/\b(?:footwork|fw|nohy)\b/.test(base)?"lower":kind==="table-tennis"&&/\b(?:bh|backhand|fh|forehand)\b/.test(base)?"upper":"general";
 return {id:"legacy:"+kind+":"+base,label,minutes,area};
}
export function recommendDuration(area:LoadArea,entries:Occurrence[],date:string,context:GroupContext={}):{short:boolean;reason:string;rest?:boolean}{
 const c=context.checkin,prev=addDays(date,-1),tomorrow=addDays(date,1);
 if(context.ill||c?.illness)return {short:true,rest:true,reason:"Nemoc – doporučen odpočinek"};
 if(c?.pain==="worse"||context.areas?.size){
  const areas=context.areas??new Set<string>();
  if(c?.pain==="worse"||area==="general"||areas.has("other")||areas.has("back")||(area==="lower"?areas.has("lower"):areas.has("shoulder")))return {short:true,rest:true,reason:"Zdravotní omezení – vynech bolestivé pohyby"};
 }
 if(nearDive(entries,date))return {short:true,reason:"Blízký ponor – ponech rezervu"};
 if(entries.some(e=>(e.date===date||e.date===tomorrow)&&["planned","confirmed"].includes(e.status)&&(e.kind==="match"||e.kind==="table-tennis"&&e.plannedIntensity==="high")))return {short:true,reason:"Blízký zápas nebo náročný stolní tenis"};
 if(c?.fatigue===undefined||c.sleepHours===undefined||c.pain===undefined||c.illness===undefined)return {short:true,reason:"Neúplný denní stav"};
 if(c.fatigue>=3||c.sleepHours<6)return {short:true,reason:"Únava nebo krátký spánek"};
 const recent=entries.filter(e=>e.status==="completed"&&(e.date===date||e.date===prev));
 const hard=(e:Occurrence)=>(e.actualRpe??0)>=7||e.actualIntensity==="high";
 if(recent.some(e=>hard(e)&&(e.kind==="table-tennis"||e.kind==="match"||e.kind==="hiit"||e.kind==="strength"||e.kind==="other")))return {short:true,reason:"Nedávná vysoká zátěž"};
 if(area!=="upper"&&entries.some(e=>(e.date===date||e.date===prev&&e.status==="completed")&&e.kind==="football"&&e.status!=="cancelled"))return {short:true,reason:"Zátěž dolních končetin"};
 if(area!=="upper"&&entries.some(e=>(e.date===date||e.date===tomorrow)&&["planned","confirmed"].includes(e.status)&&e.kind==="football"))return {short:true,reason:"Blížící se zátěž dolních končetin"};
 return {short:false,reason:"Denní stav a zátěž dovolují plnou variantu"};
}
