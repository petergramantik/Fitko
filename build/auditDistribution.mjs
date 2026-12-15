import { readdir, readFile, stat } from "node:fs/promises";
import { join, relative } from "node:path";
import assert from "node:assert/strict";

const root = new URL("../dist/", import.meta.url);
const dist = await import("node:url").then(({fileURLToPath})=>fileURLToPath(root));
const files = [];
async function walk(dir) {
  for (const entry of await readdir(dir, {withFileTypes:true})) {
    const path = join(dir,entry.name);
    if(entry.isDirectory()) await walk(path);
    else if(entry.isFile()) files.push(path);
  }
}
await walk(dist);
assert.ok(files.some(path=>relative(dist,path)==="index.html"),"Missing built application");
assert.ok(files.some(path=>/\.js$/i.test(path)),"Missing JS bundle");
const retired = [
  "Trénink A · podle dodaného plánu",
  "Trénink B · podle dodaného plánu",
  "BH Reset · 15 min",
  "BH Reset · 5 min",
  "Footwork Reset · 20 min",
  "Footwork Reset · 5 min",
  "fitko-setup-v1",
];
let checked=0;
for(const path of files) {
  const name=relative(dist,path);
  assert.ok(!/\.(?:fitko|zip)$/i.test(name),"Unexpected packaged training archive: "+name);
  if(!/\.(?:js|mjs|json|map|html|css|webmanifest|txt)$/i.test(name)) continue;
  const content=await readFile(path,"utf8");
  for(const marker of retired)assert.ok(!content.includes(marker), "Retired personal plan content in "+name+": "+marker);
  checked++;
}
const sizes=await Promise.all(files.map(path=>stat(path)));
console.log("Distribution audit passed: "+checked+" text files checked, "+files.length+" total files, "+sizes.reduce((n,f)=>n+f.size,0)+" bytes.");
