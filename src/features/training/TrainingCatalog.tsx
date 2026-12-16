import {loadUnit,targetValue} from "./setLabels";
import {PlusIcons} from "../library/PlusGuide";
import {useLanguage} from "../../components/ContentLanguage";
import {useEffect,useMemo,useState,useId,type ReactNode} from "react";
import {Star,CalendarPlus,CalendarCheck,ChevronDown,Ellipsis,Play,Pencil,Share2,Trash2,Dumbbell,Target,Footprints,Activity, Waves,HeartPulse,Search,X} from "lucide-react";
import {AppModal,AppSelect} from "../../components/AppDialog";
import {useBackStep} from "../../domain/useBackStep";
import {catalogItems,groupCatalog,defaultFilters,readCatalogFilters,saveCatalogFilters,sports,efforts,focuses,bodyAreas,availableEquipment,type CatalogFilters,type CatalogGroup} from "../../domain/workoutCatalog";
import type {Data} from "../../domain/data";
import type {StoredWorkout,StoredExecution} from "../../domain/opensetStore";
import type {Catalog} from "../../domain/opensetCatalog";
import type {ExerciseLibrary} from "../../domain/opensetValidation";
import {planRows} from "../../domain/dashboardModel";
import {BriefExercise} from "../today/Dashboard";

type Props={advanced:boolean;setAdvanced:(open:boolean)=>void;creation:ReactNode;data:Data;date:string;plans:StoredWorkout[];runs:StoredExecution[];catalog:Catalog;libraryFor:(p:StoredWorkout)=>ExerciseLibrary|undefined;busy:boolean;start:(p:StoredWorkout,auto:boolean)=>void;favorite:(p:StoredWorkout)=>void;addToday?:(p:StoredWorkout)=>void;edit:(p:StoredWorkout)=>void;remove:(p:StoredWorkout)=>void;share:(group:CatalogGroup)=>void};
const options=(all:string,values:readonly string[])=>[{value:"",label:all},...values.map(v=>({value:v,label:v}))];
const icons={strength:Dumbbell,"table-tennis":Target,football:Footprints,dive:Waves,hiit:Activity,mobility:HeartPulse};
const timeLabel=(m?:number)=>m===undefined?"Délka neurčena":m+" min";
function valueLabel(target:Record<string,any>|undefined,convention?:string){
 if(!target)return "";
 return targetValue(target)+(target.unit?" "+loadUnit(target.unit,convention):"");
}
function prescription(sets:Record<string,any>[],expanded:boolean){
 const lines=sets.map(set=>{
  const target=set.reps??set.duration??set.duration_per_side??set.distance;
  const amount=valueLabel(target)+(set.duration_per_side?" na stranu":"");
  return [amount,valueLabel(set.load,set.app_fitko_load_convention)].filter(Boolean).join(" · ");
 });
 const count=sets.length+(sets.length<5?" série":" sérií");
 if(!lines[0])return count;
 if(lines.every(line=>line===lines[0]))return sets.length+" × "+lines[0];
 return !expanded&&lines.length>4?count+" · různé cíle":lines.join(" / ");
}

