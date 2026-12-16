import {useLanguage} from "../../components/ContentLanguage";
import {useEffect,useState} from "react";
import {resolvePlusLocale,type MediaRef} from "../../domain/fitplus";
import type {LoadedPlus} from "../../domain/opensetCatalog";
function Media({value,plus}:{value:MediaRef;plus:LoadedPlus}){
 const asset=plus.manifest.assets.find(a=>a.id===value.assetId);
 const bytes=asset&&plus.entries.get(asset.path);
 const [url,setUrl]=useState("");
 useEffect(()=>{if(!asset||!bytes)return;const u=URL.createObjectURL(new Blob([Uint8Array.from(bytes)],{type:asset.mime}));setUrl(u);return()=>URL.revokeObjectURL(u);},[asset,bytes]);
 if(!asset||!url)return null;
 if(asset.mime.startsWith("video/"))return <video controls preload="metadata" src={url} style={{maxWidth:"100%"}}/>;
 const c=value.crop;
 return c&&asset.width&&asset.height?<div className="technique-frame" style={{aspectRatio:c[2]+"/"+c[3],position:"relative",overflow:"hidden"}}><img src={url} alt={value.alt} style={{position:"absolute",width:100*asset.width/c[2]+"%",maxWidth:"none",left:-100*c[0]/c[2]+"%",top:-100*c[1]/c[3]+"%"}}/></div>:<img src={url} alt={value.alt} loading="lazy" style={{maxWidth:"100%"}}/>;
}
export function PlusGuide({plus}:{plus:LoadedPlus}){
 const {content}=useLanguage();
 const c=resolvePlusLocale(plus.manifest,content.language);if(!c)return null;
 const media=(m?:MediaRef)=>m&&<Media value={m} plus={plus}/>;
 return <div className="guide-body"><h3>Fitko Plus</h3><p className="muted">{plus.manifest.review.status==="expert"?"Deklarována odborná revize: "+plus.manifest.review.reviewer:"Návod bez doložené odborné revize"}</p>
 {c.setup&&<p><b>Příprava</b> {c.setup}</p>}{c.mediaNote&&<p>{c.mediaNote}</p>}
 {c.phases&&<ol className="technique-phases" aria-label="Fáze pohybu">{c.phases.map((p,i)=><li key={i}><b>{p.title}</b><p>{p.instruction}</p>{media(p.media)}</li>)}</ol>}
 {c.breathing&&<p><b>Dýchání</b> {c.breathing}</p>}
 {c.checkpoints?.map((t,i)=><p key={i}><b>Kontrola:</b> {t}</p>)}
 {c.mistakes&&<section aria-label="Časté chyby a opravy" className="technique-corrections">{c.mistakes.map((m,i)=><div key={i}><p><b>Chyba:</b> {m.mistake}</p><p><b>Náprava:</b> {m.correction}</p>{media(m.illustration)}{m.comparison&&<><p>Správně · {m.comparison.view}</p>{media(m.comparison.correct)}<p>Chybně · {m.comparison.view}</p>{media(m.comparison.incorrect)}</>}</div>)}</section>}
 {c.details?.map((p,i)=><div key={i}><b>{p.title}</b><p>{p.instruction}</p>{media(p.media)}</div>)}
 {c.illustrations?.map((p,i)=><figure key={i}><figcaption>{p.kind==="incorrect"?"Chyba: ":""}{p.caption}</figcaption>{media(p.media)}</figure>)}
 {c.muscles?.map((m,i)=><p key={i}>{m.name} · {m.role}</p>)}
 {c.safety?.map((s,i)=><p key={i} className="guide-focus">{s}</p>)}
 <div className="technique-sources"><b>Podklady a licence</b><p>{plus.manifest.license}</p>{plus.manifest.sources.map((s,i)=><p key={i}><a href={s.url} target="_blank" rel="noreferrer">{s.label}</a></p>)}</div></div>;
}
