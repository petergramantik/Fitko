import {BookOpen,Globe,Image} from "lucide-react";
import {useEffect,useMemo,useState} from "react";
import {useLanguage} from "../../components/ContentLanguage";
import {additionalExerciseNotes,type ExercisePlanNote} from "../../domain/exerciseText";
import type {BaseExercise,FitPlus,MediaRef,PlusLocale} from "../../domain/fitplus";
import {loadBuiltInPlus,loadPlusMedia,type LoadedPlus} from "../../domain/opensetCatalog";
import {moduleKeys,moduleLabels,moduleLocale,type PlusModule} from "../../domain/plusModules";

type ExerciseProps={exercise:BaseExercise;libraryId:string};
const icons={language:Globe,technique:BookOpen,media:Image};

export function PlusIcons({exercise,libraryId}:ExerciseProps){
 const {plus,content}=useLanguage();
 const {modules}=plus(libraryId,exercise);
 if(!modules.length)return null;
 return <span className="plus-icons">{modules.map(key=>{
  const Icon=icons[key],label=moduleLabels[content.language][key];
  return <Icon key={key} size={16} data-plus-module={key} role="img" aria-label={label} aria-hidden={false}/>;
 })}</span>;
}

function Media({value,plus}:{value:MediaRef;plus:LoadedPlus}){
 const asset=plus.manifest.assets.find(a=>a.id===value.assetId);
 const bytes=asset&&plus.entries.get(asset.path);
 const [url,setUrl]=useState("");
 useEffect(()=>{
  if(!asset||!bytes)return;
  const u=URL.createObjectURL(new Blob([Uint8Array.from(bytes)],{type:asset.mime}));
  setUrl(u);
  return ()=>URL.revokeObjectURL(u);
 },[asset,bytes]);
 if(!asset||!url)return null;
 if(asset.mime.startsWith("video/"))return <video controls preload="metadata" src={url} aria-label={value.alt}/>;
 const c=value.crop;
 return c&&asset.width&&asset.height?
  <div className="technique-frame" style={{aspectRatio:c[2]+"/"+c[3],position:"relative",overflow:"hidden"}}>
   <img src={url} alt={value.alt} style={{position:"absolute",width:100*asset.width/c[2]+"%",maxWidth:"none",left:-100*c[0]/c[2]+"%",top:-100*c[1]/c[3]+"%"}}/>
  </div>:<img src={url} alt={value.alt} loading="lazy"/>;
}

// Preserve the source caption when a revised technique no longer has the same row.
type Row<T>={text?:T;visual?:T};
function pairedRows<T>(text:T[],visual:T[],title:(row:T)=>string,sameSource:boolean):Row<T>[]{
 if(sameSource)return [...text.map((row,i)=>({text:row,visual:visual[i]})),
  ...visual.slice(text.length).map(row=>({visual:row}))];
 const remaining=[...visual];
 return [...text.map(row=>{
  const index=remaining.findIndex(other=>title(other)===title(row));
  return {text:row,visual:index<0?undefined:remaining.splice(index,1)[0]};
 }),...remaining.map(row=>({visual:row}))];
}
const labels={
 cs:{unreviewed:"Bez doložené odborné revize",reviewed:"Deklarována odborná revize",setup:"Příprava",phases:"Fáze pohybu",breathing:"Dýchání",checkpoint:"Kontrola",mistakes:"Časté chyby a opravy",mistakeHeading:"Častá chyba a náprava",mistake:"Chyba",correction:"Náprava",correct:"Správně",incorrect:"Chybně",sources:"Podklady a licence",missing:"Plus návod se nepodařilo načíst."},
 en:{unreviewed:"No documented expert review",reviewed:"Declared expert review",setup:"Setup",phases:"Movement phases",breathing:"Breathing",checkpoint:"Checkpoint",mistakes:"Common mistakes and corrections",mistakeHeading:"Mistake and correction",mistake:"Mistake",correction:"Correction",correct:"Correct",incorrect:"Incorrect",sources:"Sources and licenses",missing:"The Plus guide could not be loaded."},
};
type SourceMap=Partial<Record<PlusModule,FitPlus>>;
function sourceGroups(sources:SourceMap){
 const groups=new Map<FitPlus,PlusModule[]>();
 for(const key of moduleKeys){
  const manifest=sources[key];
  if(manifest)groups.set(manifest,[...(groups.get(manifest)??[]),key]);
 }
 return [...groups];
}
function Credits({groups,media}:{
 groups:ReturnType<typeof sourceGroups>;media?:LoadedPlus
}){
 const {content}=useLanguage(),s=labels[content.language];
 if(!groups.length)return null;
 return <div className="technique-sources"><b>{s.sources}</b>{groups.map(([manifest,keys],i)=><div key={i}>
  <p>{keys.map(key=>moduleLabels[content.language][key]).join(", ")} · {manifest.author} · {manifest.license}</p>
  {manifest.sources.map((link,j)=><p key={j}><a href={link.url} target="_blank" rel="noreferrer">{link.label}</a></p>)}
  {manifest===media?.manifest&&[...new Set(manifest.assets.map(a=>a.credit+" · "+a.license))].map(credit=><p key={credit}>{credit}</p>)}
 </div>)}</div>;
}

