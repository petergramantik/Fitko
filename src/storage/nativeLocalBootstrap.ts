import type {Data} from "../domain/data.ts";
import {validateData} from "../dataValidation.js";
export const LOCAL_KEY="fitko-data-v1";
export const PREVIOUS_KEY=LOCAL_KEY+"-before-openset";
export const emptyNativeInstallation:Data={planFormat:3,workouts:[],sessions:[],timedPlans:[],draft:null,timedDraft:null,events:[],measurements:[],health:[],nutrition:[]};
/** Preserve personal data and detach retired training references. Do not convert
 * prescriptions or execution history; the owner will recreate plans from exports.
 * Original raw data and the old IndexedDB are not deleted. */
export function personalDataOnly(value:unknown):Data{
 const validated=validateData(value,{...emptyNativeInstallation,planFormat:undefined});
 return validateData({...validated,planFormat:3,workouts:[],sessions:[],timedPlans:[],draft:null,timedDraft:null,coachAuto:false,events:validated.events.map(({portablePlan,workoutId,...e})=>e)},emptyNativeInstallation);
}
export function bootstrapNative(){
 const work=()=>{
  const raw=localStorage.getItem(LOCAL_KEY);
  if(raw===null){localStorage.setItem(LOCAL_KEY,JSON.stringify({...emptyNativeInstallation,schemaVersion:1}));return;}
  const value=JSON.parse(raw);
  if(value.planFormat===3){validateData(value,emptyNativeInstallation);return;}
  const next=personalDataOnly(value);
  // Preserve the original once; no write to current data if backup fails.
  if(localStorage.getItem(PREVIOUS_KEY)===null)localStorage.setItem(PREVIOUS_KEY,raw);
  localStorage.setItem(LOCAL_KEY,JSON.stringify(next));
 };
 return navigator.locks?navigator.locks.request(LOCAL_KEY,work):Promise.resolve().then(work);
}
