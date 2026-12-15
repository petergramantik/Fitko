import {exerciseDatabase} from "../src/data/exercises.ts";
import type {Plugin} from "vite";
export function publicCatalog():Plugin{
 return {name:"fitko-public-catalog",apply:"build",generateBundle(){
 const exercises=Object.entries(exerciseDatabase).filter(([,e])=>!!e.technique).map(([id,e])=>({id,name:e.name,equipment:e.equipment,muscles:e.muscles,aliases:e.aliases??[],alternatives:e.alternatives,defaultLoad:e.defaultLoad,perSide:e.perSide,repetitionUnit:e.repetitionUnit}));
 this.emitFile({type:"asset",fileName:"spec/catalog.json",source:JSON.stringify({format:"fitko-public-catalog",version:"1.0.0",exercises},null,2)+"\n"});
 }};
}