export function TrainingCatalog({advanced,setAdvanced,creation,data,date,plans,runs,catalog,libraryFor,busy,start,favorite,addToday,edit,remove,share}:Props){
 const {content}=useLanguage();
 const [filters,setFilters]=useState(readCatalogFilters),[selected,setSelected]=useState<Record<string,string>>({}),[expanded,setExpanded]=useState<string>(),[exercise,setExercise]=useState<string>();
 useEffect(()=>saveCatalogFilters(filters),[filters]);
 const [manage,setManage]=useState<CatalogGroup>();
 const filterPanel=useId();
 const togglePlan=(key:string)=>{
  setExpanded(expanded===key?undefined:key);
  setExercise(undefined);
 };
 useBackStep(advanced,()=>setAdvanced(false));
 useBackStep(!!expanded,()=>{setExpanded(undefined);setExercise(undefined);});
 useBackStep(!!exercise,()=>setExercise(undefined));
 const set=<K extends keyof CatalogFilters>(key:K,value:CatalogFilters[K])=>setFilters(f=>({...f,[key]:value}));
 const items=useMemo(()=>catalogItems(plans,runs,data,date,libraryFor,content.searchText),[plans,runs,data,date,libraryFor,content]);
 const available=availableEquipment(data.equipment??[]);
 const groups=groupCatalog(items,filters,available,selected);
 const muscles=[...new Set(items.flatMap(i=>i.muscles))].sort((a,b)=>a.localeCompare(b,"cs"));
 const hiddenFilterCount=[filters.sport,filters.auto,filters.type,filters.effort,filters.duration,
  filters.focus,filters.area,filters.equipment,filters.suitable].filter(Boolean).length;
 const canReset=!!(hiddenFilterCount||filters.query||filters.favorite||filters.sort!=="name");
 const reset=<button className="secondary training-reset" onClick={()=>setFilters({...defaultFilters})}>
  <X size={16}/> Zrušit všechny filtry
 </button>;
 return <div className="training-catalog">
  <div className="training-filter-row">
   <label className="fit-search">
    <Search size={18}/>
    <input aria-label="Vyhledat trénink" type="search" value={filters.query} placeholder="Vyhledat trénink" onChange={e=>set("query",e.target.value)}/>
   </label>
   <button type="button" className="icon-button training-star" aria-label="Filtrovat oblíbené"
    aria-pressed={filters.favorite} onClick={()=>set("favorite",!filters.favorite)}>
    <Star size={20} fill={filters.favorite?"currentColor":"none"}/>
   </button>
   <button type="button" className="icon-button training-disclosure" aria-label="Pokročilé filtry"
    title="Filtry, nový trénink a import" aria-expanded={advanced} aria-controls={advanced?filterPanel:undefined}
    aria-description={`Aktivní filtry: ${hiddenFilterCount}. Nový trénink a import.`}
    onClick={()=>setAdvanced(!advanced)}>
    <ChevronDown size={20}/>
    {hiddenFilterCount>0&&<span className="training-filter-count">{hiddenFilterCount}</span>}
   </button>
  </div>
  {advanced&&<div id={filterPanel} className="panel training-advanced">
   <div className="training-sport">
    <AppSelect label="Sport" value={filters.sport} options={[{value:"",label:"Všechny sporty"},...Object.entries(sports).map(([value,label])=>({value,label}))]} onChange={v=>set("sport",v)}/>
    <button type="button" className="text-button" aria-pressed={filters.auto} onClick={()=>set("auto",!filters.auto)}>AUTO</button>
   </div>
   <div className="training-type-row" role="group" aria-label="Typ tréninku">{[["","Všechny"],["regular","Pravidelné"],["one-off","Jednorázové"]].map(([value,label])=><button type="button" key={value} aria-pressed={filters.type===value} className={filters.type===value?"selected":""} onClick={()=>set("type",value)}>{label}</button>)}</div>
   <div className="training-filter-grid"><label>Náročnost<AppSelect label="Náročnost" value={filters.effort} options={options("Všechny",efforts)} onChange={v=>set("effort",v)}/></label>
   <label>Délka<AppSelect label="Délka" value={filters.duration} options={[{value:"",label:"Všechny"},{value:"10",label:"Do 10 min"},{value:"20",label:"10–20 min"},{value:"40",label:"20–40 min"},{value:"60",label:"40–60 min"},{value:"more",label:"Nad 60 min"}]} onChange={v=>set("duration",v)}/></label>
   <label>Zaměření<AppSelect label="Zaměření" value={filters.focus} options={options("Všechna",focuses)} onChange={v=>set("focus",v)}/></label>
   <label>Partie / sval<AppSelect label="Partie" value={filters.area} options={[...options("Všechny",bodyAreas),...muscles.map(value=>({value,label:content.label(value)}))]} onChange={v=>set("area",v)}/></label>
   <label>Vybavení<AppSelect label="Vybavení" value={filters.equipment} options={[{value:"",label:"Všechno"},{value:"none",label:"Bez vybavení"},{value:"own",label:"Vlastní vybavení"},{value:"gym",label:"S vybavením"}]} onChange={v=>set("equipment",v)}/></label>
   <label>Řazení<AppSelect label="Řazení" value={filters.sort} options={[{value:"name",label:"Podle názvu"},{value:"last",label:"Poslední absolvování"},{value:"frequency",label:"Četnost"},{value:"duration",label:"Délka"},{value:"effort",label:"Náročnost"}]} onChange={v=>set("sort",v as CatalogFilters["sort"])}/></label></div>
   <label className="check-label"><input type="checkbox" checked={filters.suitable} onChange={e=>set("suitable",e.target.checked)}/> Vhodné na dnes (orientační doporučení)</label>
   {reset}
   {creation}
  </div>}
  {groups.length>0&&<p className="muted training-count" role="status">{groups.length} {groups.length===1?"trénink":groups.length<5?"tréninky":"tréninků"}</p>}
 {groups.map(g=>{const i=g.selected,p=i.plan,Icon=icons[i.kind as keyof typeof icons]??Activity,open=expanded===g.key;const rows=open&&i.library?planRows(p.document,i.library,catalog.library,data.equipment):[];const effortIndex=efforts.indexOf(i.effort as any);return <article className={"panel training-catalog-card"+(open?" is-open":"")} key={g.key}><div className="training-card-head"><span className="training-card-icon"><Icon size={23}/></span><div className="training-card-title"><h3><button className="training-title-button" type="button" aria-expanded={open} onClick={()=>togglePlan(g.key)}>{g.label}</button></h3><small>{sports[i.kind]??i.kind} · {timeLabel(i.minutes)}</small></div><button type="button" className={"icon-button training-star "+(p.favorite?"selected":"")} aria-label={p.favorite?"Odebrat z oblíbených":"Přidat do oblíbených"} aria-pressed={!!p.favorite} disabled={busy} onClick={()=>favorite(p)}><Star size={19} fill={p.favorite?"currentColor":"none"}/></button>{addToday&&<button type="button" className={"icon-button training-today "+(i.today?"selected":"")} aria-label={i.today?"Již na Dnes":"Přidat na Dnes"} title={i.today?"Již na Dnes":"Přidat na Dnes"} disabled={busy} onClick={()=>addToday(p)}>{i.today?<CalendarCheck size={21}/>:<CalendarPlus size={21}/>}</button>}</div>
 <button type="button" className="training-card-meta" aria-label={(open?"Sbalit ":"Rozbalit ")+g.label} aria-expanded={open} onClick={()=>togglePlan(g.key)}><span className={"effort-dot effort-"+effortIndex}/><small>{i.effort||"Náročnost neurčena"}{i.auto?" · AUTO":""}{g.items.length>1?" · "+g.items.length+" varianty":""}</small><span className="training-card-chevron">{i.today&&<small>Na Dnes</small>}<ChevronDown size={16}/></span></button>
 {open&&<div className="training-card-body">{g.items.length>1&&<div className="training-duration-row" role="group" aria-label="Délka tréninku">{g.items.map(v=><button type="button" key={v.plan.id} aria-pressed={v.plan.id===p.id} className={v.plan.id===p.id?"primary":"secondary"} onClick={()=>{setSelected(s=>({...s,[g.key]:v.plan.id}));setExercise(undefined);}}>{timeLabel(v.minutes)}</button>)}</div>}
  {!i.library&&<p role="status">Knihovna cviků není dostupná.</p>}
  <div className="training-card-actions">
   <button className="primary" disabled={busy||!i.library} onClick={()=>start(p,false)}><Play size={16}/> Zahájit trénink</button>
   {i.auto&&<button className="secondary" disabled={busy||!i.library} onClick={()=>start(p,true)}>AUTO</button>}
   <button className="icon-button" disabled={busy} aria-label="Spravovat trénink" aria-haspopup="dialog" onClick={()=>setManage(g)}><Ellipsis size={19}/></button>
  </div>
  {i.focus.length>0&&<p className="muted">{i.focus.join(" · ")}</p>}
  {rows.map((r,n)=>{
   const isOpen=exercise===r.key;
   return <div className="dash-exercise-item" key={r.key}>
    <button className="dash-exercise-toggle" type="button" aria-expanded={isOpen} onClick={()=>setExercise(isOpen?undefined:r.key)}>
     <small>{n+1}.</small>
     <span>
      <b>{content.name(r.exercise,i.library?.id)}</b>
      {i.library&&<PlusIcons exercise={r.exercise} libraryId={i.library.id}/>}
      <small>{prescription(r.sets,isOpen)}</small>
     </span>
     <ChevronDown size={16}/>
    </button>
    {isOpen&&i.library&&<BriefExercise exercise={r.exercise} notes={r.notes} library={i.library}/>}
   </div>;
  })}
 </div>}</article>;})}
 {!groups.length&&<div className="panel training-empty">
  <p role="status">{plans.length?"Žádný trénink neodpovídá filtrům.":"Zatím nemáš žádné tréninky."}</p>
  {!plans.length&&!advanced&&<small>Rozbal šipku vedle hvězdičky pro vytvoření nebo import tréninku.</small>}
  {canReset&&!advanced&&reset}
 </div>}
 {manage&&<AppModal title="Spravovat trénink" onClose={()=>setManage(undefined)}>
  <b>{manage.selected.name}</b>
  <div className="training-manage">
   <button className="secondary" disabled={!manage.selected.library} onClick={()=>{setManage(undefined);edit(manage.selected.plan);}}><Pencil size={17}/> Upravit v JSON</button>
   <button className="secondary" disabled={!manage.selected.library} onClick={()=>{setManage(undefined);share(manage);}}><Share2 size={17}/> Sdílet</button>
   <button className="secondary fit-danger-outline" onClick={()=>{setManage(undefined);remove(manage.selected.plan);}}><Trash2 size={17}/> Odstranit</button>
  </div>
 </AppModal>}
 </div>;
}
