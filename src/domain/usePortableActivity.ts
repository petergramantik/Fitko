import {useEffect,useState} from "react";
import {listRuns,type PortableRun} from "./fitkoV2Store";
import {portableOccurrences} from "./fitkoActivity";
export function usePortableActivity(){const [runs,setRuns]=useState<PortableRun[]>([]);const [error,setError]=useState(false);
 useEffect(()=>{let mounted=true;let sequence=0;const refresh=()=>{const n=++sequence;void listRuns().then(r=>{if(mounted&&n===sequence){setRuns(r);setError(false);}}).catch(()=>{if(mounted&&n===sequence)setError(true);});};refresh();window.addEventListener("fitko-portable-changed",refresh);window.addEventListener("focus",refresh);return()=>{mounted=false;window.removeEventListener("fitko-portable-changed",refresh);window.removeEventListener("focus",refresh);};},[]);
 return {runs,occurrences:portableOccurrences(runs),active:runs.find(r=>r.id==="active"),error};
}
