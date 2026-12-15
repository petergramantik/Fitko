import {createContext,useCallback,useContext,useEffect,useId,useRef,useState,type ReactNode} from "react";
import {AlertTriangle,Check,ChevronDown,X} from "lucide-react";
import {useBackStep} from "../domain/useBackStep";
type ModalProps={title:string;children:ReactNode;onClose:()=>void};
export function AppModal({title,children,onClose}:ModalProps){
 const id=useId(),ref=useRef<HTMLDivElement>(null),close=useRef(onClose);close.current=onClose;
 useBackStep(true,()=>close.current());
 useEffect(()=>{const before=document.activeElement instanceof HTMLElement?document.activeElement:null;const scroll=document.body.style.overflow;document.body.style.overflow="hidden";ref.current?.querySelector<HTMLElement>("[data-initial-focus],button,input")?.focus();return()=>{document.body.style.overflow=scroll;if(before?.isConnected)before.focus();};},[]);
 return <div className="fit-modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)close.current();}}><div className="fit-modal" ref={ref} role="dialog" aria-modal="true" aria-labelledby={id} onKeyDown={e=>{if(e.key==="Escape"){e.preventDefault();e.stopPropagation();close.current();}if(e.key==="Tab"){const elements=Array.from(ref.current?.querySelectorAll<HTMLElement>("button:not([disabled]),input:not([disabled]),textarea:not([disabled]),a[href],[tabindex='0']")??[]).filter(n=>n.getClientRects().length);const first=elements[0],last=elements.at(-1);if(e.shiftKey&&document.activeElement===first&&last){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last&&first){e.preventDefault();first.focus();}}}}><div className="fit-modal-header"><h2 id={id}>{title}</h2><button className="icon-button" aria-label="Zavřít dialog" onClick={onClose}><X size={20}/></button></div>{children}</div></div>;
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
 return <ConfirmContext.Provider value={ask}>{children}{request&&<AppModal title={request.title} onClose={()=>finish(false)}><p className="fit-modal-message">{request.danger&&<AlertTriangle size={20}/>}<span>{request.message}</span></p><div className="fit-modal-actions"><button className="secondary" data-initial-focus onClick={()=>finish(false)}>Zpět</button><button className={request.danger?"fit-danger":"primary"} onClick={()=>finish(true)}>{request.accept}</button></div></AppModal>}</ConfirmContext.Provider>;
}
export type SelectOption={value:string;label:ReactNode;disabled?:boolean};
export function AppSelect({value,options,onChange,label,disabled=false}:{value:string;options:SelectOption[];onChange:(value:string)=>void;label:string;disabled?:boolean}){
 const [open,setOpen]=useState(false),id=useId(),ref=useRef<HTMLDivElement>(null),button=useRef<HTMLButtonElement>(null);
 useBackStep(open,()=>{setOpen(false);button.current?.focus();});
 useEffect(()=>{if(!open)return;const close=(e:PointerEvent)=>{if(!ref.current?.contains(e.target as Node))setOpen(false);};document.addEventListener("pointerdown",close);return()=>document.removeEventListener("pointerdown",close);},[open]);
 return <div className="fit-select" ref={ref} onKeyDown={e=>{if(e.key==="Escape"&&open){e.stopPropagation();setOpen(false);button.current?.focus();}}}><button ref={button} type="button" className="fit-select-trigger" aria-label={label} aria-haspopup="listbox" aria-expanded={open} aria-controls={open?id:undefined} disabled={disabled} onClick={()=>setOpen(!open)}><span>{options.find(o=>o.value===value)?.label??label}</span><ChevronDown size={16}/></button>{open&&<div className="fit-select-options" role="listbox" aria-label={label} id={id}>{options.map(o=><button type="button" key={o.value} role="option" aria-selected={value===o.value} disabled={o.disabled} onClick={()=>{onChange(o.value);setOpen(false);button.current?.focus();}}><span>{o.label}</span>{value===o.value&&<Check size={16}/>}</button>)}</div>}</div>;
}
