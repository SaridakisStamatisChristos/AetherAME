import test from "node:test";
import assert from "node:assert/strict";
import {isolateRealRoots} from "../src/real-algebra.js";
import {verifyRealRoots} from "../src/real-checker.js";
import {assessFiniteLaw,verifyFiniteLaw} from "../src/finite-algebra.js";
import {integrateRationalExponential,verifyRationalExponentialIntegral} from "../src/rational-exp-integral.js";
import {modes,execute,validateRequest} from "../src/workstation.js";
test("reject omitted root evidence even in sparse direct API arrays",()=>{
 const p=["-2","0","1"],r=isolateRealRoots(p);assert.equal(verifyRealRoots(p,r).status,"VALID");
 assert.equal(verifyRealRoots(p,{...r,roots:new Array(2)}).status,"INVALID");
 const sparse=r.roots.slice();delete sparse[0];assert.equal(verifyRealRoots(p,{...r,roots:sparse}).status,"INVALID");
});
test("finite counterexample evidence verifies first-failure provenance",()=>{
 const table=[[0,1],[1,0]],left=["v",0],right=["v",1],r=assessFiniteLaw(table,left,right);
 assert.equal(verifyFiniteLaw(table,r).status,"VALID");
 assert.equal(verifyFiniteLaw(table,{...r,assignments:3,witness:{values:[0,1],left:0,right:1}}).status,"INVALID");
});
test("independent differential matrix rejects false negative and shifted bounds",()=>{
 const s="1/x-1/x^2",q=["0","1"],r=integrateRationalExponential(s,q);
 assert.equal(r.status,"INTEGRATED");assert.equal(verifyRationalExponentialIntegral(s,q,"x",r).status,"VALID");
 const forged={...r,degreeBound:-1,status:"NO_RATIONAL_COEFFICIENT_PRIMITIVE",numerator:null,linear:null};
 assert.equal(verifyRationalExponentialIntegral(s,q,"x",forged).status,"INVALID");
 assert.equal(verifyRationalExponentialIntegral(s,q,"x",{...r,denominator:["1"]}).status,"INVALID");
 const t="1+x",p=["0","0","1"],negative=integrateRationalExponential(t,p);assert.equal(negative.status,"NO_RATIONAL_COEFFICIENT_PRIMITIVE");assert.equal(verifyRationalExponentialIntegral(t,p,"x",negative).status,"VALID");
});
test("legacy workstation modes expose verification and reject sparse requests",()=>{
 assert.throws(()=>validateRequest({mode:"identity",args:new Array(1)}));
 for(const mode of ["factor","linear","rational","calculus","integral"]){const r=execute({mode,args:modes[mode].example});assert.equal(r.verification.status,"VALID",mode)}
});
