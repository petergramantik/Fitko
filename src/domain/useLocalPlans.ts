import {useEffect,useState} from "react";
import {listPackages,type StoredPackage} from "./fitkoV2Store";
export function useLocalPlans(){
 const [plans,setPlans]=useState<StoredPackage[]>([]),[error,setError]=useState(false),[loading,setLoading]=useState(true);
 useEffect(()=>{let mounted=true,sequence=0;const reload=()=>{const n=++sequence;void listPackages().then(p=>{if(mounted&&n===sequence){setPlans(p);setError(false);setLoading(false);}}).catch(()=>{if(mounted&&n===sequence){setError(true);setLoading(false);}});};reload();window.addEventListener("fitko-portable-changed",reload);window.addEventListener("focus",reload);return()=>{mounted=false;window.removeEventListener("fitko-portable-changed",reload);window.removeEventListener("focus",reload);};},[]);
 return {plans,error,loading};
}