function GuideContent({technique,visual,sameSource,mediaSource}:{
 technique?:PlusLocale;visual?:PlusLocale;sameSource:boolean;mediaSource?:LoadedPlus
}){
 const {content}=useLanguage(),s=labels[content.language];
 const media=(value?:MediaRef)=>value&&mediaSource&&<Media value={value} plus={mediaSource}/>;
 const phases=pairedRows(technique?.phases??[],visual?.phases??[],p=>p.title,sameSource);
 const details=pairedRows(technique?.details??[],visual?.details??[],p=>p.title,sameSource);
 const mistakes=pairedRows(technique?.mistakes??[],visual?.mistakes??[],m=>m.mistake??"",sameSource);
 const mediaNote=visual?visual.mediaNote:technique?.mediaNote;
 return <>
  {technique?.setup&&<p><b>{s.setup}</b> {technique.setup}</p>}
  {mediaNote&&<p>{mediaNote}</p>}
  {phases.some(({text,visual})=>text?.instruction||visual?.media)&&<ol className="technique-phases" aria-label={s.phases}>{phases.map(({text,visual},i)=>
   (text?.instruction||visual?.media)&&<li key={i}><b>{text?.title??visual?.title}</b>{text?.instruction&&<p>{text.instruction}</p>}{media(visual?.media)}</li>)}</ol>}
  {technique?.breathing&&<p><b>{s.breathing}</b> {technique.breathing}</p>}
  {technique?.checkpoints?.map((t,i)=><p key={i}><b>{s.checkpoint}:</b> {t}</p>)}
  {mistakes.some(({text,visual})=>text?.mistake||visual?.illustration||visual?.comparison)&&<section aria-label={s.mistakes} className="technique-corrections"><b>{s.mistakeHeading}</b>{mistakes.map(({text,visual},i)=>
   (text?.mistake||visual?.illustration||visual?.comparison)&&<div key={i}>
    {text?.mistake&&<p><b>{s.mistake}:</b> {text.mistake}</p>}{text?.correction&&<p><b>{s.correction}:</b> {text.correction}</p>}
    {visual?.illustration&&<>{!text?.mistake&&<p><b>{s.mistake}</b></p>}{media(visual.illustration)}</>}{visual?.comparison&&<><p>{s.correct} · {visual.comparison.view}</p>{media(visual.comparison.correct)}<p>{s.incorrect} · {visual.comparison.view}</p>{media(visual.comparison.incorrect)}</>}
   </div>)}</section>}
  {details.map(({text,visual},i)=>(text?.instruction||visual?.media)&&<div key={i}><b>{text?.title??visual?.title}</b>{text?.instruction&&<p>{text.instruction}</p>}{media(visual?.media)}</div>)}
  {visual?.illustrations?.map((p,i)=><figure key={i}><figcaption>{p.kind==="incorrect"?s.mistake+": ":""}{p.caption}</figcaption>{media(p.media)}</figure>)}
  {technique?.muscles?.map((m,i)=><p key={i}>{m.name} · {content.language==="cs"?
   {primary:"hlavní",secondary:"vedlejší",stabilizer:"stabilizační",stretch:"protahované"}[m.role]:m.role}</p>)}
  {technique?.safety?.map((value,i)=><p key={i} className="guide-focus">{value}</p>)}
 </>;
}

