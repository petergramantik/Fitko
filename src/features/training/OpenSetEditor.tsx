import {useEffect,useId,useRef,useState,type ReactNode} from "react";
import {ChevronDown,Ellipsis,Plus} from "lucide-react";
import {useLanguage} from "../../components/ContentLanguage";
import {AppSelect,useAppConfirm} from "../../components/AppDialog";
import {useBackStep} from "../../domain/useBackStep";
import {sports,efforts,focuses,bodyAreas} from "../../domain/workoutCatalog";
import {workoutKind} from "../../domain/opensetActivity";
import {validateOpenSet,type ExerciseLibrary} from "../../domain/opensetValidation";
import {expandOpenSet} from "../../domain/opensetEngine";
import "./training-editor.css";

type Doc=Record<string,any>;
const types={
 reps:{label:"Opakování",unit:"opak."},
 duration:{label:"Čas (s)",unit:"s"},
 distance:{label:"Vzdálenost (m)",unit:"m"},
};
type Row={id:number;query:string;exercise:string;sets:string;mode:keyof typeof types;min:string;max:string;load:string;rest:string};
type NumberField="sets"|"min"|"max"|"rest"|"load";
type Issue={field:string;message:string};
const blank=(id:number):Row=>({id,query:"",exercise:"",sets:"3",mode:"reps",min:"8",max:"12",load:"",rest:"60"});

function rowIssue(row:Row,library:ExerciseLibrary):Issue|undefined{
 const {id,exercise,mode}=row;
 const sets=Number(row.sets),min=Number(row.min),max=row.max.trim()?Number(row.max):min,rest=Number(row.rest),load=Number(row.load);
 if(!library.exercises.some(e=>e.id===exercise))return {field:`${id}-exercise`,message:"Vyber cvik."};
 if(!Number.isSafeInteger(sets)||sets<1||sets>100)return {field:`${id}-sets`,message:"Zadej 1 až 100 sérií."};
 if(!Number.isFinite(min)||min<=0||mode==="reps"&&!Number.isSafeInteger(min))return {field:`${id}-min`,message:mode==="reps"?"Zadej kladný celý počet opakování.":"Zadej kladnou hodnotu."};
 if(!Number.isFinite(max)||max<min||mode==="reps"&&!Number.isSafeInteger(max))return {field:`${id}-max`,message:mode==="reps"?"Zadej celé číslo alespoň jako minimum.":"Zadej hodnotu alespoň jako minimum."};
 if(!Number.isFinite(load)||load<0)return {field:`${id}-load`,message:"Zadej nezápornou zátěž."};
 if(!Number.isFinite(rest)||rest<0)return {field:`${id}-rest`,message:"Zadej nezápornou pauzu."};
}

function prescription(row:Row){
 const min=Number(row.min),max=row.max.trim()?Number(row.max):min;
 const unit=row.mode==="reps"?{}:{unit:types[row.mode].unit};
 const target=min===max?{type:"fixed",value:min,...unit}:{type:"range",min,max,...unit};
 const p:Doc={dimensions:[row.mode],[row.mode]:target,rest_after:{type:"fixed",value:Number(row.rest),unit:"s"}};
 if(row.load.trim()){
  p.dimensions.push("load");
  p.load={type:"fixed",value:Number(row.load),unit:"kg"};
 }
 return {exercise_id:row.exercise,sets:Array.from({length:Number(row.sets)},()=>structuredClone(p))};
}

