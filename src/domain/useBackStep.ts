import {useEffect,useRef} from "react";
// Local views register only while open. The most recently opened one gets first refusal.
// The App owns browser history; local handlers never navigate the browser directly.
const steps:(()=>void)[]=[];
export function consumeLocalBack():boolean{
 const last=steps.at(-1);if(!last)return false;last();return true;
}
export function useBackStep(active:boolean,back:()=>void){
 const current=useRef(back);current.current=back;
 useEffect(()=>{if(!active)return;const handler=()=>current.current();steps.push(handler);
 return()=>{const index=steps.lastIndexOf(handler);if(index>=0)steps.splice(index,1);};},[active]);
}
