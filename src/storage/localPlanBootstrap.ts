import {initial as previousInitial} from "../data/initial";
import {validateData,migrateLegacyDraft} from "../dataValidation.js";
import {today} from "../domain/date";
import {timedPlans} from "../data/timedRoutines";
import {migrateLegacyPlan} from "../features/training/legacyMigration";
import {migrateInstallation,type InstallationSource} from "../domain/localPlanBootstrap";
import {localPlanMigrationJournal,stageLocalPlanMigration,getPackage,activeRun,completeLocalPlanMigration,pendingFullRestore} from "../domain/fitkoV2Store";
import type {Data} from "../domain/data";
const KEY="fitko-data-v1",DRAFT_KEY=KEY+"-draft";
export const emptyInstallation:Data={planFormat:2,workouts:[],timedPlans:[],sessions:[],events:[],measurements:[],health:[],nutrition:[],draft:null,timedDraft:null};
function read():InstallationSource|undefined{
 const raw=localStorage.getItem(KEY),draftRaw=localStorage.getItem(DRAFT_KEY);
 if(raw===null&&draftRaw===null)return undefined;
 const data=raw===null?structuredClone(previousInitial):validateData(JSON.parse(raw),previousInitial);
 if(data.planFormat===2)return {raw,draftRaw,data,plans:[]};
 if(draftRaw!==null&&data.draft===undefined)data.draft=migrateLegacyDraft(JSON.parse(draftRaw),data.workouts,today());
 return {raw,draftRaw,data,plans:[...data.workouts,...timedPlans(data)]};
}
export function bootstrapLocalPlans(){
 const work=async()=>{
  const source=read();
  // Already-converted installations can enter Settings and recover interrupted restores.
  if(await pendingFullRestore()){
   if(source?.data.planFormat===2||!source)return "already-current" as const;
   throw Error("Nejprve je nutné vyřešit přerušenou obnovu dat. Původní data nebyla změněna.");
  }
  if(!source){
   // Establish the format marker before rendering, without ever materializing the old seed.
   localStorage.setItem(KEY,JSON.stringify({...emptyInstallation,schemaVersion:1}));
   return "fresh" as const;
  }
  return migrateInstallation({read,journal:localPlanMigrationJournal,stage:stageLocalPlanMigration,getPackage,active:activeRun,convert:migrateLegacyPlan,
   commit:(source,next)=>{
    if(localStorage.getItem(KEY)!==source.raw||localStorage.getItem(DRAFT_KEY)!==source.draftRaw)throw Error("Místní data se změnila v jiné kartě.");
    const checked=validateData(next,emptyInstallation);
    localStorage.setItem(KEY,JSON.stringify(checked));
    // The new document explicitly stores a null draft, so a failed removal
    // cannot cause the old separate draft to become active again.
    try{localStorage.removeItem(DRAFT_KEY);}catch{/* already superseded */}
   },
   complete:j=>completeLocalPlanMigration(j.sourceHash,j.draftHash)
  });
 };
 return navigator.locks?navigator.locks.request(KEY,work):work();
}
