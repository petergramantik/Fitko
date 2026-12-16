import {ContentLanguageProvider} from "./components/ContentLanguage";
import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import {AppDialogProvider} from "./components/AppDialog";
import { bootstrapNative,PREVIOUS_KEY } from "./storage/nativeLocalBootstrap";
import { downloadBackup } from "./storage/useLocalData";
import "./style.css";
const root=createRoot(document.getElementById("root")!);
function boot(){
 root.render(<main className="page-section"><section className="panel" role="status"><h1>Fitko</h1><p>Ověřuji místní data…</p></section></main>);
 void bootstrapNative().then(()=>{
  root.render(<React.StrictMode><AppDialogProvider><ContentLanguageProvider><App/></ContentLanguageProvider></AppDialogProvider></React.StrictMode>);
 }).catch(error=>{
  const message=error instanceof Error?error.message:"Místní úložiště není dostupné.";
  // Do not mount any writable screen until migration succeeds.
  root.render(<main className="page-section"><section className="panel"><h1>Fitko – místní data</h1><p role="alert">{message}</p><p>Převod nebyl dokončen. Původní data se nesmí přepsat. Zavři ostatní karty Fitko a zopakuj kontrolu.</p><button className="primary" onClick={boot}>Zopakovat kontrolu</button><button className="secondary" onClick={async()=>{try{const saved=localStorage.getItem(PREVIOUS_KEY);const raw=localStorage.getItem("fitko-data-v1"),draftRaw=localStorage.getItem("fitko-data-v1-draft");downloadBackup(JSON.stringify({raw,draftRaw,saved}),"fitko-zachrana-migrace.json");}catch{const message=document.getElementById("migration-rescue-error");if(message)message.textContent="Záchrannou kopii nelze načíst."; }}}>Stáhnout místní záchrannou kopii</button><p id="migration-rescue-error" role="alert"/></section></main>);
 });
}
boot();
