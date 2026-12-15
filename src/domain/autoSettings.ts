export type AutoSettings={sound:boolean;voice:boolean;vibration:boolean;wakeLock:boolean;countdown:boolean;prepareSeconds:number;resumeSeconds:number};
export const defaultAutoSettings:AutoSettings={sound:true,voice:true,vibration:false,wakeLock:true,countdown:true,prepareSeconds:5,resumeSeconds:3};
const key="fitko-auto-settings-v1";
export function readAutoSettings():AutoSettings{
 const defaults={...defaultAutoSettings};try{const raw=JSON.parse(localStorage.getItem(key)??"null");if(!raw||typeof raw!=="object")return defaults;
 for(const k of ["sound","voice","vibration","wakeLock","countdown"] as const)if(typeof raw[k]==="boolean")defaults[k]=raw[k];
 if([0,3,5,10].includes(raw.prepareSeconds))defaults.prepareSeconds=raw.prepareSeconds;
 if([0,3,5].includes(raw.resumeSeconds))defaults.resumeSeconds=raw.resumeSeconds;
 }catch{}return defaults;
}
export function writeAutoSettings(settings:AutoSettings){try{localStorage.setItem(key,JSON.stringify(settings));return true;}catch{return false;}}
