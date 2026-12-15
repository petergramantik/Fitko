import {useState,useEffect} from "react";
import {OpenSetBackup} from "./OpenSetBackup";
import {FullBackup} from "./FullBackup";
import {downloadBackup,type useLocalData} from "../../storage/useLocalData";
import {localPlanMigrationSource} from "../../domain/fitkoV2Store";
import {applicationShareUrl} from "../../domain/localBackupUpgrade";
export function LocalSettings({storage,date}:{storage:ReturnType<typeof useLocalData>;date:string}){
 const [message,setMessage]=useState(""),[recovery,setRecovery]=useState<{raw:string|null;draftRaw:string|null}>();
 useEffect(()=>{let mounted=true;void localPlanMigrationSource().then(v=>{if(mounted)setRecovery(v);}).catch(()=>{});return()=>{mounted=false;};},[]);
 async function share(){
  const url=applicationShareUrl(location.href);
  try{if(navigator.share){await navigator.share({title:"FITKO",url});return;}if(navigator.clipboard){await navigator.clipboard.writeText(url);setMessage("Odkaz na aplikaci zkopírován.");return;}setMessage(url);}catch(e){if(!(e instanceof DOMException&&e.name==="AbortError"))setMessage("Odkaz: "+url);}
 }
 return <section className="page-section"><h1>Nastavení</h1><div className="setting-row"><div><strong>Ukládání</strong><p>Lokálně v tomto prohlížeči a zařízení.</p></div><span className="status">{storage.issue?"Vyžaduje pozornost":"Aktivní"}</span></div>
 <div className="panel"><h2>Sdílení aplikace</h2><p>Odkaz obsahuje pouze aplikaci. Tréninkové plány, výsledky, kalendář ani osobní nastavení se nesdílejí. Jednotlivé plány sdílej samostatně ze správy tréninkových plánů.</p><button className="primary" onClick={()=>void share()}>Sdílet aplikaci</button>{message&&<p role="status">{message}</p>}</div>
 <OpenSetBackup storage={storage} date={date}/>
 <FullBackup storage={storage} date={date}/>
 {(storage.raw!==null||recovery)&&<details className="panel"><summary>Záchranná kopie místních dat</summary><p className="muted">Soukromý soubor pro obnovu při potížích. Nesdílej jej s jinými uživateli.</p>{(storage.raw!==null)&&<button onClick={()=>downloadBackup(storage.raw??"","fitko-zachrana.json")}>Stáhnout nečitelná data</button>}{recovery&&<button onClick={()=>downloadBackup(JSON.stringify(recovery),"fitko-zachranna-kopie.json")}>Stáhnout záchrannou kopii</button>}</details>}
 <div className="panel"><h2>Kopie mimo zařízení</h2><p className="muted">Úplnou zálohu můžeš uložit do své soukromé složky na Google Drive.</p><a href="https://drive.google.com/drive/my-drive" target="_blank" rel="noreferrer">Otevřít Google Drive</a></div></section>;
}
