import type {Data} from "./data.ts";
import type {StoredWorkout,StoredExecution} from "./opensetStore.ts";
import type {ExerciseLibrary} from "./opensetValidation.ts";
import type {Occurrence} from "./calendar.ts";
import {expandOpenSet} from "./opensetEngine.ts";
import {autoCompatible} from "./autoEngine.ts";
import {plannedMinutes,dailyCardKey,dailySelection} from "./dailyTraining.ts";
import {workoutKind,projectNative,executionOccurrences,nativeChoices,scheduledDashboardChoices} from "./opensetActivity.ts";
import {recommendDuration,workoutGroup,type GroupContext} from "./workoutGroups.ts";
import {addDays} from "./date.ts";
import {currentHealth} from "../engine/currentHealth.ts";

export const sports:Record<string,string>={strength:"Posilování","table-tennis":"Stolní tenis",football:"Fotbal",dive:"Potápění",hiit:"Kondice",mobility:"Mobilita / regenerace",other:"Ostatní"};
export const efforts=["Nízká","Střední","Vysoká","Velmi vysoká"] as const;
export const focuses=["Síla","Hypertrofie","Dynamika","Vytrvalost","Technika","Mobilita","Regenerace"] as const;
export const bodyAreas=["Celé tělo","Horní část těla","Dolní část těla","Střed těla"] as const;
export const sortOptions=["name","last","frequency","duration","effort"] as const;
type Doc=Record<string,any>;
export type CatalogFilters={favorite:boolean;auto:boolean;sport:string;effort:string;duration:string;focus:string;area:string;equipment:string;type:string;suitable:boolean;query:string;sort:typeof sortOptions[number]};
export const defaultFilters:CatalogFilters={favorite:false,auto:false,sport:"",effort:"",duration:"",focus:"",area:"",equipment:"",type:"",suitable:false,query:"",sort:"name"};
const storageKey="fitko-training-filters-v1";
export function readCatalogFilters():CatalogFilters{try{const v=JSON.parse(localStorage.getItem(storageKey)??"null");if(!v||typeof v!=="object")return {...defaultFilters};const result={...defaultFilters};for(const k of Object.keys(result) as (keyof CatalogFilters)[]){if(typeof v[k]===typeof result[k])Object.assign(result,{[k]:v[k]});}if(!sortOptions.includes(result.sort))result.sort="name";return result;}catch{return {...defaultFilters};}}
export function saveCatalogFilters(f:CatalogFilters){try{localStorage.setItem(storageKey,JSON.stringify(f));}catch{}}
export function catalogText(v:unknown){if(typeof v==="string")return v;if(v&&typeof v==="object"){const d=v as Record<string,string>;return d.cs??d.en??Object.values(d)[0]??"";}return "";}
export function normalizeCatalog(s:string){return s.normalize("NFD").replace(/\p{Mark}/gu,"").toLowerCase().trim();}
const unique=(v:string[])=>[...new Set(v)];
export type CatalogItem={plan:StoredWorkout;name:string;kind:string;group?:ReturnType<typeof workoutGroup>;minutes?:number;effort:string;focus:string[];areas:string[];muscles:string[];equipment:string[];auto:boolean;regular:boolean;suitable:boolean;last:number;count:number;today:boolean;library?:ExerciseLibrary};
export function classifyWorkout(plan:StoredWorkout,library:ExerciseLibrary|undefined,runs:StoredExecution[],context:GroupContext,entries:Occurrence[],date:string,today:boolean):CatalogItem{
 const doc=plan.document,kind=workoutKind(doc),group=workoutGroup(doc,kind),name=catalogText(doc.name??doc.id),meta=doc.app_fitko_catalog??{};
 let steps:ReturnType<typeof expandOpenSet>=[];try{if(library)steps=expandOpenSet(doc,library);}catch{}
 const duration=plannedMinutes(plan,library),minutes=group?.minutes??(!duration.estimated?duration.minutes:undefined);
 const muscle=unique(steps.flatMap(s=>s.exercise.target_muscles??[])),area=group?.area??"general";
 const tags=normalizeCatalog([name,...(doc.tags??[])].join(" "));
 let effort=efforts.includes(meta.effort)?String(meta.effort):kind==="hiit"?"Vysoká":kind==="mobility"?"Nízká":kind==="strength"?"Vysoká":kind==="table-tennis"?(area==="lower"&&minutes!==undefined&&minutes>10?"Střední":"Nízká"):"";
 let focus:string[]=Array.isArray(meta.focus)?meta.focus.filter((x:unknown)=>focuses.includes(x as any)):kind==="strength"?["Síla","Hypertrofie"]:kind==="mobility"?["Mobilita","Regenerace"]:kind==="hiit"?["Vytrvalost"]:kind==="table-tennis"?[area==="lower"?"Dynamika":"Technika"]:kind==="football"?["Dynamika","Vytrvalost"]:kind==="dive"?["Technika"]:[];
 if(/regenerac|recovery/.test(tags)&&!focus.includes("Regenerace"))focus.push("Regenerace");
 const areas=Array.isArray(meta.areas)?meta.areas.filter((x:unknown)=>bodyAreas.includes(x as any)):area==="upper"?["Horní část těla"]:area==="lower"?["Dolní část těla"]:kind==="strength"||kind==="hiit"?["Celé tělo"]:[];
 const equipment=unique(steps.flatMap(s=>s.exercise.equipment??[]));
 const history=runs.filter(r=>r.planId===plan.id);
 const rec=recommendDuration(area,entries,date,context),suitable=!!effort&&!rec.rest&&(!rec.short||effort==="Nízká"||group!==undefined&&minutes!==undefined&&minutes<=10)&&!context.ill;
 return {plan,name,kind,group,minutes,effort,focus,areas,muscles:muscle,equipment,auto:steps.length>0&&autoCompatible(steps),regular:doc.app_fitko_schedule==="regular",suitable,last:Math.max(0,...history.map(r=>Date.parse(r.document.completed_at)||0)),count:history.length,today,library};
}
export function catalogItems(plans:StoredWorkout[],runs:StoredExecution[],data:Data,date:string,libraryFor:(p:StoredWorkout)=>ExerciseLibrary|undefined){
 const entries=projectNative(data,executionOccurrences(runs),addDays(date,-7),addDays(date,366),true),daily=dailySelection(data,date),hidden=new Set(daily.dismissed.map(d=>d.key)),health=currentHealth(data,date);
 const context={checkin:data.checkins?.find(c=>c.date===date),ill:health.ill,areas:health.areas};
 const manual=new Set(daily.manualIds),regular=nativeChoices(plans,runs,entries,date,context).filter(c=>!hidden.has(dailyCardKey(c.plan,c.kind,true)));
 const scheduled=scheduledDashboardChoices(plans,runs,entries,date,context,manual);
 const ids=new Set([...regular.map(c=>c.plan.id),...scheduled.groups.filter(c=>!hidden.has(dailyCardKey(c.plan,workoutKind(c.plan.document)))).map(c=>c.plan.id),...scheduled.remaining.filter(e=>e.date===date&&["planned","confirmed"].includes(e.status)).flatMap(e=>{const p=plans.find(p=>p.id===e.event?.openSetWorkoutId);return p&&!hidden.has(dailyCardKey(p,workoutKind(p.document)))?[p.id]:[];})]);
 return plans.map(p=>classifyWorkout(p,libraryFor(p),runs,context,entries,date,ids.has(p.id)));
}
export function matchesCatalog(item:CatalogItem,f:CatalogFilters,available:ReadonlySet<string>){
 const m=item.minutes,d=f.duration;
 const durationMatch=!d||m!==undefined&&(d==="10"?m<=10:d==="20"?m>10&&m<=20:d==="40"?m>20&&m<=40:d==="60"?m>40&&m<=60:m>60);
 const required=item.equipment.filter(e=>!["none","bodyweight","body_weight"].includes(e));
 return (!f.favorite||!!item.plan.favorite)&&(!f.auto||item.auto)&&(!f.sport||item.kind===f.sport)&&(!f.effort||item.effort===f.effort)&&durationMatch&&(!f.focus||item.focus.includes(f.focus))&&(!f.area||item.areas.includes(f.area)||item.muscles.includes(f.area))&&(!f.type||item.regular===(f.type==="regular"))&&(!f.suitable||item.suitable)&&(!f.query||normalizeCatalog(item.name+" "+(item.group?.label??"")+" "+item.focus.join(" ")).includes(normalizeCatalog(f.query)))&&(!f.equipment||!!item.library&&(f.equipment==="none"?required.length===0:f.equipment==="own"?required.every(e=>available.has(e)):required.length>0));
}
export type CatalogGroup={key:string;label:string;items:CatalogItem[];selected:CatalogItem};
export function groupCatalog(items:CatalogItem[],filters:CatalogFilters,available:ReadonlySet<string>,selected:Record<string,string>):CatalogGroup[]{
 const groups=new Map<string,CatalogItem[]>();
 for(const item of items.filter(i=>matchesCatalog(i,filters,available))){const key=item.group?"group:"+item.group.id:"plan:"+item.plan.id;groups.set(key,[...(groups.get(key)??[]),item]);}
 return [...groups].map(([key,list])=>{list.sort((a,b)=>(a.minutes??Infinity)-(b.minutes??Infinity)||a.name.localeCompare(b.name,"cs"));const current=list.find(i=>i.plan.id===selected[key])??list.find(i=>i.today)??list.find(i=>i.suitable)??list[0];return {key,label:current.group?.label??current.name,items:list,selected:current};}).sort((a,b)=>{
 const x=a.selected,y=b.selected;return (filters.sort==="last"?y.last-x.last:filters.sort==="frequency"?y.count-x.count:filters.sort==="duration"?(x.minutes??Infinity)-(y.minutes??Infinity):filters.sort==="effort"?(efforts.indexOf(x.effort as any)+1||5)-(efforts.indexOf(y.effort as any)+1||5):0)||a.label.localeCompare(b.label,"cs");
 });
}
