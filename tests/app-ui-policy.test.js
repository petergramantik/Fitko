import test from "node:test";
import assert from "node:assert/strict";
import {readdirSync,readFileSync} from "node:fs";
import {join} from "node:path";
function files(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(join(dir,e.name)):[join(dir,e.name)]);}
test("application uses owned dialogs, selects and calendar controls",()=>{
 const forbidden=/(?<![\w.])(?:confirm|alert|prompt)\s*\(|\b(?:window|globalThis|self)\s*\.\s*(?:confirm|alert|prompt)\s*\(|<select\b|\btype\s*=\s*["'](?:date|time|datetime-local)["']|\.showPicker\s*\(/;
 const violations=files("src").filter(p=>/\.(tsx?|jsx?)$/.test(p)).flatMap(p=>readFileSync(p,"utf8").split("\n").flatMap((line,i)=>forbidden.test(line)?[p+":"+(i+1)]:[]));
 assert.deepEqual(violations,[],"Use AppDialog, AppSelectField or AppDateField/AppTimeField instead.");
});
