import test from "node:test";
import assert from "node:assert/strict";
import {isRegularPlan} from "../src/domain/planSchedule.ts";
test("original A and B remain regular while explicit classification wins",()=>{
 for(const id of ["A","B"]){assert.equal(isRegularPlan({id,name:id,exercises:[]}),true);assert.equal(isRegularPlan({id,name:id,exercises:[],regular:false}),false);}
 assert.equal(isRegularPlan({id:"x",name:"X",exercises:[]}),false);
 assert.equal(isRegularPlan({id:"x",name:"X",exercises:[],slot:"A"}),true);
 assert.equal(isRegularPlan({id:"x",name:"X",kind:"mobility",steps:[],category:"footwork"}),true);
 assert.equal(isRegularPlan({id:"x",name:"X",kind:"mobility",steps:[],category:"footwork",regular:false}),false);
});
