import test from "node:test";
import assert from "node:assert/strict";
import {factorOverQ} from "../src/factor-complete.js";
import {factorMultivariate} from "../src/multivariate.js";
import {verifyCompleteFactorization,verifyCompleteMultivariateFactorization} from "../src/factor-checker.js";
test("independent irreducibility certification for full factorizations",()=>{for(const p of [["2","0","3","0","1"],["1","0","0","0","1"],["4","0","4","0","1"],["1","-2","1"],["0"],["7"]]){const f=factorOverQ(p);assert.equal(verifyCompleteFactorization(p,f).status,"VALID",JSON.stringify(f))}const p=["2","0","3","0","1"];assert.equal(verifyCompleteFactorization(p,{status:"COMPLETE",unit:"1",factors:[p],unresolved:[]}).status,"INVALID")});
test("independent multivariate irreducibility and reconstruction",()=>{for(const s of ["x^2-y^2","(x+y)*(x+1)","x*y","(x+y)^2","x+y","7","0"]){const f=factorMultivariate(s);assert.equal(verifyCompleteMultivariateFactorization(s,f).status,"VALID",s+" "+JSON.stringify(f))}const s="x^2-y^2",r=factorMultivariate(s);const merged=r.sourceCertificate.normalForm.map(t=>({...t,coefficient:t.coefficient==="1"?"-1":"1"}));const forged={...r,factors:[merged]};assert.equal(verifyCompleteMultivariateFactorization(s,forged).status,"INVALID")});

test("zero factorization label cannot be forged for nonzero constant",()=>{const r=factorMultivariate("7");assert.equal(verifyCompleteMultivariateFactorization("7",{...r,status:"ZERO"}).status,"INVALID")});
