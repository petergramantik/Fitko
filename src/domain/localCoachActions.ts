import type {Data} from "./data.ts";
import {getPackage,listPackages,listRuns,commitCoachedPackage,lastProgressionUndo,lastAutomaticProgressionWeek} from "./fitkoV2Store.ts";
import {automaticProgressionWeek,localProgression,applyLocalProgression,reverseLocalProgression,type LocalProgression} from "./localPlanProgression.ts";
import {validateData} from "../dataValidation.js";
const key="fitko-data-v1";
function withData<T>(fallback:Data,work:(data:Data)=>Promise<T>){
 const run=()=>{const raw=localStorage.getItem(key),data=raw===null?fallback:validateData(JSON.parse(raw),fallback);if(data.planFormat!==2)throw Error("Místní data nejsou připravena.");return work(data);};
 return navigator.locks?navigator.locks.request(key,run):run();
}
export const applyCoachSuggestion=(data:Data,date:string,s:LocalProgression)=>withData(data,async current=>{
 const p=await getPackage(s.packageId);if(!p)throw Error("Plán není dostupný.");
 const match=localProgression(current,[p],await listRuns(),date).find(v=>v.runId===s.runId&&v.variantId===s.variantId&&v.blockId===s.blockId&&v.weight===s.weight&&v.revision===s.revision);
 if(!match)throw Error("Výsledky nebo plán se mezitím změnily.");
 await commitCoachedPackage(p,applyLocalProgression(p,match),{suggestion:match});
});
export const undoCoachSuggestion=(data:Data)=>withData(data,async()=>{
 const undo=await lastProgressionUndo();if(!undo)throw Error("Není dostupná změna k vrácení.");
 const p=await getPackage(undo.suggestion.packageId);if(!p||p.versionToken!==undo.versionToken)throw Error("Plán byl po změně upraven.");
 await commitCoachedPackage(p,reverseLocalProgression(p,undo.suggestion),{suggestion:undo.suggestion,undo});
});
export const automaticCoachProgression=(data:Data,date:string)=>withData(data,async current=>{
 const week=automaticProgressionWeek(current,date);if(!week||await lastAutomaticProgressionWeek()===week)return false;
 const plans=await listPackages(),runs=await listRuns();
 const suggestion=localProgression(current,plans,runs,date)[0];if(!suggestion)return false;
 const p=plans.find(p=>p.id===suggestion.packageId)!;
 await commitCoachedPackage(p,applyLocalProgression(p,suggestion),{suggestion,week});return true;
});
