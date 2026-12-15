import {Children,isValidElement,createContext,useCallback,useContext,useEffect,useId,useRef,useState,type ReactNode} from "react";
import {AlertTriangle,Check,ChevronDown,ChevronLeft,ChevronRight,CalendarDays,Clock,X} from "lucide-react";
import {useBackStep} from "../domain/useBackStep";
import {createPortal} from "react-dom";
type ModalProps={title:string;children:ReactNode;onClose:()=>void};
export function AppModal({title,children,onClose}:ModalProps){
 const id=useId(),ref=useRef<HTMLDivElement>(null),close=useRef(onClose);close.current=onClose;
 useBackStep(true,()=>close.current());
 useEffect(()=>{const before=document.activeElement instanceof HTMLElement?document.activeElement:null;const scroll=document.body.style.overflow;document.body.style.overflow="hidden";(ref.current?.querySelector<HTMLElement>("[data-initial-focus]")??ref.current?.querySelector<HTMLElement>("button,input"))?.focus();return()=>{document.body.style.overflow=scroll;if(before?.isConnected)before.focus();};},[]);
 return createPortal(<div className="fit-modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)close.current();}}><div className="fit-modal" ref={ref} role="dialog" aria-modal="true" aria-labelledby={id} onKeyDown={e=>{if(e.key==="Escape"){e.preventDefault();e.stopPropagation();close.current();}if(e.key==="Tab"){const elements=Array.from(ref.current?.querySelectorAll<HTMLElement>("button:not([disabled]),input:not([disabled]),textarea:not([disabled]),a[href],[tabindex='0']")??[]).filter(n=>n.getClientRects().length);const first=elements[0],last=elements.at(-1);if(e.shiftKey&&document.activeElement===first&&last){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last&&first){e.preventDefault();first.focus();}}}}><div className="fit-modal-header"><h2 id={id}>{title}</h2><button type="button" className="icon-button" aria-label="Zavřít dialog" onClick={onClose}><X size={20}/></button></div>{children}</div></div>,document.body);
}
type Request={title:string;message:string;accept:string;danger:boolean;resolve:(answer:boolean)=>void};
type Ask=(message:string,options?:{title?:string;accept?:string;danger?:boolean})=>Promise<boolean>;
const ConfirmContext=createContext<Ask|undefined>(undefined);
export function useAppConfirm(){const ask=useContext(ConfirmContext);if(!ask)throw Error("Chybí AppDialogProvider");return ask;}
export function AppDialogProvider({children}:{children:ReactNode}){
 const [request,setRequest]=useState<Request>(),pending=useRef<Request|undefined>(undefined);
 const ask=useCallback<Ask>((message,options={})=>new Promise(resolve=>{if(pending.current){resolve(false);return;}const r={message,title:options.title??"Potvrdit akci",accept:options.accept??"Potvrdit",danger:options.danger??true,resolve};pending.current=r;setRequest(r);}),[]);
 const finish=(answer:boolean)=>{const r=pending.current;pending.current=undefined;setRequest(undefined);r?.resolve(answer);};
 useEffect(()=>()=>{pending.current?.resolve(false);pending.current=undefined;},[]);
 return <ConfirmContext.Provider value={ask}>{children}{request&&<AppModal title={request.title} onClose={()=>finish(false)}><p className="fit-modal-message">{request.danger&&<AlertTriangle size={20}/>}<span>{request.message}</span></p><div className="fit-modal-actions"><button type="button" className="secondary" data-initial-focus onClick={()=>finish(false)}>Zpět</button><button type="button" className={request.danger?"fit-danger":"primary"} onClick={()=>finish(true)}>{request.accept}</button></div></AppModal>}</ConfirmContext.Provider>;
}
export type SelectOption={value:string;label:ReactNode;disabled?:boolean};
export function AppSelect({value,options,onChange,label,disabled=false}:{value:string;options:SelectOption[];onChange:(value:string)=>void;label?:string;disabled?:boolean}){
 const [open,setOpen]=useState(false),id=useId(),ref=useRef<HTMLDivElement>(null),button=useRef<HTMLButtonElement>(null);
 useBackStep(open,()=>{setOpen(false);button.current?.focus();});
 useEffect(()=>{if(!open)return;const close=(e:PointerEvent)=>{if(!ref.current?.contains(e.target as Node))setOpen(false);};document.addEventListener("pointerdown",close);return()=>document.removeEventListener("pointerdown",close);},[open]);
 useEffect(()=>{if(open)ref.current?.querySelector<HTMLElement>('[role="option"][aria-selected="true"]:not([disabled])')?.focus();},[open]);
 return <div className="fit-select" ref={ref} onKeyDown={e=>{if(e.key==="Escape"&&open){e.stopPropagation();setOpen(false);button.current?.focus();}else if(["ArrowDown","ArrowUp","Home","End"].includes(e.key)){e.preventDefault();if(!open){setOpen(true);return;}const nodes=Array.from(ref.current?.querySelectorAll<HTMLButtonElement>('[role="option"]:not([disabled])')??[]);const idx=nodes.indexOf(document.activeElement as HTMLButtonElement);const next=e.key==="Home"?0:e.key==="End"?nodes.length-1:e.key==="ArrowDown"?Math.min(nodes.length-1,idx+1):Math.max(0,idx-1);nodes[next]?.focus();}}}><button ref={button} type="button" className="fit-select-trigger" aria-label={label} aria-haspopup="listbox" aria-expanded={open} aria-controls={open?id:undefined} disabled={disabled} onClick={()=>setOpen(!open)}><span>{options.find(o=>o.value===value)?.label??label}</span><ChevronDown size={16}/></button>{open&&<div className="fit-select-options" role="listbox" aria-label={label??"Výběr hodnoty"} id={id}>{options.map(o=><button type="button" key={o.value} role="option" aria-selected={value===o.value} disabled={o.disabled} onClick={()=>{onChange(o.value);setOpen(false);button.current?.focus();}}><span>{o.label}</span>{value===o.value&&<Check size={16}/>}</button>)}</div>}</div>;
}

type FieldChange={target:{value:string}};
type SelectFieldProps={value?:string|number;onChange?:(event:FieldChange)=>void;children:ReactNode;disabled?:boolean;"aria-label"?:string;className?:string};
export function AppSelectField({value,children,onChange,disabled,"aria-label":label,className}:SelectFieldProps){
 const entries:SelectOption[]=[];
 const visit=(nodes:ReactNode)=>Children.forEach(nodes,n=>{if(!isValidElement<{value?:string|number;disabled?:boolean;children?:ReactNode}>(n))return;if(n.type==="option"){const v=String(n.props.value??n.props.children??"");entries.push({value:v,label:n.props.children??v,disabled:n.props.disabled});}else if(n.props.children)visit(n.props.children);});
 visit(children);
 return <div className={className}><AppSelect value={String(value??"")} options={entries} label={label} disabled={disabled} onChange={v=>onChange?.({target:{value:v}})}/></div>;
}
type DateTimeProps={value?:string;onChange?:(event:FieldChange)=>void;required?:boolean;disabled?:boolean;min?:string;max?:string;step?:string|number;"aria-label"?:string;className?:string};
const pad=(n:number)=>String(n).padStart(2,"0");
const dateValue=(d:Date)=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
function validDate(v:string){if(!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;const d=new Date(v+"T12:00:00");return !Number.isNaN(d.getTime())&&dateValue(d)===v;}
const monthName=(d:Date)=>new Intl.DateTimeFormat("cs-CZ",{month:"long",year:"numeric"}).format(d);
export function AppDateField({value="",onChange,required,disabled,min,max,"aria-label":label,className}:DateTimeProps){
 const [open,setOpen]=useState(false),[month,setMonth]=useState(()=>new Date());
 const start=()=>{const d=validDate(value)?new Date(value+"T12:00:00"):new Date();setMonth(new Date(d.getFullYear(),d.getMonth(),1,12));setOpen(true);};
 const change=(v:string)=>onChange?.({target:{value:v}});
 const days=new Date(month.getFullYear(),month.getMonth()+1,0,12).getDate(),offset=(new Date(month.getFullYear(),month.getMonth(),1,12).getDay()+6)%7;
 const permitted=(v:string)=>(!min||v>=min)&&(!max||v<=max);
 return <div className={"fit-date-field "+(className??"")}><div className="fit-date-input"><input aria-label={label} type="text" value={value} required={required} disabled={disabled} placeholder="RRRR-MM-DD" autoComplete="off" onChange={e=>change(e.target.value)}/><button type="button" className="icon-button" disabled={disabled} aria-label="Otevřít kalendář" onClick={start}><CalendarDays size={20}/></button></div>{value&&!validDate(value)&&<small role="status">Použij platné datum RRRR-MM-DD.</small>}{open&&<AppModal title="Vybrat datum" onClose={()=>setOpen(false)}><div className="fit-calendar-head"><button type="button" aria-label="Předchozí měsíc" onClick={()=>setMonth(d=>new Date(d.getFullYear(),d.getMonth()-1,1,12))}><ChevronLeft size={20}/></button><b>{monthName(month)}</b><button type="button" aria-label="Další měsíc" onClick={()=>setMonth(d=>new Date(d.getFullYear(),d.getMonth()+1,1,12))}><ChevronRight size={20}/></button></div><div className="fit-calendar-grid">{["Po","Út","St","Čt","Pá","So","Ne"].map(d=><small key={d}>{d}</small>)}{Array.from({length:offset},(_,i)=><span key={"blank"+i}/>)}{Array.from({length:days},(_,i)=>{const v=dateValue(new Date(month.getFullYear(),month.getMonth(),i+1,12));return <button type="button" key={v} disabled={!permitted(v)} aria-label={v} aria-pressed={v===value} className={v===value?"selected":""} onClick={()=>{change(v);setOpen(false);}}>{i+1}</button>;})}</div><div className="fit-modal-actions"><button type="button" className="secondary" disabled={!permitted(dateValue(new Date()))} onClick={()=>{change(dateValue(new Date()));setOpen(false);}}>Dnes</button>{!required?<button type="button" onClick={()=>{change("");setOpen(false);}}>Vymazat</button>:<button type="button" onClick={()=>setOpen(false)}>Zpět</button>}</div></AppModal>}</div>;
}
export function AppTimeField({value="",onChange,required,disabled,step,"aria-label":label,className}:DateTimeProps){
 const [open,setOpen]=useState(false),[draft,setDraft]=useState(""),seconds=String(step)==="1"||value.length===8;
 const change=(v:string)=>onChange?.({target:{value:v}});
 const valid=(v:string)=>/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(v);
 const parts=(valid(draft)?draft:seconds?"12:00:00":"12:00").split(":");
 const setPart=(i:number,v:string)=>{const next=[...parts];next[i]=v;if(seconds&&next.length<3)next.push("00");setDraft(next.join(":"));};
 const opts=(n:number)=>Array.from({length:n},(_,i)=>({value:pad(i),label:pad(i)}));
 return <div className={"fit-date-field "+(className??"")}><div className="fit-date-input"><input type="text" aria-label={label} value={value} required={required} disabled={disabled} placeholder={seconds?"HH:MM:SS":"HH:MM"} onChange={e=>change(e.target.value)}/><button type="button" className="icon-button" disabled={disabled} aria-label="Vybrat čas" onClick={()=>{setDraft(valid(value)?value:seconds?"12:00:00":"12:00");setOpen(true);}}><Clock size={20}/></button></div>{value&&!valid(value)&&<small role="status">Použij platný čas HH:MM.</small>}{open&&<AppModal title="Vybrat čas" onClose={()=>setOpen(false)}><div className="fit-time-options"><AppSelect label="Hodiny" value={parts[0]} options={opts(24)} onChange={v=>setPart(0,v)}/><AppSelect label="Minuty" value={parts[1]} options={opts(60)} onChange={v=>setPart(1,v)}/>{seconds&&<AppSelect label="Sekundy" value={parts[2]??"00"} options={opts(60)} onChange={v=>setPart(2,v)}/>}</div><div className="fit-modal-actions"><button type="button" className="secondary" onClick={()=>{if(!required)change("");setOpen(false);}}>{required?"Zpět":"Vymazat"}</button><button type="button" className="primary" onClick={()=>{change(draft);setOpen(false);}}>Potvrdit čas</button></div></AppModal>}</div>;
}
