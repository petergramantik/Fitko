import type {Manifest} from "./fitkoV2.ts";
export type VisualItem={exerciseId:string;module:"phase"|"error"|"muscles"|"detail";assetId:string;order:number;view:string;side?:string;caption:string;pairId?:string;correctness?:"correct"|"incorrect";correction?:string;muscleRoles?:{name:string;role:"primary"|"secondary"|"stabilizer"|"stretch"}[];expertConsultationRecommended?:boolean;sourceReferences?:string[]};
const plain=(x:unknown):x is Record<string,unknown>=>x!==null&&typeof x==="object"&&!Array.isArray(x);
const text=(x:unknown,max=1000):x is string=>typeof x==="string"&&x.trim().length>0&&x.length<=max;
const invalid=(why:string):never=>{throw Error("FITKO Visual: "+why);};
export function visualItems(m:Manifest):VisualItem[]{
 const ext=m.extensions?.["cz.fitko.visual"];if(ext===undefined)return [];
 if(!plain(ext))return invalid("Neplatné rozšíření");
 if(ext.version!=="1.0.0")return []; // unknown optional revision is not rendered
 if(!Array.isArray(ext.items)||ext.items.length>499)return invalid("Neplatné obrazové položky");
 const exercises=new Set(m.exercises.map((e:Manifest)=>e.id)),assets=new Map<string,Manifest>(m.assets.map((a:Manifest)=>[a.id,a]));
 const technique=new Set(m.exercises.flatMap((e:Manifest)=>e.technique.map((t:Manifest)=>t.assetId)));
 const pairs=new Map<string,VisualItem[]>(),seen=new Set<string>(),wrong=new Set<string>(),safe=new Set<string>(),items:VisualItem[]=[];
 for(const raw of ext.items){if(!plain(raw))return invalid("Neplatná položka");const x=raw as unknown as VisualItem;
 if(!exercises.has(x.exerciseId)||!assets.has(x.assetId)||assets.get(x.assetId)?.role!=="technique"||!["phase","error","muscles","detail"].includes(x.module)||!Number.isSafeInteger(x.order)||x.order<0||x.order>499||!text(x.view,100)||!text(x.caption))return invalid("Neplatné metadata ilustrace");
 if(x.expertConsultationRecommended!==undefined&&typeof x.expertConsultationRecommended!=="boolean")return invalid("Neplatné doporučení odborné konzultace");
 if(x.side!==undefined&&!text(x.side,80))return invalid("Neplatná strana");
 const k=JSON.stringify([x.exerciseId,x.module,x.order]);if(seen.has(k))return invalid("Duplicitní pořadí");seen.add(k);
 if(x.sourceReferences!==undefined&&(!Array.isArray(x.sourceReferences)||x.sourceReferences.length>30||!x.sourceReferences.every(y=>text(y))))return invalid("Neplatné zdroje");
 if(x.muscleRoles!==undefined&&(!Array.isArray(x.muscleRoles)||x.muscleRoles.length>100||!x.muscleRoles.every(y=>plain(y)&&text(y.name,150)&&["primary","secondary","stabilizer","stretch"].includes(y.role))))return invalid("Neplatná svalová mapa");
 if(x.module==="error"){if(!text(x.pairId,80)||!["correct","incorrect"].includes(x.correctness??""))return invalid("Neoznačená dvojice chyb");if(x.correctness==="incorrect"){if(!text(x.correction))return invalid("Chybí oprava");wrong.add(x.assetId);}else safe.add(x.assetId);const id=JSON.stringify([x.exerciseId,x.pairId]);pairs.set(id,[...(pairs.get(id)??[]),x]);}
 else {if(x.correctness!==undefined||x.pairId!==undefined)return invalid("Chybový obrázek mimo dvojici");safe.add(x.assetId);}
 items.push(x);}
 for(const a of wrong)if(technique.has(a)||safe.has(a))return invalid("Chybná technika je použita jako správná");
 for(const p of pairs.values())if(p.length!==2||!p.some(x=>x.correctness==="correct")||!p.some(x=>x.correctness==="incorrect")||p[0].view!==p[1].view||p[0].side!==p[1].side||p[0].assetId===p[1].assetId)return invalid("Neúplná nebo neporovnatelná dvojice");
 return items.sort((a,b)=>a.order-b.order);
}