export function ExerciseDetail({exercise,libraryId,notes=[],facts=false}:ExerciseProps&{notes?:ExercisePlanNote[];facts?:boolean}){
 const {plus,content}=useLanguage(),s=labels[content.language];
 const {sources,builtIn,catalog,original}=useMemo(()=>plus(libraryId,exercise),[plus,libraryId,exercise]);
 const builtInNeeded=!!builtIn&&(!builtIn.modules||builtIn.modules.some(key=>!sources[key]));
 const request=useMemo(()=>({builtInNeeded,catalog,original,media:sources.media}),[builtInNeeded,catalog,original,sources.media]);
 const [result,setResult]=useState<{request:typeof request;builtIn?:LoadedPlus;media?:LoadedPlus;error:boolean}>();
 useEffect(()=>{
  let live=true;
  const {builtInNeeded,catalog,original,media}=request;
  if(!builtInNeeded&&!media)return;
  void Promise.allSettled([
   builtInNeeded&&catalog&&original?loadBuiltInPlus(catalog,original):undefined,
   media?loadPlusMedia(media):undefined
  ]).then(([builtIn,localMedia])=>{
   if(live)setResult({request,builtIn:builtIn.status==="fulfilled"?builtIn.value:undefined,
    media:localMedia.status==="fulfilled"?localMedia.value:undefined,
    error:builtIn.status==="rejected"||localMedia.status==="rejected"});
  });
  return ()=>{live=false;};
 },[request]);
 const loaded=result?.request===request?result:undefined;
 const mediaSource=sources.media?loaded?.media:loaded?.builtIn;
 const techniqueSource=sources.technique?
  (sources.technique.id===sources.media?.id?mediaSource?.manifest:undefined)??sources.technique.manifest:
  loaded?.builtIn?.manifest;
 const languageSource=sources.language&&(sources.language.id===sources.media?.id?mediaSource?.manifest??sources.language.manifest:sources.language.manifest);
 const technique=techniqueSource&&moduleLocale(techniqueSource,"technique",content.language);
 const visual=mediaSource&&moduleLocale(mediaSource.manifest,"media",content.language);
 const groups=sourceGroups({language:languageSource,technique:technique&&techniqueSource,media:visual&&mediaSource?.manifest});
 const provenance=catalog?.index.provenance.exercises[exercise.id];
 const base=content.description(exercise,libraryId);
 const standaloneNotes=additionalExerciseNotes(content.name(exercise,libraryId),base,technique,notes);
 return <>
  <div className="dash-description-section"><p>{base}</p></div>
  {standaloneNotes.map((n,i)=><div className="dash-description-section" key={i}>{n.label&&<b>{n.label}</b>}<p>{n.text}</p></div>)}
  {facts&&<>
   <p>{content.language==="cs"?"Vybavení":"Equipment"} · {exercise.equipment?.map(content.label).join(", ")||"—"}</p>
   <p>{content.language==="cs"?"Svaly":"Muscles"} · {exercise.target_muscles?.map(content.label).join(", ")||"—"}</p>
   <p className="muted">{[exercise.id,provenance?.provider,provenance?.license].filter(Boolean).join(" · ")}</p>
  </>}
  {loaded?.error&&<p role="status">{s.missing}</p>}
  {(technique||visual||sources.language)&&<section className="plus-guide">
   {(technique||visual)&&<h3>Fitko Plus</h3>}
   {groups.map(([source,keys],i)=><p key={i} className="muted">
    {groups.length>1&&keys.map(key=>moduleLabels[content.language][key]).join(", ")+" · "}
    {source.review.status==="expert"?[s.reviewed,source.review.reviewer,source.review.date].join(" · "):s.unreviewed}
   </p>)}
   {(technique||visual)&&<GuideContent technique={technique} visual={visual} sameSource={technique===visual} mediaSource={mediaSource}/>}
   <Credits groups={groups} media={mediaSource}/>
  </section>}
 </>;
}
