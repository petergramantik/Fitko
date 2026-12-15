import {readdirSync,readFileSync,existsSync,statSync} from "node:fs";
import {resolve,dirname,relative} from "node:path";
const root=process.cwd();
const ext=["",".ts",".tsx",".js",".mjs",".json","/index.ts","/index.tsx","/index.js"];
const visited=new Set();
function visit(file){
 file=resolve(file);if(visited.has(file))return;visited.add(file);
 if(!/\.(?:tsx?|m?js)$/.test(file))return;
 const source=readFileSync(file,"utf8");
 // Conservative lexical inventory: overinclude relative strings (including
 // dynamic imports and comments) rather than risk deleting a used module.
 // This report is not an automatic deletion mechanism.
 for(const i of source.matchAll(/["'](\.{1,2}\/[^"'\r\n]+)["']/g)){
  const target=resolve(dirname(file),i[1]);
  const match=ext.map(e=>target+e).find(p=>existsSync(p)&&statSync(p).isFile());if(match)visit(match);
 }
}
for(const f of ["src/main.tsx","vite.config.ts","src/storage/serviceWorker.js"])visit(f);
function walk(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(resolve(dir,e.name)):[resolve(dir,e.name)]);}
const unused=walk(resolve(root,"src")).filter(p=>/\.(?:tsx?|m?js)$/.test(p)&&!/\.d\.ts$/.test(p)&&!visited.has(p)).map(p=>relative(root,p)).sort();
console.log("Production dependency audit: "+visited.size+" reachable files; "+unused.length+" unreachable source candidates.");
for(const p of unused)console.log("UNUSED_SOURCE "+p);
