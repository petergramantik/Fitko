import {localeValue} from "./localeValue.ts";
import {crc32,readZip,sha256,validateAssets} from "./mediaArchive.ts";

// The archive codec is shared temporarily with the existing transport layer.
// No FITKO 2 workout schema or prescription is used by Plus.
type Obj=Record<string,unknown>;
export type LocalizedText=string|Record<string,string>;
export type BaseExercise={id:string;name:LocalizedText;aliases?:string[]|Record<string,string[]>;description?:LocalizedText;equipment?:string[];category?:string;laterality?:string;mechanic?:string;target_muscles?:string[];synergist_muscles?:string[];common_dimensions:string[][]};
export type PlusAsset={id:string;path:string;mime:string;bytes:number;sha256:string;alt:string;license:string;credit:string;width?:number;height?:number};
export type MediaRef={assetId:string;alt:string;crop?:[number,number,number,number]};
export type PlusPhase={title:string;instruction?:string;media?:MediaRef};
export type PlusMistake={mistake?:string;correction?:string;comparison?:{view:string;correct:MediaRef;incorrect:MediaRef};illustration?:MediaRef};
export type PlusLocale={translation?:{name:string;description?:string;aliases?:string[]};setup?:string;phases?:PlusPhase[];breathing?:string;checkpoints?:string[];mistakes?:PlusMistake[];safety?:string[];muscles?:{name:string;role:"primary"|"secondary"|"stabilizer"|"stretch"}[];details?:{title:string;instruction?:string;media?:MediaRef}[];illustrations?:{caption:string;kind:"detail"|"incorrect"|"muscles";media:MediaRef}[];mediaNote?:string};
export type FitPlus={format:"fitko-plus";version:"1.0.0"|"1.1.0";id:string;revision:number;target:{libraryId:string;exerciseId:string;libraryVersion:string;fingerprint:string};author:string;license:string;review:{status:"unreviewed"|"editorial"|"expert";reviewer?:string;date?:string};sources:{label:string;url:string}[];locales:Record<string,PlusLocale>;assets:PlusAsset[]};
const invalid=(why:string):never=>{throw Error("FITPLUS: "+why);};
const object=(x:unknown):x is Obj=>x!==null&&typeof x==="object"&&!Array.isArray(x);
const shape=(x:unknown,keys:string[],required=keys):x is Obj=>object(x)&&Object.keys(x).every(k=>keys.includes(k))&&required.every(k=>Object.hasOwn(x,k));
const str=(x:unknown,max=6000):x is string=>typeof x==="string"&&x.trim().length>0&&x.length<=max;
const safeId=(x:unknown):x is string=>typeof x==="string"&&/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,99}$/.test(x);
const exerciseId=(x:unknown):x is string=>typeof x==="string"&&/^[a-z][a-z0-9]*(_[a-z0-9]+)*$/.test(x);
const hash=(x:unknown):x is string=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
const integer=(x:unknown,min:number,max:number):x is number=>typeof x==="number"&&Number.isSafeInteger(x)&&x>=min&&x<=max;
const list=(x:unknown,max:number):x is unknown[]=>Array.isArray(x)&&x.length<=max;
const textList=(x:unknown,max=50)=>list(x,max)&&x.every(s=>str(s));
const localeCode=(x:string)=>/^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(x);
const safeUrl=(x:unknown)=>{if(!str(x,2000))return false;try{const u=new URL(x);return u.protocol==="https:"&&!u.username&&!u.password;}catch{return false;}};
const mimes:Record<string,string>={png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",webp:"image/webp",gif:"image/gif",mp4:"video/mp4",webm:"video/webm"};
function inspect(value:unknown){
 const stack:[unknown,number][]=[[value,0]];let n=0;while(stack.length){const [x,d]=stack.pop()!;if(d>30||++n>100000)invalid("Příliš složitý manifest");if(x!==null&&typeof x==="object")for(const [k,v] of Object.entries(x)){if(["__proto__","constructor","prototype"].includes(k))invalid("Nepovolený klíč");stack.push([v,d+1]);}}
}
export function validatePlus(value:unknown):FitPlus{
 inspect(value);
 if(!shape(value,["format","version","id","revision","target","author","license","review","sources","locales","assets"]))return invalid("Neplatný manifest");
 if(value.format!=="fitko-plus"||(value.version!=="1.0.0"&&value.version!=="1.1.0")||!safeId(value.id)||!integer(value.revision,1,2147483647)||!str(value.author,150)||!str(value.license,500))return invalid("Neplatná identita nebo verze");
 const t=value.target;if(!shape(t,["libraryId","exerciseId","libraryVersion","fingerprint"])||!safeId(t.libraryId)||!exerciseId(t.exerciseId)||!str(t.libraryVersion,100)||!hash(t.fingerprint))return invalid("Neplatný cíl");
 const review=value.review;if(!shape(review,["status","reviewer","date"],["status"])||!["unreviewed","editorial","expert"].includes(String(review.status)))return invalid("Neplatná revize");
 if(review.reviewer!==undefined&&!str(review.reviewer,150)||review.date!==undefined&&(!str(review.date,10)||!/^\d{4}-\d{2}-\d{2}$/.test(review.date))||review.status==="expert"&&(!review.reviewer||!review.date))return invalid("Chybí údaje o odborné revizi");
 if(!list(value.sources,50)||!value.sources.every(s=>shape(s,["label","url"])&&str(s.label,500)&&safeUrl(s.url)))return invalid("Neplatné zdroje");
 if(!list(value.assets,498))return invalid("Neplatná média");
 const assets=new Map<string,PlusAsset>(),paths=new Set<string>();let total=0;
 for(const a of value.assets){
  if(!shape(a,["id","path","mime","bytes","sha256","alt","license","credit","width","height"],["id","path","mime","bytes","sha256","alt","license","credit"])||!safeId(a.id)||assets.has(a.id)||!str(a.path,120)||!/^assets\/[A-Za-z0-9_-][A-Za-z0-9._-]{0,100}\.(png|jpg|jpeg|webp|gif|mp4|webm)$/.test(a.path)||paths.has(a.path.toLowerCase())||a.mime!==mimes[a.path.split(".").at(-1)!]||!integer(a.bytes,1,String(a.mime).startsWith("image/")?8*1024**2:30*1024**2)||!hash(a.sha256)||!str(a.alt,1000)||!str(a.license,500)||!str(a.credit,500)||a.width!==undefined&&!integer(a.width,1,4096)||a.height!==undefined&&!integer(a.height,1,4096))return invalid("Neplatná nebo duplicitní položka média");
  total+=a.bytes;if(total>48*1024**2)return invalid("Příliš velká média");assets.set(a.id,a as unknown as PlusAsset);paths.add(a.path.toLowerCase());
 }
 const used=new Set<string>(),correct=new Set<string>(),wrong=new Set<string>();
 function media(x:unknown,role:"correct"|"incorrect"|"neutral"){
  if(!shape(x,["assetId","alt","crop"],["assetId","alt"])||!safeId(x.assetId)||!str(x.alt,1000))return invalid("Neplatný odkaz média");
  const a=assets.get(x.assetId);if(!a)return invalid("Chybí médium");
  if(x.crop!==undefined){const c=x.crop;if(!Array.isArray(c)||c.length!==4||!c.every((v,i)=>integer(v,i<2?0:1,4096))||!a.mime.startsWith("image/")||!a.width||!a.height||c[0]+c[2]>a.width||c[1]+c[3]>a.height)return invalid("Neplatný výřez");}
  if(role==="correct")correct.add(a.id);if(role==="incorrect")wrong.add(a.id);used.add(a.id);return a.id;
 }
 if(!object(value.locales)||Object.keys(value.locales).length<1||Object.keys(value.locales).length>20)return invalid("Chybí jazyková verze");
 const fields=["setup","phases","breathing","checkpoints","mistakes","safety","muscles","details","illustrations","mediaNote"];
 if(value.version==="1.1.0")fields.push("translation");
 for(const [language,c] of Object.entries(value.locales)){
  if(!localeCode(language)||!shape(c,fields,[])||!Object.keys(c).length)return invalid("Neplatný jazyk nebo obsah");
  if(c.translation!==undefined){
   const t=c.translation;
   if(!shape(t,["name","description","aliases"],["name"])||!str(t.name,250)||
    (t.description!==undefined&&!str(t.description))||(t.aliases!==undefined&&!textList(t.aliases)))return invalid("Neplatný překlad cviku");
  }
  for(const k of ["setup","breathing","mediaNote"])if(c[k]!==undefined&&!str(c[k]))return invalid("Neplatný text");
  for(const k of ["checkpoints","safety"])if(c[k]!==undefined&&!textList(c[k]))return invalid("Neplatný seznam");
  for(const k of ["phases","details"])if(c[k]!==undefined){const rows=c[k];if(!list(rows,50))return invalid("Neplatné fáze");for(const p of rows){if(!shape(p,["title","instruction","media"],["title"])||!str(p.title,150)||(p.instruction===undefined?value.version==="1.0.0"||p.media===undefined:!str(p.instruction)))return invalid("Neplatná fáze");if(p.media!==undefined)media(p.media,"correct");}}
  if(c.mistakes!==undefined){if(!list(c.mistakes,50))return invalid("Neplatné chyby");for(const m of c.mistakes){if(!shape(m,["mistake","correction","comparison","illustration"],[])||((m.mistake===undefined&&m.correction===undefined)?value.version==="1.0.0"||m.comparison===undefined&&m.illustration===undefined:!str(m.mistake)||!str(m.correction)))return invalid("Neplatná chyba");if(m.illustration!==undefined)media(m.illustration,"incorrect");if(m.comparison!==undefined){const p=m.comparison;if(!shape(p,["view","correct","incorrect"])||!str(p.view,150))return invalid("Neplatné porovnání");if(media(p.correct,"correct")===media(p.incorrect,"incorrect"))return invalid("Stejné médium pro správné a chybné provedení");}}}
  if(c.muscles!==undefined&&(!list(c.muscles,100)||!c.muscles.every(m=>shape(m,["name","role"])&&str(m.name,150)&&["primary","secondary","stabilizer","stretch"].includes(String(m.role)))))return invalid("Neplatné svaly");
  if(c.illustrations!==undefined){if(!list(c.illustrations,50))return invalid("Neplatné ilustrace");for(const p of c.illustrations){if(!shape(p,["caption","kind","media"])||!str(p.caption,1000)||!["detail","incorrect","muscles"].includes(String(p.kind)))return invalid("Neplatná ilustrace");media(p.media,p.kind==="incorrect"?"incorrect":"correct");}}
 }
 for(const id of wrong)if(correct.has(id))return invalid("Chybná ilustrace je použita jako správná");
 if(used.size!==assets.size)return invalid("Nepoužité médium");
 return value as unknown as FitPlus;
}
const utf8=new TextEncoder();
function primaryText(x:LocalizedText|undefined){if(typeof x==="string")return x;return x?.en??x?.cs??(x?Object.keys(x).sort().map(k=>x[k])[0]:undefined);}
export function exerciseIdentity(ex:BaseExercise){
 const sorted=(x:string[]|undefined)=>[...(x??[])].sort();
 return JSON.stringify({id:ex.id,description:primaryText(ex.description)??"",equipment:sorted(ex.equipment),category:ex.category??"",laterality:ex.laterality??"",mechanic:ex.mechanic??"",target_muscles:sorted(ex.target_muscles),synergist_muscles:sorted(ex.synergist_muscles),dimensions:ex.common_dimensions.map(x=>[...x].sort().join(",")).sort()});
}
export async function exerciseFingerprint(ex:BaseExercise){return sha256(utf8.encode(exerciseIdentity(ex)));}
export async function plusCompatible(plus:FitPlus,libraryId:string,exercise:BaseExercise){return plus.target.libraryId===libraryId&&plus.target.exerciseId===exercise.id&&plus.target.fingerprint===await exerciseFingerprint(exercise);}
export function resolvePlusLocale(plus:FitPlus,locale:string){return localeValue(plus.locales,locale);}
export async function decodeFitPlus(bytes:Uint8Array){
 const entries=await readZip(bytes),raw=entries.get("manifest.json");if(!raw)return invalid("Chybí manifest");
 const manifest=validatePlus(JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(raw)));
 await validateAssets({assets:manifest.assets},entries);return {manifest,entries};
}
export async function encodeFitPlus(value:unknown,media:Map<string,Uint8Array>){
 const manifest=validatePlus(value),entries=new Map(media);entries.set("manifest.json",utf8.encode(JSON.stringify(manifest)));
 if(entries.get("manifest.json")!.length>1024**2)return invalid("Příliš velký manifest");
 await validateAssets({assets:manifest.assets},entries);
 let size=22;for(const [name,b] of entries)size+=76+2*utf8.encode(name).length+b.length;if(size>50*1024**2)return invalid("Příliš velký archiv");
 const out=new Uint8Array(size),d=new DataView(out.buffer),w16=(p:number,v:number)=>d.setUint16(p,v,true),w32=(p:number,v:number)=>d.setUint32(p,v,true);
 const central:{name:Uint8Array;offset:number;crc:number;length:number}[]=[];let p=0;
 for(const [name,b] of entries){const n=utf8.encode(name),crc=crc32(b);central.push({name:n,offset:p,crc,length:b.length});w32(p,0x04034b50);w16(p+4,20);w16(p+6,2048);w32(p+14,crc);w32(p+18,b.length);w32(p+22,b.length);w16(p+26,n.length);out.set(n,p+30);out.set(b,p+30+n.length);p+=30+n.length+b.length;}
 const start=p;for(const c of central){w32(p,0x02014b50);w16(p+4,20);w16(p+6,20);w16(p+8,2048);w32(p+16,c.crc);w32(p+20,c.length);w32(p+24,c.length);w16(p+28,c.name.length);w32(p+42,c.offset);out.set(c.name,p+46);p+=46+c.name.length;}w32(p,0x06054b50);w16(p+8,central.length);w16(p+10,central.length);w32(p+12,p-start);w32(p+16,start);
 return out;
}
