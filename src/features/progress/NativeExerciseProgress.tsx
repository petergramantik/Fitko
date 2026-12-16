import {useLanguage} from "../../components/ContentLanguage";
import {AppSelectField} from "../../components/AppDialog";
import {useMemo,useState} from "react";
import {nativeProgress,nativeMetricLabel} from "../../domain/opensetProgress";
import type {StoredExecution} from "../../domain/opensetStore";
import {TrendChart,fmtNumber} from "../../components/TrendChart";
export function NativeExerciseProgress({runs}:{runs:StoredExecution[]}){
 const {content}=useLanguage();
 const groups=useMemo(()=>nativeProgress(runs,content.name),[runs,content]),[exercise,setExercise]=useState(""),[metric,setMetric]=useState("");
 const selected=groups.get(exercise)??groups.values().next().value;
 const m=selected?.metrics.find(x=>x.key===metric)??selected?.metrics.find(x=>x.dimension==="load")??selected?.metrics[0];
 const record=m?.points.length?(m.lowerIsBetter?Math.min(...m.points.map(p=>p.value)):Math.max(...m.points.map(p=>p.value))):undefined;
 return <article className="panel"><h2>Výkon po cvicích</h2>{selected&&m?<><label>Cvik<AppSelectField value={groups.has(exercise)?exercise:groups.keys().next().value} onChange={e=>{setExercise(e.target.value);setMetric("");}}>{[...groups].map(([id,g])=><option key={id} value={id}>{g.name}</option>)}</AppSelectField></label><label>Sledovaná veličina<AppSelectField value={m.key} onChange={e=>setMetric(e.target.value)}>{selected.metrics.map(x=><option key={x.key} value={x.key}>{nativeMetricLabel(x.dimension)} {x.unit}</option>)}</AppSelectField></label>{record!==undefined&&<p>Nejlepší zaznamenaná hodnota: <strong>{fmtNumber(record)} {m.unit}</strong></p>}<TrendChart points={m.points} label={nativeMetricLabel(m.dimension)} unit={m.unit}/></>:<p className="muted">Po uložení tréninku se tu zobrazí výsledky za jednotlivé cviky.</p>}</article>;
}
