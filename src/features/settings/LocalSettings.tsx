import {AppSelect} from "../../components/AppDialog";
import {useLanguage} from "../../components/ContentLanguage";
import {useState,useEffect} from "react";
import {OpenSetBackup} from "./OpenSetBackup";
import {downloadBackup,type useLocalData} from "../../storage/useLocalData";
import {PREVIOUS_KEY} from "../../storage/nativeLocalBootstrap";

export function LocalSettings({storage,date}:{storage:ReturnType<typeof useLocalData>;date:string}){
 const {choice,change,content}=useLanguage();
 const [languageError,setLanguageError]=useState(false);
 const [message,setMessage]=useState(""),[recovery,setRecovery]=useState<string|null>(null);
 useEffect(()=>{setRecovery(localStorage.getItem(PREVIOUS_KEY));},[]);
 async function share(){
  const clean=new URL(location.href);clean.search="";clean.hash="";clean.username="";clean.password="";const url=clean.href;
  try{if(navigator.share){await navigator.share({title:"FITKO",url});return;}if(navigator.clipboard){await navigator.clipboard.writeText(url);setMessage("Odkaz na aplikaci zkopírován.");return;}setMessage(url);}catch(e){if(!(e instanceof DOMException&&e.name==="AbortError"))setMessage("Odkaz: "+url);}
 }
 return <section className="page-section"><h1>Nastavení</h1><div className="setting-row"><div><strong>Ukládání</strong><p>Lokálně v tomto prohlížeči a zařízení.</p></div><span className="status">{storage.issue?"Vyžaduje pozornost":"Aktivní"}</span></div>
 <div className="panel"><h2>Jazyk obsahu</h2>
 <AppSelect label="Jazyk obsahu" value={choice} onChange={v=>setLanguageError(!change(v))} options={[{value:"auto",label:"Automaticky podle zařízení"},{value:"cs",label:"Čeština"},{value:"en",label:"English"}]}/>
 <p className="muted">Cviky a návody Plus · {content.language==="cs"?"čeština":"English"}. Pokud překlad chybí, zobrazí se dostupný jazyk.</p>
 {languageError&&<p role="alert">Volba platí do obnovení stránky. Uložení se nezdařilo.</p>}</div>
 <div className="panel"><h2>Sdílení aplikace</h2><p>Odkaz obsahuje pouze aplikaci. Tréninkové plány, výsledky, kalendář ani osobní nastavení se nesdílejí. Jednotlivé plány sdílej samostatně ze správy tréninkových plánů.</p><button className="primary" onClick={()=>void share()}>Sdílet aplikaci</button>{message&&<p role="status">{message}</p>}</div>
 <OpenSetBackup storage={storage} date={date}/>
 {(storage.raw!==null||recovery)&&<details className="panel"><summary>Záchranná kopie místních dat</summary><p className="muted">Soukromý soubor pro obnovu při potížích. Nesdílej jej s jinými uživateli.</p>{(storage.raw!==null)&&<button onClick={()=>downloadBackup(storage.raw??"","fitko-zachrana.json")}>Stáhnout nečitelná data</button>}{recovery&&<button onClick={()=>downloadBackup(recovery,"fitko-osobni-data-pred-openset.json")}>Stáhnout záchrannou kopii</button>}</details>}
 <div className="panel"><h2>Kopie mimo zařízení</h2><p className="muted">Úplnou zálohu můžeš uložit do své soukromé složky na Google Drive.</p><a href="https://drive.google.com/drive/my-drive" target="_blank" rel="noreferrer">Otevřít Google Drive</a></div></section>;
}
