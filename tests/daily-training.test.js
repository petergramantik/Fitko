import test from "node:test";
import assert from "node:assert/strict";
import {dailySelection,dailyCardKey,dismissDaily,restoreDaily,addDaily,plannedMinutes} from "../src/domain/dailyTraining.ts";
import {projectNative,nativeChoices,scheduledDashboardChoices,workoutKind} from "../src/domain/opensetActivity.ts";
const date="2026-12-15",tomorrow="2026-12-16",base={events:[],sessions:[],workouts:[],measurements:[],health:[],nutrition:[]};
const p=(id,name,kind="table-tennis")=>({id,token:id,importedAt:0,document:{id,name,sports:[kind],app_fitko_schedule:"regular",duration:{value:5,unit:"min"}}});
const short=p("short","BH Reset 5 min"),long=p("long","BH Reset 15 min"),strength=p("strength","Strength A","strength"),strengthB=p("strengthB","Strength B","strength"),plans=[short,long,strength,strengthB],kind=p=>workoutKind(p.document);
test("daily dismissal covers whole duration group, leaves future dates and plans unchanged",()=>{
 const key=dailyCardKey(short,kind(short));assert.equal(key,dailyCardKey(long,kind(long)));
 const data=dismissDaily(base,date,{key,label:"BH Reset",occurrenceIds:[]});
 assert.equal(dailySelection(data,date).dismissed.length,1);assert.equal(dailySelection(data,tomorrow).dismissed.length,0);
 assert.equal(dailySelection(restoreDaily(data,date,key),date).dismissed.length,0);assert.deepEqual(base.events,[]);
 assert.equal(dailyCardKey(strength,"strength",true),dailyCardKey(strengthB,"strength",true));
});
test("manual choice creates a single dated calendar occurrence, pins exact duration and can be restored",()=>{
 const add=(data,plan,id)=>addDaily(data,date,plan,kind(plan),plan.document.name,projectNative(data,[],date,date,true),plans,kind,id);
 let data=add(base,long,"event-1");data=add(data,long,"event-2");
 assert.equal(data.events.length,1);assert.equal(data.events[0].recurrence,"none");assert.deepEqual(dailySelection(data,date).manualIds,["long"]);
 let raw=projectNative(data,[],date,date,true);
 const chosen=scheduledDashboardChoices(plans,[],raw,date,{},new Set(dailySelection(data,date).manualIds));
 assert.equal(chosen.remaining[0].event.openSetWorkoutId,"long");assert.equal(chosen.groups.length,0);
 assert.ok(!nativeChoices(plans,[],raw,date).some(x=>x.plan.id==="short"));
 const key=dailyCardKey(long,kind(long));data=dismissDaily(data,date,{key,label:"BH Reset",occurrenceIds:[raw[0].id]});
 assert.equal(projectNative(data,[],date,date)[0].status,"cancelled");assert.equal(projectNative(data,[],date,date,true)[0].status,"planned");
 assert.equal(projectNative(data,[],tomorrow,tomorrow).length,0);
 data=add(data,long,"event-3");assert.equal(data.events.length,1);assert.equal(projectNative(data,[],date,date)[0].status,"planned");
});
test("manual pin overrides another calendar variant without changing its original event",()=>{
 let data=addDaily(base,date,short,kind(short),short.document.name,[],plans,kind,"short-event");
 data=addDaily(data,date,long,kind(long),long.document.name,projectNative(data,[],date,date,true),plans,kind,"long-event");
 const chosen=scheduledDashboardChoices(plans,[],projectNative(data,[],date,date,true),date,{},new Set(dailySelection(data,date).manualIds));
 assert.deepEqual(chosen.remaining.map(e=>e.event.openSetWorkoutId),["long"]);assert.equal(chosen.groups.length,0);
 assert.equal(data.events.length,2);
});
test("calendar duration uses declared duration or clearly identified fallback",()=>{
 assert.deepEqual(plannedMinutes(short),{minutes:5,estimated:false});
 assert.deepEqual(plannedMinutes({...short,document:{...short.document,duration:undefined}}),{minutes:60,estimated:true});
});
