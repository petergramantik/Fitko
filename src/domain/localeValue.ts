// Stable fallback independent of insertion order, including regional BCP 47 tags.
export function localeValue<T>(map:Record<string,T>,language:string):T|undefined{
 const keys=Object.keys(map).sort().filter(k=>typeof map[k]!=="string"||String(map[k]).trim());
 const requested=language.toLowerCase();
 for(const tag of [requested,requested.split("-")[0],"en","cs"]){
  const key=keys.find(k=>k.toLowerCase()===tag)??keys.find(k=>k.toLowerCase().startsWith(tag+"-"));
  if(key)return map[key];
 }
 return keys.length?map[keys[0]]:undefined;
}
