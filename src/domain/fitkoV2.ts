import {visualItems} from "./fitkoVisual.ts";
import {schema} from "./fitkoV2Schema.ts";
type Rule={ [key:string]: any };
export type Manifest=Record<string,any>;
const root=schema as Rule;
function fail(msg:string):never{throw Error("FITKO 2: "+msg);}
const object=(x:unknown):x is Record<string,unknown>=>x!==null&&typeof x==="object"&&!Array.isArray(x);
const own=(x:object,k:string)=>Object.hasOwn(x,k);
const limits={zip:50*1024**2,total:100*1024**2,manifest:1024**2,image:8*1024**2,video:30*1024**2};
function check(v:unknown,r:Rule,path:string,depth=0):void{
 if(depth>100)fail("Příliš hluboká struktura");
 const next=(v:unknown,r:Rule,p=path)=>check(v,r,p,depth+1);
 if(r.$ref){const key=r.$ref.split("/").at(-1);next(v,root.$defs[key]);return;}
 if(r.oneOf){let count=0;for(const choice of r.oneOf){try{next(v,choice);count++;}catch{}}if(count!==1)fail(path+" neplatný typ bloku");}
 if(r.const!==undefined&&v!==r.const)fail(path+" neplatná hodnota");
 if(r.enum&&!r.enum.includes(v))fail(path+" neplatná hodnota");
 if(r.type==="object"&&!object(v))fail(path+" není objekt");
 if(r.type==="array"&&!Array.isArray(v))fail(path+" není pole");
 if(r.type==="boolean"&&typeof v!=="boolean")fail(path+" není boolean");
 if(r.type==="string"&&typeof v!=="string")fail(path+" není text");
 if((r.type==="number"||r.type==="integer")&&(typeof v!=="number"||!Number.isFinite(v)||(r.type==="integer"&&!Number.isSafeInteger(v))))fail(path+" není číslo");
 if(typeof v==="number"&&((r.minimum!==undefined&&v<r.minimum)||(r.maximum!==undefined&&v>r.maximum)))fail(path+" mimo rozsah");
 if(typeof v==="string"&&((r.minLength!==undefined&&v.length<r.minLength)||(r.maxLength!==undefined&&v.length>r.maxLength)||(r.pattern&&!new RegExp(r.pattern).test(v))))fail(path+" neplatný text");
 if(Array.isArray(v)){if((r.minItems!==undefined&&v.length<r.minItems)||(r.maxItems!==undefined&&v.length>r.maxItems))fail(path+" neplatná délka");if(r.items)v.forEach((x,i)=>next(x,r.items,path+"."+i));}
 if(object(v)){for(const k of r.required??[])if(!own(v,k))fail(path+" chybí "+k);for(const [k,x] of Object.entries(v)){if(r.properties&&own(r.properties,k))next(x,r.properties[k],path+"."+k);else if(r.additionalProperties===false)fail(path+" neznámé pole "+k);}}
 for(const rule of r.allOf??[]){if(rule.if){let match=true;try{next(v,rule.if);}catch{match=false;}if(match&&rule.then)next(v,rule.then);}else next(v,rule);}
}
function unique(items:Manifest[],label:string){const ids=new Set<string>();for(const i of items){if(ids.has(i.id))fail("Duplicitní "+label+": "+i.id);ids.add(i.id);}return ids;}
export function validateManifest(value:unknown):Manifest{
 // Bound structural depth before evaluating recursive schema branches.
 const pending:[unknown,number][]=[[value,0]];let nodes=0;while(pending.length){const [x,d]=pending.pop()!;if(d>40||++nodes>150000)fail("Příliš složitý manifest");if(x!==null&&typeof x==="object")for(const [key,child] of Object.entries(x)){if(["__proto__","constructor","prototype"].includes(key))fail("Nepovolený klíč manifestu");pending.push([child,d+1]);}}
 check(value,root,"manifest");const m=value as Manifest;
 const supported=new Set(["sets","timed","distance","manual","repeat"]);for(const f of m.requiredFeatures)if(!supported.has(f))fail("Nepodporovaná povinná funkce: "+f);
 const assets=unique(m.assets,"asset"), exercises=unique(m.exercises,"cvik"), equipment=unique(m.plan.equipment,"vybavení");unique(m.plan.variants,"varianta");unique(m.plan.feedback??[],"hodnocení");
 const paths=new Set();for(const a of m.assets){const key=a.path.toLowerCase();if(paths.has(key))fail("Duplicitní cesta");paths.add(key);if(a.bytes>(a.mime.startsWith("image/")?limits.image:limits.video))fail("Příliš velké médium");}
 const icon=m.assets.find((a:Manifest)=>a.id===m.plan.iconAssetId);if(!icon||icon.role!=="icon"||!icon.mime.startsWith("image/"))fail("Chybí obrázek ikony");
 for(const e of m.exercises){for(const id of e.equipment)if(!equipment.has(id))fail("Neznámé vybavení");for(const t of e.technique)if(!assets.has(t.assetId)||m.assets.find((a:Manifest)=>a.id===t.assetId)?.role!=="technique")fail("Chybí grafika techniky nebo má nesprávnou roli");}
 for(const f of m.plan.feedback??[])if(f.type==="number"&&f.min>f.max)fail("Neplatný rozsah hodnocení");
 for(const v of m.plan.variants){const ids=new Set();function visit(bs:Manifest[],depth:number):number{if(depth>5)fail("Příliš hluboké opakování");let count=0;for(const b of bs){if(ids.has(b.id))fail("Duplicitní blok");ids.add(b.id);if(b.exerciseId&&!exercises.has(b.exerciseId))fail("Neznámý cvik");if(b.type==="sets"&&b.repsMin>b.repsMax)fail("Neplatný rozsah opakování");count+=b.type==="repeat"?b.repeatCount*visit(b.blocks,depth+1):b.type==="sets"?b.sets+(b.restSec?b.sets-1:0):1;if(count>2000)fail("Příliš mnoho rozvinutých bloků");}return count;}visit(v.blocks,0);}
 const visuals=visualItems(m);
 const legacy=m.extensions?.["cz.fitko.legacy"]?.unpairedErrors;
 if(legacy!==undefined){if(!Array.isArray(legacy)||legacy.length>499)fail("Neplatné původní chybové ilustrace");
 const safe=new Set([...m.exercises.flatMap((e:Manifest)=>e.technique.map((t:Manifest)=>t.assetId)),...visuals.filter(x=>x.correctness!=="incorrect").map(x=>x.assetId)]);
 for(const x of legacy){if(!object(x)||!exercises.has(x.exerciseId as string)||typeof x.caption!=="string"||!x.caption.trim()||x.caption.length>1000||!m.assets.some((a:Manifest)=>a.id===x.assetId&&a.role==="technique")||safe.has(x.assetId))fail("Neplatná nebo zavádějící původní chybová ilustrace");}}
 return m;
}
const decoder=new TextDecoder("utf-8",{fatal:true});
const encoder=new TextEncoder();
const crcTable=Uint32Array.from({length:256},(_,i)=>{for(let j=0;j<8;j++)i=i&1?0xedb88320^(i>>>1):i>>>1;return i>>>0;});
export function crc32(bytes:Uint8Array){let c=0xffffffff;for(const b of bytes)c=crcTable[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
export async function sha256(bytes:Uint8Array){return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",Uint8Array.from(bytes))),x=>x.toString(16).padStart(2,"0")).join("");}
const allowedPath=(s:string)=>s==="manifest.json"||/^assets\/[A-Za-z0-9_-][A-Za-z0-9._-]{0,100}\.(png|jpg|jpeg|webp|gif|mp4|webm)$/.test(s);
export async function readZip(bytes:Uint8Array):Promise<Map<string,Uint8Array>>{
 if(bytes.length>limits.zip||bytes.length<22)fail("Velikost ZIP");
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),u16=(i:number)=>d.getUint16(i,true),u32=(i:number)=>d.getUint32(i,true);
 let end=bytes.length-22;while(end>=Math.max(0,bytes.length-65557)&&(u32(end)!==0x06054b50||end+22+u16(end+20)!==bytes.length))end--;
 if(end<0||end<bytes.length-65557||u32(end)!==0x06054b50)fail("Chybí ZIP adresář");
 const n=u16(end+10),size=u32(end+12),start=u32(end+16);if(u16(end+4)||u16(end+6)||u16(end+8)!==n||!n||n>500||start+size!==end)fail("Nepodporovaný ZIP");
 function extra(from:number,end:number){while(from<end){if(from+4>end)fail("Poškozené ZIP extra pole");const kind=u16(from),n=u16(from+2);from+=4;if(kind===1||from+n>end)fail("Nepodporované ZIP extra pole");from+=n;}}
 let pos=start,total=0;const names=new Set<string>(),out=new Map<string,Uint8Array>(),ranges:[number,number][]=[];
 for(let i=0;i<n;i++){if(pos+46>end||u32(pos)!==0x02014b50)fail("Poškozený adresář");const flags=u16(pos+8),method=u16(pos+10),crc=u32(pos+16),compressed=u32(pos+20),length=u32(pos+24),nl=u16(pos+28),xl=u16(pos+30),cl=u16(pos+32),offset=u32(pos+42);
 if(pos+46+nl+xl+cl>end||flags&~0x080e||![0,8].includes(method)||u16(pos+34)||((u32(pos+38)>>>16)&0xf000)===0xa000)fail("Nepodporovaná položka ZIP");
 extra(pos+46+nl,pos+46+nl+xl);
 const name=decoder.decode(bytes.subarray(pos+46,pos+46+nl));pos+=46+nl+xl+cl;
 if(!allowedPath(name)||names.has(name.toLowerCase()))fail("Neplatná nebo duplicitní cesta");names.add(name.toLowerCase());
 const max=name==="manifest.json"?limits.manifest:/\.(mp4|webm)$/.test(name)?limits.video:limits.image;
 total+=length;if(length>max||total>limits.total||!length)fail("Překročen limit rozbalení");
 if(offset+30>start||u32(offset)!==0x04034b50||u16(offset+6)!==flags||u16(offset+8)!==method)fail("Neplatná lokální hlavička");
 const ln=u16(offset+26),lx=u16(offset+28),from=offset+30+ln+lx,to=from+compressed;
 if(from>start||to>start||decoder.decode(bytes.subarray(offset+30,offset+30+ln))!==name)fail("Kolize ZIP položek");extra(offset+30+ln,from);
 let recordEnd=to;if(flags&8){const matches=(p:number)=>p+12<=start&&u32(p)===crc&&u32(p+4)===compressed&&u32(p+8)===length;if(to+16<=start&&u32(to)===0x08074b50&&matches(to+4))recordEnd=to+16;else if(matches(to))recordEnd=to+12;else fail("Neplatný ZIP datový deskriptor");}
 if(ranges.some(([a,b])=>offset<b&&recordEnd>a))fail("Kolize ZIP položek");ranges.push([offset,recordEnd]);
 if(!(flags&8)&&(u32(offset+14)!==crc||u32(offset+18)!==compressed||u32(offset+22)!==length))fail("Neshoda ZIP hlaviček");
 let content:Uint8Array;if(method===0){if(compressed!==length)fail("Neplatná délka");content=bytes.slice(from,to);}else{
 const reader=new Blob([bytes.slice(from,to)]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();const result=new Uint8Array(length);let written=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;if(written+value.length>length){await reader.cancel();fail("Nadměrná dekomprese");}result.set(value,written);written+=value.length;}}finally{reader.releaseLock();}if(written!==length)fail("Neshoda délky");content=result;}
 if(crc32(content)!==crc)fail("Poškozený CRC");out.set(name,content);}
 if(pos!==end)fail("Neplatná délka adresáře");ranges.sort((a,b)=>a[0]-b[0]);let cursor=0;for(const [a,b] of ranges){if(a!==cursor)fail("Nedeklarovaná ZIP data");cursor=b;}if(cursor!==start)fail("Nedeklarovaná ZIP data");return out;
}
function imageSize(b:Uint8Array,mime:string):[number,number]{
 const d=new DataView(b.buffer,b.byteOffset,b.byteLength),str=(p:number,n:number)=>String.fromCharCode(...b.subarray(p,p+n));
 if(mime==="image/png"&&b.length>=24&&b[0]===137&&str(1,3)==="PNG"&&b[4]===13&&b[5]===10&&b[6]===26&&b[7]===10&&d.getUint32(8)===13&&str(12,4)==="IHDR")return [d.getUint32(16),d.getUint32(20)];
 if(mime==="image/gif"&&b.length>=10&&["GIF87a","GIF89a"].includes(str(0,6)))return [d.getUint16(6,true),d.getUint16(8,true)];
 if(mime==="image/webp"&&b.length>=30&&str(0,4)==="RIFF"&&str(8,4)==="WEBP"){if(str(12,4)==="VP8X")return [1+b[24]+(b[25]<<8)+(b[26]<<16),1+b[27]+(b[28]<<8)+(b[29]<<16)];if(str(12,4)==="VP8L"&&b[20]===47){const x=d.getUint32(21,true);return [1+(x&16383),1+((x>>>14)&16383)];}if(str(12,4)==="VP8 "&&b[23]===157&&b[24]===1&&b[25]===42)return [d.getUint16(26,true)&16383,d.getUint16(28,true)&16383];}
 if(mime==="image/jpeg"&&b[0]===255&&b[1]===216){let p=2;while(p+4<b.length&&b[p]===255){while(b[p]===255)p++;const marker=b[p++];if(marker===218||marker===217)break;if(marker===1||marker>=208&&marker<=215)continue;if(p+2>b.length)break;const l=d.getUint16(p);if(l<2||p+l>b.length)break;if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker)&&l>=7)return [d.getUint16(p+5),d.getUint16(p+3)];p+=l;}}
 return fail("Neplatná signatura nebo rozměry obrázku");
}
export async function validateAssets(m:Manifest,entries:Map<string,Uint8Array>){
 if(entries.size!==m.assets.length+1)fail("Nedeklarované nebo chybějící soubory");
 for(const a of m.assets){const b=entries.get(a.path);if(!b||b.length!==a.bytes||await sha256(b)!==a.sha256)fail("Neshoda velikosti nebo hashe: "+a.path);
 const ext=a.path.split(".").at(-1);const expected:Record<string,string>={png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",webp:"image/webp",gif:"image/gif",mp4:"video/mp4",webm:"video/webm"};if(expected[ext]!==a.mime)fail("Neshoda MIME");
 if(a.mime.startsWith("image/")){const [w,h]=imageSize(b,a.mime);if(w<1||h<1||w>4096||h>4096||(a.width!==undefined&&a.width!==w)||(a.height!==undefined&&a.height!==h))fail("Neplatné rozměry");}
 else if(a.mime==="video/mp4"?b.length<12||String.fromCharCode(...b.subarray(4,8))!=="ftyp":b.length<4||b[0]!==26||b[1]!==69||b[2]!==223||b[3]!==163)fail("Neplatná signatura videa");}
}
export async function decodeFitkoV2(bytes:Uint8Array){const entries=await readZip(bytes);const raw=entries.get("manifest.json");if(!raw||raw[0]===239&&raw[1]===187&&raw[2]===191)fail("Chybí manifest nebo BOM");const manifest=validateManifest(JSON.parse(decoder.decode(raw)));await validateAssets(manifest,entries);return {manifest,entries};}
export async function encodeFitkoV2(manifest:Manifest,assets:Map<string,Uint8Array>){
 validateManifest(manifest);const entries=new Map(assets);entries.set("manifest.json",encoder.encode(JSON.stringify(manifest)));await validateAssets(manifest,entries);
 let size=22;for(const [name,b] of entries){if(!allowedPath(name)||b.length>(name==="manifest.json"?limits.manifest:limits.video))fail("Neplatná položka");size+=76+2*encoder.encode(name).length+b.length;}if(size>limits.zip)fail("ZIP překračuje limit");
 const out=new Uint8Array(size),d=new DataView(out.buffer);const w16=(p:number,v:number)=>d.setUint16(p,v,true),w32=(p:number,v:number)=>d.setUint32(p,v,true);
 let p=0;const central:{name:Uint8Array;offset:number;crc:number;length:number}[]=[];
 for(const [name,b] of entries){const n=encoder.encode(name),crc=crc32(b);central.push({name:n,offset:p,crc,length:b.length});w32(p,0x04034b50);w16(p+4,20);w16(p+6,2048);w32(p+14,crc);w32(p+18,b.length);w32(p+22,b.length);w16(p+26,n.length);out.set(n,p+30);out.set(b,p+30+n.length);p+=30+n.length+b.length;}
 const start=p;for(const c of central){w32(p,0x02014b50);w16(p+4,20);w16(p+6,20);w16(p+8,2048);w32(p+16,c.crc);w32(p+20,c.length);w32(p+24,c.length);w16(p+28,c.name.length);w32(p+42,c.offset);out.set(c.name,p+46);p+=46+c.name.length;}w32(p,0x06054b50);w16(p+8,central.length);w16(p+10,central.length);w32(p+12,p-start);w32(p+16,start);return out;
}
