import test from "node:test";
import assert from "node:assert/strict";
import {exerciseTextSections} from "../src/domain/exerciseText.ts";

const name="Reset úchopu";
const description="Drž pálku bezpečně, krátce ji mírně zpevni, pak povol palec a ukazovák. Netlač prsty trvale proti sobě.";
const note=text=>({label:"Poznámka k cviku",text});
test("duplicate title-prefixed instructions from imported short workout appear once",()=>{
 for(const prefix of [" — "," – ",": "," - "])assert.deepEqual(exerciseTextSections(name,description,undefined,[note(name+prefix+description)]),[{label:undefined,text:description}]);
 assert.equal(exerciseTextSections(name,description,undefined,[note(description.toUpperCase().replaceAll(" ","  "))]).length,1);
});
test("prefer longer complete version, retain complementary or distinct safety cues",()=>{
 const longer=description+" Uvolňuj stisk i mezi údery.";
 assert.deepEqual(exerciseTextSections(name,description,undefined,[note(name+" — "+longer)]),[{label:undefined,text:longer}]);
 assert.equal(exerciseTextSections(name,longer,undefined,[note(description)]).length,1);
 assert.deepEqual(exerciseTextSections("Cvik","Zadrž dech.",undefined,[note("Nezadrž dech.")]).map(s=>s.text),["Zadrž dech.","Nezadrž dech."]);
 assert.equal(exerciseTextSections("Cvik","Drž 1,5 s.",undefined,[note("Drž 15 s.")]).length,2);
});
test("all Plus text fields and movement phases are retained in order",()=>{
 const guide={setup:"Příprava 1",phases:[{title:"Fáze jedna",instruction:"Pokyn 1"},{title:"Fáze dvě",instruction:"Pokyn 2"},{title:"Fáze tři",instruction:"Pokyn 3"}],breathing:"Dýchací pokyn",checkpoints:["Kontrola A","Kontrola B"],mistakes:[{mistake:"Chybný pohyb",correction:"Oprav pohyb"}],details:[{title:"Detail",instruction:"Celý detail"}],safety:["Bezpečnost A","Bezpečnost B"],illustrations:[{caption:"Popisek",kind:"detail"}],mediaNote:"Poznámka k médiím",muscles:[{name:"Biceps",role:"primary"}]};
 const sections=exerciseTextSections("Cvik","Základní celý popis",guide,[note("Pokyn 2"),note("Samostatný doplňující pokyn")]);
 assert.deepEqual(sections.map(s=>s.text),["Základní celý popis","Příprava 1","Pokyn 1","Pokyn 2","Pokyn 3","Dýchací pokyn","Kontrola A","Kontrola B","Chybný pohyb\nOprav pohyb","Celý detail","Bezpečnost A","Bezpečnost B","Popisek","Poznámka k médiím","Biceps (hlavní)","Samostatný doplňující pokyn"]);
 assert.deepEqual(sections.slice(2,5).map(s=>s.label),["Fáze jedna","Fáze dvě","Fáze tři"]);
});
test("set-specific distinct instructions retain their scope and missing data remain empty",()=>{
 const sections=exerciseTextSections("Cvik",undefined,undefined,[{label:"Poznámka – série 1",text:"Použij 5 kg."},{label:"Poznámka – série 2",text:"Použij 10 kg."}]);
 assert.equal(sections.length,2);assert.equal(sections[1].label,"Poznámka – série 2");
 assert.deepEqual(exerciseTextSections("Cvik",undefined,undefined),[]);
});
