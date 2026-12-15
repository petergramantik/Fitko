import {AppSelect,AppSelectField} from "../../components/AppDialog";
import {sports,efforts,focuses,bodyAreas} from "../../domain/workoutCatalog";
import {workoutKind} from "../../domain/opensetActivity";
import {useState} from "react";
import {localized} from "../../domain/opensetCatalog";
import {validateOpenSet,type ExerciseLibrary} from "../../domain/opensetValidation";
import {expandOpenSet} from "../../domain/opensetEngine";
type Doc=Record<string,any>;
type Row={exercise:string;sets:string;mode:"reps"|"duration"|"distance";min:string;max:string;load:string;rest:string};
const blank=():Row=>({exercise:"",sets:"3",mode:"reps",min:"8",max:"12",load:"",rest:"60"});
export function OpenSetEditor({initial,library,onSave,onCancel,busy}:{initial?:Doc;library:ExerciseLibrary;onSave:(d:Doc)=>Promise<void>;onCancel:()=>void;busy:boolean}){
 const [raw,setRaw]=useState(initial?JSON.stringify(initial,null,2):""),[advanced,setAdvanced]=useState(!!initial),[name,setName]=useState(""),[category,setCategory]=useState(initial?workoutKind(initial):"strength"),[schedule,setSchedule]=useState(initial?.app_fitko_schedule==="regular"?"regular":"one-off"),[rows,setRows]=useState<Row[]>([blank()]),[error,setError]=useState("");
 const [query,setQuery]=useState("");
 const group=initial?.app_fitko_variant_group;
 const meta=initial?.app_fitko_catalog??{};
 const [classificationDirty,setClassificationDirty]=useState(false),[effort,setEffort]=useState<string>(typeof meta.effort==="string"?meta.effort:""),[minutes,setMinutes]=useState(meta.minutes===undefined?"":String(meta.minutes)),[focus,setFocus]=useState<string[]>(Array.isArray(meta.focus)?meta.focus:[]),[areas,setAreas]=useState<string[]>(Array.isArray(meta.areas)?meta.areas:[]);
 const dirty=()=>setClassificationDirty(true);
 const [groupId,setGroupId]=useState(typeof group?.id==="string"?group.id:""),[groupLabel,setGroupLabel]=useState(typeof group?.label==="string"?group.label:""),[groupMinutes,setGroupMinutes]=useState(group?.minutes===undefined?"":String(group.minutes)),[groupArea,setGroupArea]=useState(group?.area==="upper"||group?.area==="lower"?group.area:"general"),[groupDirty,setGroupDirty]=useState(false);
 const exercises=library.exercises.filter(e=>[localized(e.name),localized(e.name,"en"),e.id].join(" ").toLowerCase().includes(query.toLowerCase()));
 function edit(i:number,patch:Partial<Row>){setRows(rs=>rs.map((r,j)=>i===j?{...r,...patch}:r));}
 function make():Doc{
  if(!name.trim())throw Error("Vyplň název tréninku");
  const sets=rows.map(r=>{
   if(!library.exercises.some(e=>e.id===r.exercise))throw Error("Vyber cvik");
   const n=Number(r.sets),min=Number(r.min),max=r.max.trim()?Number(r.max):min,rest=Number(r.rest);
   if(!Number.isSafeInteger(n)||n<1||n>100||!r.min.trim()||!Number.isFinite(min)||min<=0||!Number.isFinite(max)||max<min||!Number.isFinite(rest)||rest<0||r.mode==="reps"&&(!Number.isSafeInteger(min)||!Number.isSafeInteger(max)))throw Error("Zkontroluj počet sérií, cílové hodnoty a pauzu");
   const unit=r.mode==="duration"?"s":r.mode==="distance"?"m":undefined;
   const target=min===max?{type:"fixed",value:min,...(unit?{unit}:{})}:{type:"range",min,max,...(unit?{unit}:{})};
   const p:Doc={dimensions:[r.mode],[r.mode]:target,rest_after:{type:"fixed",value:rest,unit:"s"}};
   if(r.load.trim()){const load=Number(r.load);if(!Number.isFinite(load)||load<0)throw Error("Neplatná zátěž");p.dimensions.push("load");p.load={type:"fixed",value:load,unit:"kg"};}
   return {exercise_id:r.exercise,sets:Array.from({length:n},()=>structuredClone(p))};
  });
  return {openset_version:"1.2",type:"workout",id:crypto.randomUUID(),name:name.trim(),library:{id:library.id,version:library.version},x_extensions:["app_fitko"],app_fitko_category:category,app_fitko_schedule:schedule,blocks:[{series:[{execution_mode:"SEQUENTIAL",exercises:sets}]}]};
 }
 async function save(){setError("");try{const input=advanced?JSON.parse(raw):make();if(groupDirty){if(groupId.trim()){const minutes=Number(groupMinutes);if(!groupLabel.trim()||!Number.isFinite(minutes)||minutes<=0||minutes>1440)throw Error("Vyplň název skupiny a platnou délku varianty.");input.app_fitko_variant_group={id:groupId.trim(),label:groupLabel.trim(),minutes,area:groupArea};input.x_extensions=[...new Set([...(input.x_extensions??[]),"app_fitko"])];}else delete input.app_fitko_variant_group;}if(classificationDirty){const m=minutes.trim()?Number(minutes):undefined;if(m!==undefined&&(!Number.isFinite(m)||m<=0||m>1440))throw Error("Zadej platnou plánovanou délku.");input.app_fitko_category=category;input.app_fitko_schedule=schedule;input.app_fitko_catalog={...(effort?{effort}:{}),...(m!==undefined?{minutes:m}:{}),...(focus.length?{focus}:{}),...(areas.length?{areas}:{})};input.x_extensions=[...new Set([...(input.x_extensions??[]),"app_fitko"])];}const d=validateOpenSet(input);if(d.type!=="workout")throw Error("Očekáván workout");if(initial&&d.id!==initial.id)throw Error("ID existujícího tréninku se nesmí změnit");expandOpenSet(d,library);await onSave(d);}catch(e){setError(e instanceof Error?e.message:String(e));}}
 return <section className="panel"><h2>{initial?"Upravit trénink":"Nový OpenSet trénink"}</h2>{error&&<p role="alert">{error}</p>}
 {!initial&&<label className="check-label"><input type="checkbox" checked={advanced} onChange={e=>{if(e.target.checked&&!raw){try{setRaw(JSON.stringify(make(),null,2));}catch{setRaw("");}}setAdvanced(e.target.checked);}}/> Přímá editace OpenSet JSON</label>}
 {advanced?<label className="stack-label">OpenSet JSON<textarea rows={20} value={raw} onChange={e=>setRaw(e.target.value)}/></label>:<>
 <label className="stack-label">Název<input value={name} onChange={e=>setName(e.target.value)}/></label><label>Filtrovat cviky<input type="search" value={query} onChange={e=>setQuery(e.target.value)}/></label>
 {rows.map((r,i)=><div key={i} className="personal-slot"><h3>Cvik {i+1}</h3><AppSelectField aria-label={"Cvik "+(i+1)} value={r.exercise} onChange={e=>edit(i,{exercise:e.target.value})}><option value="">Vyber cvik</option>{library.exercises.filter(e=>e.id===r.exercise||exercises.includes(e)).map(e=><option key={e.id} value={e.id}>{localized(e.name)}</option>)}</AppSelectField>
 <label>Počet sérií<input type="number" min="1" value={r.sets} onChange={e=>edit(i,{sets:e.target.value})}/></label>
 <label>Typ<AppSelectField value={r.mode} onChange={e=>edit(i,{mode:e.target.value as Row["mode"],min:e.target.value==="reps"?"8":"30",max:e.target.value==="reps"?"12":""})}><option value="reps">Opakování</option><option value="duration">Čas (s)</option><option value="distance">Vzdálenost (m)</option></AppSelectField></label>
 <label>Cíl / minimum<input type="number" min="0" value={r.min} onChange={e=>edit(i,{min:e.target.value})}/></label><label>Maximum (volitelné)<input type="number" min="0" value={r.max} onChange={e=>edit(i,{max:e.target.value})}/></label><label>Zátěž (kg, volitelné)<input type="number" min="0" step="any" value={r.load} onChange={e=>edit(i,{load:e.target.value})}/></label><label>Pauza (s)<input type="number" min="0" value={r.rest} onChange={e=>edit(i,{rest:e.target.value})}/></label>
 <button disabled={rows.length===1} onClick={()=>setRows(rs=>rs.filter((_,j)=>i!==j))}>Odstranit cvik</button></div>)}
 <button onClick={()=>setRows(rs=>[...rs,blank()])}>Přidat cvik</button></>}
 <details className="panel" open><summary>Kategorizace tréninku</summary><p className="muted">Automaticky odvozené kategorie můžeš ručně upřesnit. Skutečné RPE je samostatný údaj z absolvování.</p>
 <label>Sport<AppSelect label="Sport tréninku" value={category} options={Object.entries(sports).map(([value,label])=>({value,label}))} onChange={v=>{setCategory(v as typeof category);dirty();}}/></label><label>Zařazení<AppSelect label="Zařazení" value={schedule} options={[{value:"one-off",label:"Jednorázový"},{value:"regular",label:"Pravidelný"}]} onChange={v=>{setSchedule(v);dirty();}}/></label>
 <label>Plánovaná náročnost<AppSelect label="Plánovaná náročnost" value={effort} options={[{value:"",label:"Automatická"},...efforts.map(v=>({value:v,label:v}))]} onChange={v=>{setEffort(v);dirty();}}/></label>
 <label>Plánovaná délka (min, volitelně)<input type="number" min="1" max="1440" step="any" value={minutes} onChange={e=>{setMinutes(e.target.value);dirty();}}/></label>
 <h3>Zaměření</h3>{focuses.map(v=><label key={v} className="check-label"><input type="checkbox" checked={focus.includes(v)} onChange={e=>{setFocus(old=>e.target.checked?[...old,v]:old.filter(x=>x!==v));dirty();}}/>{v}</label>)}
 <h3>Partie</h3>{bodyAreas.map(v=><label key={v} className="check-label"><input type="checkbox" checked={areas.includes(v)} onChange={e=>{setAreas(old=>e.target.checked?[...old,v]:old.filter(x=>x!==v));dirty();}}/>{v}</label>)}</details>
 <details className="panel"><summary>Skupina variant (volitelné)</summary><p className="muted">Varianty se stejným ID skupiny a kategorií se na Dnes doporučují společně. Silové plány nadále používají střídání. Prázdné ID ponechá automatické rozpoznání.</p><label>ID skupiny<input value={groupId} onChange={e=>{setGroupId(e.target.value);setGroupDirty(true);}}/></label><label>Název skupiny<input value={groupLabel} onChange={e=>{setGroupLabel(e.target.value);setGroupDirty(true);}}/></label><label>Délka varianty (min)<input type="number" min="1" max="1440" step="any" value={groupMinutes} onChange={e=>{setGroupMinutes(e.target.value);setGroupDirty(true);}}/></label><label>Zaměření zátěže<AppSelectField value={groupArea} onChange={e=>{setGroupArea(e.target.value);setGroupDirty(true);}}><option value="general">Celková</option><option value="upper">Horní část těla</option><option value="lower">Dolní končetiny</option></AppSelectField></label></details>
 <button className="primary" disabled={busy} onClick={()=>void save()}>Uložit trénink</button><button disabled={busy} onClick={onCancel}>Zrušit</button></section>;
}
