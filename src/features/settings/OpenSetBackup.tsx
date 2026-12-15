import {useEffect,useState} from "react";
import type {useLocalData} from "../../storage/useLocalData";
import {downloadBackup} from "../../storage/useLocalData";
import {encodeOpenSetBackup,decodeOpenSetBackup,MAX_OPENSET_BACKUP,type NativeBackup} from "../../domain/opensetBackup";
import {snapshotOpenSet,replaceOpenSetSnapshot,rollbackOpenSetRestore,acknowledgeOpenSetRestore,openSetRecovery,emptyOpenSetSnapshot,type Recovery} from "../../domain/opensetStore";
import {validateData} from "../../dataValidation.js";
import {emptyInstallation} from "../../storage/localPlanBootstrap";
export function OpenSetBackup({storage,date}:{storage:ReturnType<typeof useLocalData>;date:string}){
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(""),[recovery,setRecovery]=useState<Recovery>();
 const refresh=async()=>setRecovery(await openSetRecovery());
 useEffect(()=>{void refresh().catch(e=>setMessage(e.message));},[]);
 async function act(fn:()=>Promise<unknown>){setBusy(true);setMessage("");try{await fn();}catch(e){setMessage(e instanceof Error?e.message:String(e));}finally{await refresh().catch(()=>{});setBusy(false);}}
 async function restore(b:NativeBackup){if(!confirm("Nahradit osobní data a všechny nové OpenSet tréninky, knihovny, výsledky a Plus balíčky?"))return;
  await replaceOpenSetSnapshot(b.snapshot,structuredClone(storage.data));
  if(!await storage.write(()=>b.data,true)){await rollbackOpenSetRestore();throw Error("Osobní data nelze obnovit. Předchozí kopie je zachována.");}
  await acknowledgeOpenSetRestore();setMessage("Záloha obnovena.");
 }
 return <div className="panel backup"><h2>Úplná záloha OpenSet</h2><p className="muted">Soukromá záloha osobních údajů, nových OpenSet tréninků, historie, knihoven a Plus balíčků. Staré FITKO 2.0 balíčky v této vývojové verzi zálohuj samostatně.</p>
 {recovery&&<div role="alert"><p>Obnova byla přerušena. Zápisy OpenSet jsou dočasně blokované.</p><button disabled={busy} onClick={()=>void act(async()=>downloadBackup(await encodeOpenSetBackup(recovery),"fitko-openset-predchozi.json"))}>Stáhnout předchozí stav</button><button disabled={busy} onClick={()=>void act(async()=>{if(!confirm("Vrátit stav před obnovou?"))return;await rollbackOpenSetRestore();if(!await storage.write(()=>recovery.data,true))throw Error("Osobní údaje nelze obnovit");await acknowledgeOpenSetRestore();setMessage("Předchozí stav obnoven.");})}>Vrátit předchozí stav</button></div>}
 <button className="primary" disabled={busy||!!recovery||storage.raw!==null} onClick={()=>void act(async()=>{downloadBackup(await encodeOpenSetBackup({data:structuredClone(storage.data),snapshot:await snapshotOpenSet(),createdAt:Date.now()}),"fitko-openset-zaloha-"+date+".json");setMessage("Záloha připravena.");})}>Exportovat úplnou zálohu OpenSet</button>
 <label className="secondary file-button">Importovat zálohu OpenSet<input type="file" accept=".json,application/json" disabled={busy||!!recovery} onChange={e=>{const f=e.target.files?.[0];e.target.value="";if(f)void act(async()=>{if(f.size>MAX_OPENSET_BACKUP)throw Error("Záloha je příliš velká");await restore(await decodeOpenSetBackup(await f.text(),v=>validateData(v,emptyInstallation)));});}}/></label>
 <button disabled={busy||!!recovery||storage.raw!==null} onClick={()=>void act(()=>restore({data:structuredClone(emptyInstallation),snapshot:emptyOpenSetSnapshot(),createdAt:Date.now()}))}>Vymazat nová místní data</button>{message&&<p role="status">{message}</p>}</div>;
}
