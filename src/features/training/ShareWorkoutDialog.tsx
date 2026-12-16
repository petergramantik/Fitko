import {useLanguage} from "../../components/ContentLanguage";
import {useEffect,useState} from "react";
import {Download,Share2,Copy} from "lucide-react";
import {AppModal} from "../../components/AppDialog";
import {makeWorkoutShare,shareFile,saveShareFile,workoutShareText,type ShareItem} from "../../domain/workoutShare";
export function ShareWorkoutDialog({title,selected,all,onClose}:{title:string;selected:ShareItem;all:ShareItem[];onClose:()=>void}){
 const {content}=useLanguage();
 const [group,setGroup]=useState(false),[prepared,setPrepared]=useState<{key:boolean;file:File;text:string}>(),[message,setMessage]=useState(""),[error,setError]=useState("");
 const items=group?all:[selected];
 useEffect(()=>{let alive=true;setPrepared(undefined);setError("");setMessage("");void makeWorkoutShare(items).then(bundle=>{if(alive)setPrepared({key:group,file:shareFile(bundle,title),text:workoutShareText(items,content.name)});}).catch(e=>{if(alive)setError(e instanceof Error?e.message:String(e));});return()=>{alive=false;};},[group,selected,all,title,content]);
 const file=prepared?.key===group?prepared.file:undefined,text=prepared?.key===group?prepared.text:undefined;
 const canShare=(()=>{try{return !!file&&typeof navigator.share==="function"&&typeof navigator.canShare==="function"&&navigator.canShare({files:[file]});}catch{return false;}})();
 async function nativeShare(){if(!file||!canShare)return;try{await navigator.share({files:[file],title});setMessage("Soubor předán ke sdílení.");}catch(e){if(e instanceof Error&&e.name==="AbortError")return;setError("Přímé sdílení se nezdařilo. Ulož soubor a odešli jej ručně.");}}
 async function copy(){if(text===undefined)return;try{await navigator.clipboard.writeText(text);setMessage("Rozpis zkopírován.");}catch{setMessage("Automatické kopírování není dostupné. Vyber a zkopíruj text níže.");}}
 return <AppModal title="Sdílet trénink" onClose={onClose}><b>{title}</b>{all.length>1&&<div className="training-type-row" role="group" aria-label="Rozsah sdílení"><button aria-pressed={!group} className={!group?"selected":""} onClick={()=>setGroup(false)}>Vybraná varianta</button><button aria-pressed={group} className={group?"selected":""} onClick={()=>setGroup(true)}>Celá skupina ({all.length})</button></div>}<p className="muted">Sdílí se definice tréninku a použité cviky, nikoli historie, kalendář nebo zdravotní data. Vlastní text poznámek zůstává součástí tréninku.</p>
 {error&&<p role="alert">{error}</p>}{!file&&!error&&<p role="status">Připravuji soubor…</p>}
 <button className="fit-share-action" disabled={!file} onClick={()=>{if(file)saveShareFile(file);}}><Download size={22}/><span><b>Uložit soubor Fitko</b><small>Importovatelný soubor .fitko.json</small></span></button>
 <button className="fit-share-action" disabled={!canShare} onClick={()=>void nativeShare()}><Share2 size={22}/><span><b>Sdílet soubor</b><small>{canShare?"Messenger, WhatsApp a další aplikace":"Přímé sdílení není na tomto zařízení dostupné"}</small></span></button>
 <button className="fit-share-action" disabled={text===undefined} onClick={()=>void copy()}><Copy size={22}/><span><b>Kopírovat jako text</b><small>Čitelný rozpis cviků a intervalů</small></span></button>
 {message&&<p role="status">{message}</p>}{text!==undefined&&<details><summary>Náhled textu</summary><textarea aria-label="Text tréninku" readOnly rows={8} value={text}/></details>}</AppModal>;
}
