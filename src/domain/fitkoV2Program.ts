import type { Manifest } from "./fitkoV2.ts";
export type ProgramStep={key:string;block:Manifest;set?:number;sets?:number};
export function expandProgram(blocks:Manifest[]):ProgramStep[]{
 const out:ProgramStep[]=[];
 const add=(s:ProgramStep)=>{if(out.length>=2000)throw Error("Příliš mnoho kroků");out.push(s);};
 function visit(list:Manifest[],prefix:string,depth:number){if(depth>5)throw Error("Příliš hluboké opakování");for(const b of list){const key=prefix+b.id;if(b.type==="repeat"){for(let n=0;n<b.repeatCount;n++)visit(b.blocks,key+"/"+n+"/",depth+1);}else if(b.type==="sets"){for(let n=1;n<=b.sets;n++){add({key:key+"/"+n,block:b,set:n,sets:b.sets});if(n<b.sets&&b.restSec)add({key:key+"/"+n+"/rest",block:{type:"timed",phase:"rest",title:"Pauza",durationSec:b.restSec}});}}else add({key,block:b});}}
 visit(blocks,"",0);return out;
}
