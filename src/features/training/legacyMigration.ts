import {isRegularPlan} from "../../domain/planSchedule";
import type {Workout,TimedPlan} from "../../domain/data";
import {getExercise,exerciseGuideId} from "../../data/exercises";
import {timedStepExerciseId} from "../../data/timedRoutines";
import {legacyStrengthBlocks,legacyTimedBlocks,legacyKind} from "../../domain/fitkoLegacy";
import {pendingGraphicReason} from "../../domain/fitkoImagePolicy";
import {makeMediaAsset} from "../../domain/fitkoMedia";
import {encodeFitkoV2,type Manifest} from "../../domain/fitkoV2";
const images=import.meta.glob<string>("../../assets/exercises/*.webp",{eager:true,import:"default",query:"?url"});
const id=()=>crypto.randomUUID();
function canvas(w:number,h:number){const c=document.createElement("canvas");c.width=w;c.height=h;const ctx=c.getContext("2d");if(!ctx)throw Error("Grafické rozhraní není dostupné");return {c,ctx};}
async function bytes(c:HTMLCanvasElement,mime:string){const blob=await new Promise<Blob>((resolve,reject)=>c.toBlob(b=>b&&b.type===mime?resolve(b):reject(Error("Nelze vytvořit "+mime)),mime,0.9));return new Uint8Array(await blob.arrayBuffer());}
export async function icon(kind:string){const {c,ctx}=canvas(512,512);ctx.fillStyle="#F7F5F0";ctx.beginPath();ctx.roundRect(16,16,480,480,92);ctx.fill();ctx.strokeStyle="#71964B";ctx.fillStyle="#71964B";ctx.lineWidth=28;ctx.lineCap="round";ctx.lineJoin="round";
 if(kind==="strength"){ctx.beginPath();ctx.moveTo(106,256);ctx.lineTo(406,256);ctx.stroke();for(const x of [126,186,326,386]){ctx.beginPath();ctx.roundRect(x-18,166,36,180,16);ctx.fill();}}
 else if(kind==="table-tennis"){ctx.save();ctx.translate(245,221);ctx.rotate(-0.65);ctx.beginPath();ctx.ellipse(0,0,105,126,0,0,Math.PI*2);ctx.fill();ctx.fillRect(-21,102,42,115);ctx.restore();ctx.beginPath();ctx.arc(387,145,27,0,Math.PI*2);ctx.fill();}
 else if(kind==="hiit"){ctx.beginPath();ctx.moveTo(280,76);ctx.lineTo(133,280);ctx.lineTo(241,280);ctx.lineTo(211,436);ctx.lineTo(379,218);ctx.lineTo(263,218);ctx.closePath();ctx.fill();}
 else{ctx.beginPath();ctx.arc(256,126,30,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.moveTo(256,182);ctx.lineTo(256,298);ctx.moveTo(256,206);ctx.lineTo(132,156);ctx.moveTo(256,206);ctx.lineTo(380,156);ctx.moveTo(256,298);ctx.lineTo(145,410);ctx.moveTo(256,298);ctx.lineTo(367,410);ctx.stroke();}
 return bytes(c,"image/png");}
async function techniqueBytes(c:HTMLCanvasElement){
 // Canvas WebP export is not available in all WebKit versions; PNG is a supported lossless fallback.
 const blob=await new Promise<Blob>((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error("Nelze vytvořit obrázek")),"image/webp",0.9));
 if(blob.type!=="image/webp"&&blob.type!=="image/png")throw Error("Nepodporovaný formát grafiky");
 return {bytes:new Uint8Array(await blob.arrayBuffer()),mime:blob.type};
}
async function getBitmap(asset:string){const url=images["../../assets/exercises/"+asset+".webp"];if(!url)throw Error("Chybí původní obrázek "+asset);const r=await fetch(url);if(!r.ok)throw Error("Nelze načíst "+asset);return createImageBitmap(await r.blob());}
const advisory=new Set(["askling-glider","band-external-rotation","band-internal-rotation","side-lying-external-rotation","kb-snatch","kb-swing","kb-squat-press","forearm-wall-slide","half-kneeling-hip-flexor"]);
export async function migrateLegacyPlan(p:Workout|TimedPlan){
 const kind=legacyKind(p),isStrength="exercises" in p,metadata=p as (Workout|TimedPlan)&{regular?:boolean;group?:string;category?:string};
 let m:Manifest={format:"fitko-package",version:"2.0.0",packageId:id(),revision:1,locale:"cs-CZ",requiredFeatures:[],optionalFeatures:[],plan:{id:id(),name:p.name,sport:kind==="table-tennis"?"table-tennis":"general",category:kind,scheduleMode:isRegularPlan(p)?"regular":"one-off",iconAssetId:"",description:"Převedená kopie původního plánu Fitko.",goals:[],equipment:[],safetyNotes:[],variants:[]},exercises:[],assets:[],extensions:{"cz.fitko.legacy":{originalPlanId:p.id,kind,...(isStrength?{slot:p.slot,rampUp:p.rampUp,varied:p.varied}:{group:metadata.group})}}};
 const entries=new Map<string,Uint8Array>(),cached=new Map<string,string>(),equipment=new Map<string,string>();let total=0;
 async function add(b:Uint8Array,mime:string,role:"icon"|"technique",alt:string){total+=b.length;if(total>48*1024**2)throw Error("Převod překračuje velikost balíčku");const a=await makeMediaAsset(b,mime,role,alt);m.assets.push(a);entries.set(a.path,b);return a.id as string;}
 m.plan.iconAssetId=await add(await icon(kind),"image/png","icon",p.name);
 async function exercise(key:string|undefined,name:string,fallback:string){const cat=getExercise(key),cacheKey=key&&cat?key:name+"\n"+fallback;if(cached.has(cacheKey))return cached.get(cacheKey)!;const eid=id();cached.set(cacheKey,eid);
 const t=cat?.technique,setup=t?["Nastavení: "+t.setup,...t.phases.map(([phase,instruction])=>phase+": "+instruction),"Dýchání: "+t.breathing,"Kontrola: "+t.check,...t.errors.map(([error,fix])=>"Chyba: "+error+" Oprava: "+fix),"Podklady: "+t.sources.map(x=>x.label+" "+x.url).join("; ")].join("\n"):cat?.variantPrompt??fallback;
 const eq:string[]=[];if(cat?.equipment){let e=equipment.get(cat.equipment);if(!e){e=id();equipment.set(cat.equipment,e);m.plan.equipment.push({id:e,name:cat.equipment.slice(0,150)});}eq.push(e);}
 const e:Manifest={id:eid,name:cat?.name??name,instruction:t?setup:fallback||setup||"Vlastní cvik – doplň techniku.",equipment:eq,technique:[],safetyNotes:t?[t.safety]:[],...(key&&cat?{libraryId:key}:{})};
 if(cat?.muscles)e.instruction+="\nZapojené svaly: "+cat.muscles;
 if(key&&advisory.has(key))e.safetyNotes.push("Správnost provedení tohoto cviku je vhodné konzultovat s odborníkem.");
 const d=cat?.phaseIllustrations;
 const pending=d?pendingGraphicReason(d.asset):undefined;
 if(d&&!pending){const bm=await getBitmap(d.asset);try{if(bm.width!==d.width||bm.height!==d.height)throw Error("Rozměry původní grafiky nesouhlasí: "+d.asset);for(const [i,f] of d.frames.entries()){const [x,y,w,h]=f.crop;if(x<0||y<0||w<1||h<1||x+w>bm.width||y+h>bm.height)throw Error("Neplatný výřez: "+d.asset);const {c,ctx}=canvas(w,h);ctx.drawImage(bm,x,y,w,h,0,0,w,h);const frame=await techniqueBytes(c);const aid=await add(frame.bytes,frame.mime,"technique",f.alt);e.technique.push({assetId:aid,caption:t?.phases[i]?.[0]?t.phases[i][0]+": "+f.alt:f.alt,alt:f.alt});}}finally{bm.close();}}
 if(!e.technique.length)e.mediaOmissionReason=pending?"Ilustrace čeká na technickou opravu: "+pending:"Původní plán neobsahuje samostatnou ilustraci této konkrétní techniky.";
 if(pending)e.safetyNotes.push("Původní ilustrace byla dočasně vynechána. Řiď se textovým návodem; správnost provedení je vhodné konzultovat s odborníkem.");
 // Preserve legacy error images as separately labelled assets, never in the correct-technique sequence.
 for(const bad of cat?.illustrations??[]){const bm=await getBitmap(bad.asset);try{const {c,ctx}=canvas(bm.width,bm.height);ctx.drawImage(bm,0,0);const frame=await techniqueBytes(c);const aid=await add(frame.bytes,frame.mime,"technique",bad.alt);m.extensions["cz.fitko.legacy"].unpairedErrors??=[];m.extensions["cz.fitko.legacy"].unpairedErrors.push({exerciseId:eid,assetId:aid,caption:bad.label});}finally{bm.close();}}
 m.exercises.push(e);return eid;}
 let blocks:Manifest[]=[];
 if(isStrength){for(const ex of p.exercises){const key=exerciseGuideId(ex),cat=getExercise(key),eid=await exercise(key,ex.name,"Původní cíl: "+ex.reps+". "+(cat?.variantPrompt??""));blocks.push(...legacyStrengthBlocks(ex,eid,cat?.repetitionUnit,cat?.defaultLoad,cat?.perSide));}}
 else{const refs:(string|undefined)[]=[];for(const s of p.steps){const key=timedStepExerciseId(s);refs.push(key||s.phase==="work"?await exercise(key,s.title,s.instruction):undefined);}blocks=legacyTimedBlocks(p,refs);}
 if(!blocks.length)throw Error("Prázdný plán nelze převést");const features=new Set<string>();function walk(bs:Manifest[]){for(const x of bs){features.add(x.type);if(x.type==="repeat")walk(x.blocks);}}walk(blocks);m.requiredFeatures=[...features];m.plan.variants=[{id:id(),name:"Původní varianta",blocks}];
 m=JSON.parse(JSON.stringify(m));return new Blob([Uint8Array.from(await encodeFitkoV2(m,entries))],{type:"application/zip"});
}
