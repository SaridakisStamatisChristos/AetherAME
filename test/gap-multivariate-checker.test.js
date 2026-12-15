import test from "node:test";
import assert from "node:assert/strict";
import {rationalMultivariate} from "../src/multivariate.js";
import {verifyMultivariateRational} from "../src/multivariate-checker.js";
test("independent multivariate quotient and domain evidence",()=>{for(const s of ["(x^2-y^2)/(x-y)","1/(1/(x+y))","(x/y)^0","0/(x-y)","1/(x-x)","(x/y)/(y/x)","(a+b)/(a*b)"]){const r=rationalMultivariate(s);assert.equal(verifyMultivariateRational(s,r).status,"VALID",s+" "+JSON.stringify(r))}const s="(x^2-y^2)/(x-y)",r=rationalMultivariate(s);assert.equal(verifyMultivariateRational(s,{...r,nonzero:[]}).status,"INVALID");assert.equal(verifyMultivariateRational(s,{...r,numerator:[]}).status,"INVALID")});

test("forged reduced status is rejected even when quotient and domain are correct",()=>{const s="(x^2-y^2)/(x-y)",r=rationalMultivariate(s),unreduced={...r,numerator:[{powers:[["x",2]],coefficient:"-1"},{powers:[["y",2]],coefficient:"1"}],denominator:[{powers:[["x",1]],coefficient:"-1"},{powers:[["y",1]],coefficient:"1"}],reduction:"REDUCED"};assert.equal(verifyMultivariateRational(s,unreduced).status,"INVALID");assert.equal(verifyMultivariateRational(s,{...unreduced,reduction:"EXACT_UNREDUCED"}).status,"VALID")});
