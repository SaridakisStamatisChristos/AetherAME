import test from "node:test";
import assert from "node:assert/strict";
import {transmuteGeometry,calculus,definiteIntegral,verifyTransformation} from "../src/transmutation.js";
import {analyze} from "../src/kernel.js";
import {check} from "../src/checker.js";
function verified(source,record){assert.equal(verifyTransformation(source,record).status,"VALID",source);if(record.equivalence)assert.equal(check(record.equivalence.source,record.equivalence.certificate).status,"VALID");if(record.substitution)assert.equal(check(record.substitution.source,record.substitution.certificate).status,"VALID")}
test("geometry classification and verified parameter maps",()=>{
 const cases=[["2*x+4*y=6","LINE"],["x=3","LINE"],["x^2+y^2=25","CIRCLE"],["(x-2)^2+(y+1)^2=9","CIRCLE"],["x^2+y^2=0","POINT"],["x^2+y^2=-1","EMPTY_CIRCLE"],["x^2+y^2=2","CIRCLE"],["y=2*x^2-4*x+3","PARABOLA"],["x=2*y^2-4*y+3","PARABOLA"],["0=0","PLANE"],["2=3","EMPTY"],["x^2-y^2=1","UNSUPPORTED"]];
 for(const [s,k] of cases){const r=transmuteGeometry(s);assert.equal(r.model.kind,k,s);verified(s,r)}
 const c=transmuteGeometry("(x-2)^2+(y+1)^2=9");assert.deepEqual(c.parameterization.excludedPoints,[["-1","-1"]]);assert.equal(c.parameterization.nonzeroDenominatorReason,"ONE_PLUS_REAL_SQUARE");
 assert.equal(transmuteGeometry("x^2+y^2=2").parameterization.kind,"UNSUPPORTED_PARAMETERIZATION");
 const forged=structuredClone(c);forged.model.radiusSquared="16";assert.equal(verifyTransformation("(x-2)^2+(y+1)^2=9",forged).status,"INVALID");
 const hole=structuredClone(c);hole.parameterization.excludedPoints=[];assert.equal(verifyTransformation("(x-2)^2+(y+1)^2=9",hole).status,"INVALID");
 assert.throws(()=>transmuteGeometry("x^2+z^2=1"));
 assert.throws(()=>transmuteGeometry("x+y=1","x","y","x"));
 verified("a^2+b^2=4",transmuteGeometry("a^2+b^2=4","a","b","u"));
});
test("polynomial calculus, antiderivative round trip and exact definite integrals",()=>{
 for(const s of ["x^3+2*x-5","(x+y)^3","0","7","x*y^2+3*x^2/7"]){
  const d=calculus(s,"x","derivative"),i=calculus(s,"x","integral");verified(s,d);verified(s,i);
  const round=calculus(i.expression,"x","derivative");assert.equal(analyze(round.expression+"=("+s+")").status,"IDENTITY");
 }
 const d=calculus("x^3/3+2*x","x","derivative");assert.equal(analyze(d.expression+"=x^2+2").status,"IDENTITY");
 const i=definiteIntegral("x^2","0","3");assert.equal(i.value,"9");verified("x^2",i);
 assert.equal(definiteIntegral("x^2","3","0").value,"-9");assert.equal(definiteIntegral("x","0","1/2").value,"1/8");
 assert.throws(()=>definiteIntegral("x*y","0","1"));
 const forged=structuredClone(i);forged.value="10";assert.equal(verifyTransformation("x^2",forged).status,"INVALID");
});
