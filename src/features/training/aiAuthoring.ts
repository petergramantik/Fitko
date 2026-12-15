import {getExercise} from "../../data/exercises";
import {migrateLegacyPlan,icon} from "./legacyMigration";
import {compileAuthoringPlan,exerciseFromPackage,parseAuthoring,validateExerciseDocument} from "../../domain/fitkoAuthoring";
export async function catalogExercise(id:string){
 const ex=getExercise(id);if(!ex?.technique)throw Error("Neznámý nebo nekonkrétní katalogový cvik: "+id);
 const archive=await migrateLegacyPlan({id:crypto.randomUUID(),name:ex.name,exercises:[{id:crypto.randomUUID(),exerciseId:id,name:ex.name,sets:1,reps:"1"}]});
 const {manifest}=await import("../../domain/fitkoV2").then(m=>archive.arrayBuffer().then(b=>m.decodeFitkoV2(new Uint8Array(b))));
 return exerciseFromPackage(archive,manifest.exercises[0].id);
}
export async function authoringArchive(file:File){
 if(file.size>70*1024**2)throw Error("Příliš velký dokument");
 return compileAuthoringPlan(parseAuthoring(await file.text()),catalogExercise,await icon("general"));
}
export async function readExerciseFile(file:File){
 if(file.size>70*1024**2)throw Error("Příliš velký dokument");
 return validateExerciseDocument(parseAuthoring(await file.text()),await icon("general"));
}
