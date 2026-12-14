import {sha256,validateAssets,type Manifest} from "./fitkoV2.ts";
const mimeExtensions:Record<string,string>={"image/png":"png","image/jpeg":"jpg","image/webp":"webp","image/gif":"gif","video/mp4":"mp4","video/webm":"webm"};
export async function makeMediaAsset(bytes:Uint8Array,mime:string,role:"icon"|"technique",alt:string,id=crypto.randomUUID()):Promise<Manifest>{
 const ext=mimeExtensions[mime];if(!Object.hasOwn(mimeExtensions,mime)||!ext||role==="icon"&&!mime.startsWith("image/"))throw Error("Nepodporovaný typ média");
 if(!bytes.length||bytes.length>(mime.startsWith("image/")?8:30)*1024**2)throw Error("Překročen limit média");
 if(!/^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/.test(id)||!alt.trim()||alt.length>1000)throw Error("Neplatné ID nebo popis média");
 const asset={id,path:"assets/"+id+"."+ext,mime,role,alt:alt.trim(),bytes:bytes.length,sha256:await sha256(bytes)};
 await validateAssets({assets:[asset]},new Map([[asset.path,bytes],["manifest.json",new Uint8Array()]]));return asset;
}
export function attachVisual(m:Manifest,item:Manifest):Manifest{
 const old=m.extensions?.["cz.fitko.visual"];
 if(old&&old.version!=="1.0.0")throw Error("Novější verzi grafických metadat nelze upravovat");
 const items=old?.items??[];
 const order=Math.max(-1,...items.filter((x:Manifest)=>x.exerciseId===item.exerciseId&&x.module===item.module).map((x:Manifest)=>x.order))+1;
 return {...m,extensions:{...m.extensions,"cz.fitko.visual":{...old,version:"1.0.0",items:[...items,{...item,order}]}}};
}