export function OpenSetEditor({initial,library,onSave,onCancel,busy}:{initial?:Doc;library:ExerciseLibrary;onSave:(d:Doc)=>Promise<void>;onCancel:()=>void;busy:boolean}){
 const {content}=useLanguage();
 const confirmAction=useAppConfirm();
 const baseId=useId();
 const nextRowId=useRef(2);
 const saving=useRef(false);
 const heading=useRef<HTMLHeadingElement>(null);
 const [pending,setPending]=useState(false);
 const [raw,setRaw]=useState<string|undefined>(()=>initial?JSON.stringify(initial,null,2):undefined);
 const [rawEdited,setRawEdited]=useState(false);
 const [advanced,setAdvanced]=useState(!!initial);
 const [options,setOptions]=useState(false);
 const [name,setName]=useState("");
 const [rows,setRows]=useState<Row[]>(()=>[blank(1)]);
 const [open,setOpen]=useState<number|undefined>(1);
 const [issue,setIssue]=useState<Issue>();
 const [focusField,setFocusField]=useState<{field:string}>();
 const group=initial?.app_fitko_variant_group;
 const meta=initial?.app_fitko_catalog??{};
 const [category,setCategory]=useState(initial?workoutKind(initial):"strength");
 const [schedule,setSchedule]=useState(initial?.app_fitko_schedule==="regular"?"regular":"one-off");
 const [classificationDirty,setClassificationDirty]=useState(false);
 const [effort,setEffort]=useState<string>(typeof meta.effort==="string"?meta.effort:"");
 const [minutes,setMinutes]=useState(meta.minutes===undefined?"":String(meta.minutes));
 const [focus,setFocus]=useState<string[]>(Array.isArray(meta.focus)?meta.focus:[]);
 const [areas,setAreas]=useState<string[]>(Array.isArray(meta.areas)?meta.areas:[]);
 const [groupId,setGroupId]=useState(typeof group?.id==="string"?group.id:"");
 const [groupLabel,setGroupLabel]=useState(typeof group?.label==="string"?group.label:"");
 const [groupMinutes,setGroupMinutes]=useState(group?.minutes===undefined?"":String(group.minutes));
 const [groupArea,setGroupArea]=useState(group?.area==="upper"||group?.area==="lower"?group.area:"general");
 const [groupDirty,setGroupDirty]=useState(false);
 const disabled=busy||pending;

 useEffect(()=>{
  window.scrollTo(0,0);
  heading.current?.focus({preventScroll:true});
 },[]);
 useEffect(()=>{
  if(!focusField)return;
  const node=document.getElementById(`${baseId}-${focusField.field}`);
  const details=node?.closest("details");
  if(details)details.open=true;
  const target=node?.querySelector("button")??node;
  target?.focus({preventScroll:true});
  target?.scrollIntoView({block:"center"});
 },[baseId,focusField]);

 function cancel(){
  if(disabled||saving.current)return;
  const start=blank(1);
  const formEdited=name!==""||rows.length!==1||rows.some(row=>
   row.exercise!==start.exercise||row.sets!==start.sets||row.mode!==start.mode||
   row.min!==start.min||row.max!==start.max||row.load!==start.load||row.rest!==start.rest
  );
  if(!formEdited&&!rawEdited&&!classificationDirty&&!groupDirty){onCancel();return;}
  void confirmAction("Všechny neuložené změny v editoru budou zahozeny.",{title:"Zrušit úpravy tréninku?",accept:"Zahodit změny"})
   .then(ok=>{if(ok)onCancel();});
 }
 useBackStep(true,cancel);

 function fieldId(field:string){return `${baseId}-${field}`;}
 function report(problem:Issue,row?:Row){
  setIssue(problem);
  if(row)setOpen(row.id);
  setFocusField({field:problem.field});
 }
 function edit(id:number,patch:Partial<Row>){
  setRows(current=>current.map(row=>row.id===id?{...row,...patch}:row));
  if(issue?.field.startsWith(`${id}-`)&&!Object.hasOwn(patch,"query"))setIssue(undefined);
 }
 async function changeType(row:Row,mode:Row["mode"]){
  if(mode===row.mode)return;
  const next=mode==="reps"?{min:"8",max:"12"}:{min:"30",max:""};
  if((row.min||row.max)&&(row.min!==next.min||row.max!==next.max)&&!await confirmAction(
   `Minimální a maximální cíl se přepíšou na výchozí hodnoty pro typ ${types[mode].label.toLowerCase()}.`,
   {title:"Změnit typ cíle?",accept:"Změnit typ"}
  ))return;
  edit(row.id,{mode,...next});
 }
 function add(){
  const id=nextRowId.current++;
  setRows(current=>[...current,blank(id)]);
  setOpen(id);
  setFocusField({field:`${id}-search`});
 }
 function remove(id:number){
  const index=rows.findIndex(row=>row.id===id);
  const nearby=rows[index+1]??rows[index-1];
  setRows(current=>current.filter(row=>row.id!==id));
  setOpen(nearby.id);
  setFocusField({field:`${nearby.id}-toggle`});
  if(issue?.field.startsWith(`${id}-`))setIssue(undefined);
 }
 function applyMetadata(input:Doc):boolean{
  if(groupDirty){
   if(groupId.trim()){
    const length=Number(groupMinutes);
    if(!groupLabel.trim()){
     report({field:"group-label",message:"Vyplň název skupiny."});
     return false;
    }
    if(!Number.isFinite(length)||length<=0||length>1440){
     report({field:"group-minutes",message:"Zadej délku varianty větší než nula, nejvýše 1440 minut."});
     return false;
    }
    input.app_fitko_variant_group={id:groupId.trim(),label:groupLabel.trim(),minutes:length,area:groupArea};
    input.x_extensions=[...new Set([...(input.x_extensions??[]),"app_fitko"])];
   }else delete input.app_fitko_variant_group;
  }
  if(classificationDirty){
   const length=minutes.trim()?Number(minutes):undefined;
   if(length!==undefined&&(!Number.isFinite(length)||length<=0||length>1440)){
    report({field:"minutes",message:"Zadej plánovanou délku větší než nula, nejvýše 1440 minut."});
    return false;
   }
   input.app_fitko_category=category;
   input.app_fitko_schedule=schedule;
   input.app_fitko_catalog={...(effort?{effort}:{}),...(length!==undefined?{minutes:length}:{}),...(focus.length?{focus}:{}),...(areas.length?{areas}:{})};
   input.x_extensions=[...new Set([...(input.x_extensions??[]),"app_fitko"])];
  }
  return true;
 }
 function make():Doc|undefined{
  if(!name.trim()){
   report({field:"name",message:"Vyplň název tréninku."});
   return;
  }
  for(const row of rows){
   const problem=rowIssue(row,library);
   if(problem){report(problem,row);return;}
  }
  const input={
   openset_version:"1.2",type:"workout",id:crypto.randomUUID(),name:name.trim(),
   library:{id:library.id,version:library.version},x_extensions:["app_fitko"],
   app_fitko_category:category,app_fitko_schedule:schedule,
   blocks:[{series:[{execution_mode:"SEQUENTIAL",exercises:rows.map(prescription)}]}],
  };
  return applyMetadata(input)?input:undefined;
 }
 function openJson(draft:string,edited=false){
  setRaw(draft);
  setRawEdited(edited);
  setIssue(undefined);
  setOptions(false);
  setAdvanced(true);
  setFocusField({field:"json"});
 }
 async function generateJson(){
  const input=make();
  if(!input){setOptions(false);return;}
  if(rawEdited&&!await confirmAction("Aktuální formulář nahradí rozpracovaný JSON.",{title:"Nahradit rozpracovaný JSON?",accept:"Nahradit JSON"}))return;
  openJson(JSON.stringify(input,null,2));
 }
 async function returnToForm(){
  if(!await confirmAction("Obnoví se rozpracovaný formulář. Text v JSON zůstane dostupný v pokročilých možnostech. Uložení z formuláře použije hodnoty z formuláře.",{title:"Vrátit se k formuláři?",accept:"Vrátit se k formuláři",danger:false}))return;
  setIssue(undefined);
  setAdvanced(false);
  setFocusField({field:"name"});
 }
 async function save(){
  if(disabled||saving.current)return;
  setIssue(undefined);
  saving.current=true;
  setPending(true);
  try{
   const input=advanced?JSON.parse(raw??""):make();
   if(input===undefined&&!advanced)return;
   if(initial&&!applyMetadata(input))return;
   const d=validateOpenSet(input);
   if(d.type!=="workout")throw Error("JSON musí obsahovat dokument typu workout.");
   if(initial&&d.id!==initial.id)throw Error("ID existujícího tréninku se nesmí změnit.");
   expandOpenSet(d,library);
   await onSave(d);
  }catch(e){
   report({field:advanced?"json":"save",message:e instanceof Error?e.message:String(e)});
  }finally{
   saving.current=false;
   setPending(false);
  }
 }

 function errorText(field:string){
  return issue?.field===field?<small className="training-editor-error" id={fieldId(`${field}-error`)} role="alert">{issue.message}</small>:null;
 }
 function errorAttrs(field:string){
  return issue?.field===field?{"aria-invalid":true,"aria-describedby":fieldId(`${field}-error`)}:{};
 }
 function number(row:Row,field:NumberField,label:string,step="any"){
  const key=`${row.id}-${field}`;
  return <label className="training-editor-field">
   {label}
   <input id={fieldId(key)} {...errorAttrs(key)} type="number" inputMode={step==="1"?"numeric":"decimal"} min={field==="sets"?"1":"0"} max={field==="sets"?"100":undefined} step={step} value={row[field]} onChange={e=>edit(row.id,{[field]:e.target.value})}/>
   {errorText(key)}
  </label>;
 }
 function fold(label:string,children:ReactNode){
  return <details className="training-editor-options">
   <summary>{label}<ChevronDown size={16} aria-hidden="true"/></summary>
   <div className="training-editor-option-fields">{children}</div>
  </details>;
 }
 const metadata=<>
  {fold("Kategorizace tréninku",<>
   <p className="muted">Automaticky odvozené kategorie můžeš ručně upřesnit. Skutečné RPE je samostatný údaj z absolvování.</p>
   <div className="training-editor-fields">
    <div className="training-editor-field"><span>Sport</span><AppSelect label="Sport tréninku" value={category} options={Object.entries(sports).map(([value,label])=>({value,label}))} onChange={v=>{setCategory(v as typeof category);setClassificationDirty(true);}}/></div>
    <div className="training-editor-field"><span>Zařazení</span><AppSelect label="Zařazení" value={schedule} options={[{value:"one-off",label:"Jednorázový"},{value:"regular",label:"Pravidelný"}]} onChange={v=>{setSchedule(v);setClassificationDirty(true);}}/></div>
    <div className="training-editor-field"><span>Plánovaná náročnost</span><AppSelect label="Plánovaná náročnost" value={effort} options={[{value:"",label:"Automatická"},...efforts.map(v=>({value:v,label:v}))]} onChange={v=>{setEffort(v);setClassificationDirty(true);}}/></div>
    <label className="training-editor-field">Plánovaná délka (min)<input id={fieldId("minutes")} {...errorAttrs("minutes")} type="number" min="0" max="1440" step="any" value={minutes} onChange={e=>{setMinutes(e.target.value);setClassificationDirty(true);}}/>{errorText("minutes")}</label>
   </div>
   <fieldset><legend>Zaměření</legend>{focuses.map(v=><label key={v} className="check-label"><input type="checkbox" checked={focus.includes(v)} onChange={e=>{setFocus(old=>e.target.checked?[...old,v]:old.filter(x=>x!==v));setClassificationDirty(true);}}/>{v}</label>)}</fieldset>
   <fieldset><legend>Partie</legend>{bodyAreas.map(v=><label key={v} className="check-label"><input type="checkbox" checked={areas.includes(v)} onChange={e=>{setAreas(old=>e.target.checked?[...old,v]:old.filter(x=>x!==v));setClassificationDirty(true);}}/>{v}</label>)}</fieldset>
  </>)}
  {fold("Skupina variant",<>
   <p className="muted">Varianty se stejným ID skupiny a kategorií se na Dnes doporučují společně. Silové plány nadále používají střídání. Prázdné ID ponechá automatické rozpoznání.</p>
   <div className="training-editor-fields">
    <label className="training-editor-field">ID skupiny<input value={groupId} onChange={e=>{setGroupId(e.target.value);setGroupDirty(true);}}/></label>
    <label className="training-editor-field">Název skupiny<input id={fieldId("group-label")} {...errorAttrs("group-label")} value={groupLabel} onChange={e=>{setGroupLabel(e.target.value);setGroupDirty(true);}}/>{errorText("group-label")}</label>
    <label className="training-editor-field">Délka varianty (min)<input id={fieldId("group-minutes")} {...errorAttrs("group-minutes")} type="number" min="0" max="1440" step="any" value={groupMinutes} onChange={e=>{setGroupMinutes(e.target.value);setGroupDirty(true);}}/>{errorText("group-minutes")}</label>
    <div className="training-editor-field"><span>Zaměření zátěže</span><AppSelect label="Zaměření zátěže" value={groupArea} options={[{value:"general",label:"Celková"},{value:"upper",label:"Horní část těla"},{value:"lower",label:"Dolní končetiny"}]} onChange={v=>{setGroupArea(v);setGroupDirty(true);}}/></div>
   </div>
  </>)}
 </>;

 return <section className="training-editor">
  <header className="training-editor-header">
   <h1 ref={heading} tabIndex={-1}>{initial?"Upravit v JSON":"Nový trénink"}</h1>
   {!advanced&&<button type="button" className="icon-button" aria-label="Pokročilé možnosti" aria-expanded={options} aria-controls={fieldId("options")} onClick={()=>setOptions(value=>!value)}><Ellipsis size={20} aria-hidden="true"/></button>}
  </header>
  {!advanced&&<div id={fieldId("options")} hidden={!options} className="training-editor-json-options">
   <p className="muted">JSON můžeš připravit z aktuálního formuláře nebo vložit vlastní dokument. Formulář zůstane rozpracovaný.</p>
   {raw!==undefined&&<button className="secondary" type="button" onClick={()=>openJson(raw,rawEdited)}>Pokračovat v rozpracovaném JSON</button>}
   <button className="secondary" type="button" onClick={()=>void generateJson()}>Vytvořit JSON z formuláře</button>
   {raw===undefined&&<button className="secondary" type="button" onClick={()=>openJson("")}>Začít s prázdným JSON</button>}
  </div>}
  {advanced?<div className="training-editor-json">
   {!initial&&<p className="muted">Uložení v tomto režimu použije dokument OpenSet JSON.</p>}
   {initial&&(classificationDirty||groupDirty)&&<p className="muted">Změny v kategorizaci a skupině variant se při uložení použijí i v dokumentu JSON.</p>}
   <label className="training-editor-field">OpenSet JSON
    <textarea id={fieldId("json")} {...errorAttrs("json")} rows={18} spellCheck={false} value={raw??""} onChange={e=>{setRaw(e.target.value);setRawEdited(true);setIssue(undefined);}}/>
    {errorText("json")}
   </label>
   {!initial&&<button className="secondary" type="button" onClick={()=>void returnToForm()}>Zpět k formuláři</button>}
  </div>:<>
   <label className="training-editor-field">Název
    <input id={fieldId("name")} {...errorAttrs("name")} value={name} onChange={e=>{setName(e.target.value);if(issue?.field==="name")setIssue(undefined);}}/>
    {errorText("name")}
   </label>
   {rows.map((row,index)=>{
    const expanded=open===row.id;
    const exercise=library.exercises.find(item=>item.id===row.exercise);
    const label=exercise?content.name(exercise,library.id):`Cvik ${index+1}`;
    const target=row.max.trim()&&row.max!==row.min?`${row.min}–${row.max}`:row.min;
    const summary=`${row.sets} × ${target} ${types[row.mode].unit}${row.load.trim()?` · ${row.load} kg`:""} · ${Number(row.rest)} s pauza`;
    const exerciseKey=`${row.id}-exercise`;
    const matches=expanded?content.matching(row.query,library.id):undefined;
    return <article className="training-editor-row" key={row.id}>
     <h2><button type="button" id={fieldId(`${row.id}-toggle`)} className="training-editor-toggle" aria-label={(expanded?"Sbalit ":"Rozbalit ")+label} aria-expanded={expanded} aria-controls={expanded?fieldId(`${row.id}-fields`):undefined} onClick={()=>setOpen(expanded?undefined:row.id)}>
      <span>{label}{!expanded&&exercise&&<small>{summary}</small>}</span><ChevronDown size={16} aria-hidden="true"/>
     </button></h2>
     {expanded&&<div id={fieldId(`${row.id}-fields`)} className="training-editor-row-fields">
      <label className="training-editor-field">Vyhledat cvik
       <input id={fieldId(`${row.id}-search`)} type="search" value={row.query} onChange={e=>edit(row.id,{query:e.target.value})}/>
      </label>
      <div id={fieldId(exerciseKey)} {...errorAttrs(exerciseKey)} role="group" aria-label="Výběr cviku">
       <AppSelect label={`Cvik ${index+1}`} value={row.exercise} options={[{value:"",label:"Vyber cvik"},...library.exercises.filter(item=>item.id===row.exercise||matches?.(item)).map(item=>({value:item.id,label:content.name(item,library.id)}))]} onChange={value=>edit(row.id,{exercise:value})}/>
       {errorText(exerciseKey)}
      </div>
      <div className="training-editor-fields">
       {number(row,"sets","Počet sérií","1")}
       <div className="training-editor-field"><span>Typ</span><AppSelect label="Typ" value={row.mode} options={Object.entries(types).map(([value,{label}])=>({value,label}))} onChange={value=>void changeType(row,value as Row["mode"])}/></div>
       {number(row,"min",row.mode==="reps"?"Cíl / minimum":`Cíl / minimum (${types[row.mode].unit})`,row.mode==="reps"?"1":"any")}
       {number(row,"max",row.mode==="reps"?"Maximum":`Maximum (${types[row.mode].unit})`,row.mode==="reps"?"1":"any")}
       {number(row,"load","Zátěž (kg)")}
       {number(row,"rest","Pauza (s)")}
      </div>
      {rows.length>1&&<button type="button" className="secondary training-editor-remove" onClick={()=>remove(row.id)}>Odstranit cvik</button>}
     </div>}
    </article>;
   })}
   <button type="button" className="secondary training-editor-add" onClick={add}><Plus size={16} aria-hidden="true"/>Přidat cvik</button>
  </>}
  {(!advanced||initial)&&metadata}
  {errorText("save")}
  <div className="training-editor-actions">
   <button type="button" className="secondary" disabled={disabled} onClick={cancel}>Zrušit</button>
   <button id={fieldId("save")} type="button" className="primary" disabled={disabled} onClick={()=>void save()}>{pending?"Ukládám…":"Uložit trénink"}</button>
  </div>
 </section>;
}
