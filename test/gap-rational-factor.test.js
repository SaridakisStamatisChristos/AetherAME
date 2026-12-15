import test from "node:test";
import assert from "node:assert/strict";
import {rationalExpression} from "../src/algebra.js";
import {verifyRational} from "../src/rational-checker.js";
import {factorOverQ} from "../src/factor-complete.js";
import {exactToolkit} from "../src/exact-tools.js";
test("rational independent algebra and domain checking",()=>{for(const s of ["(x^2-1)/(x-1)","1/(1/x)","(1/x)^0","0/(x-2)","1/(x-x)","(x/2+1)/(x^2+1)","1/(x/x)","(x/x)/(x/x)"]){const r=rationalExpression(s);assert.equal(verifyRational(s,"x",r).status,"VALID",s)}const s="(x^2-1)/(x-1)",r=rationalExpression(s);assert.equal(verifyRational(s,"x",{...r,nonzero:[]}).status,"INVALID");assert.equal(verifyRational(s,"x",{...r,numerator:["2","1"]}).status,"INVALID")});
test("Kronecker factor search goes beyond rational roots",()=>{const cases=[["2","0","3","0","1"],["1","0","0","0","1"],["4","0","4","0","1"],["1","-2","1"],["1/2","0","3/4","0","1/4"]];for(const p of cases){const r=factorOverQ(p),k=exactToolkit();let prod=[k.read(r.unit)];for(const f of [...r.factors,...r.unresolved])prod=k.pMul(prod,k.poly(f));assert.ok(k.pEq(prod,k.poly(p)),JSON.stringify(r));assert.equal(r.status,"COMPLETE",JSON.stringify(r))}assert.deepEqual(factorOverQ(cases[0]).factors,[["1","0","1"],["2","0","1"]]);assert.equal(factorOverQ(cases[1]).factors.length,1);assert.equal(factorOverQ(cases[2]).factors.length,2)});
