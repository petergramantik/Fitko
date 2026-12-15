import {useEffect,useMemo,useState} from "react";
import {loadCatalog,loadBuiltInPlus,localized,type Catalog,type LoadedPlus} from "../../domain/opensetCatalog";
import type {BaseExercise} from "../../domain/fitplus";
import {PlusGuide} from "./PlusGuide";
const normalize=(s:string)=>s.toLocaleLowerCase("cs").normalize("NFD").replace(/\p{Mark}/gu,"");
function Entry({exercise,catalog}:{exercise:BaseExercise;catalog:Catalog}){
 const [open,setOpen]=useState(false),[plus,setPlus]=useState<LoadedPlus>(),[error,setError]=useState("");
 const hasPlus=Object.hasOwn(catalog.index.plus,exercise.id);
 useEffect(()=>{if(!open||!hasPlus)return;let alive=true;void loadBuiltInPlus(catalog,exercise).then(p=>{if(alive)setPlus(p);}).catch(e=>{if(alive)setError(e.message);});return()=>{alive=false;};},[open,hasPlus,catalog,exercise]);
 return <details className="exercise-guide library-exercise" onToggle={e=>setOpen(e.currentTarget.open)}><summary><span>{localized(exercise.name)} {hasPlus&&" · PLUS"}</span></summary>{open&&<div className="guide-body"><p>{localized(exercise.description)}</p><p>Vybavení: {exercise.equipment?.join(", ")||"Bez vybavení / neuvedeno"}</p><p>Svaly: {exercise.target_muscles?.join(", ")||"Neuvedeno"}</p><p className="muted">{exercise.id} · {catalog.index.provenance.exercises[exercise.id]?.provider}</p>{error&&<p role="status">{error}</p>}{plus&&<PlusGuide plus={plus}/>}</div>}</details>;
}
export function ExerciseLibrary(){
 const [catalog,setCatalog]=useState<Catalog>(),[error,setError]=useState(""),[query,setQuery]=useState(""),[limit,setLimit]=useState(60);
 useEffect(()=>{let alive=true;void loadCatalog().then(c=>{if(alive)setCatalog(c);}).catch(e=>{if(alive)setError(e.message);});return()=>{alive=false;};},[]);
 const entries=useMemo(()=>{const terms=normalize(query.trim()).split(/\s+/);return (catalog?.library.exercises??[]).filter(e=>{const s=normalize([localized(e.name),localized(e.name,"en"),e.id,...(e.equipment??[]),...(e.target_muscles??[])].join(" "));return terms.every(t=>s.includes(t));});},[query,catalog]);
 return <section className="page-section"><h1>Knihovna cviků</h1><div className="panel"><label className="stack-label technique-search">Vyhledat cvik<input type="search" value={query} onChange={e=>{setQuery(e.target.value);setLimit(60);}}/></label>{error&&<p role="alert">{error}</p>}{!catalog&&!error&&<p>Načítání knihovny…</p>}{catalog&&<><p className="muted">{entries.length} z {catalog.library.exercises.length} cviků · OpenSet</p>{entries.slice(0,limit).map(e=><Entry key={e.id} exercise={e} catalog={catalog}/>)}{entries.length>limit&&<button className="secondary" onClick={()=>setLimit(n=>n+60)}>Zobrazit další</button>}</>}</div></section>;
}
