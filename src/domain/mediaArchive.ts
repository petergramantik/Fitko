// Generic bounded ZIP and media integrity codec. No workout semantics.
const limits={zip:50*1024**2,total:100*1024**2,manifest:1024**2,image:8*1024**2,video:30*1024**2};
function fail(msg:string):never{throw Error("Archiv médií: "+msg);}
const decoder=new TextDecoder("utf-8",{fatal:true});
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
export async function validateAssets(m:{assets:{path:string;bytes:number;sha256:string;mime:string;width?:number;height?:number}[]},entries:Map<string,Uint8Array>){
 if(entries.size!==m.assets.length+1)fail("Nedeklarované nebo chybějící soubory");
 for(const a of m.assets){const b=entries.get(a.path);if(!b||b.length!==a.bytes||await sha256(b)!==a.sha256)fail("Neshoda velikosti nebo hashe: "+a.path);
 const ext=a.path.split(".").at(-1);const expected:Record<string,string>={png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",webp:"image/webp",gif:"image/gif",mp4:"video/mp4",webm:"video/webm"};if(expected[ext??""]!==a.mime)fail("Neshoda MIME");
 if(a.mime.startsWith("image/")){const [w,h]=imageSize(b,a.mime);if(w<1||h<1||w>4096||h>4096||(a.width!==undefined&&a.width!==w)||(a.height!==undefined&&a.height!==h))fail("Neplatné rozměry");}
 else if(a.mime==="video/mp4"?b.length<12||String.fromCharCode(...b.subarray(4,8))!=="ftyp":b.length<4||b[0]!==26||b[1]!==69||b[2]!==223||b[3]!==163)fail("Neplatná signatura videa");}
}
