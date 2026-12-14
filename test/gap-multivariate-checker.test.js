import test from "node:test";
import assert from "node:assert/strict";
import {rationalMultivariate} from "../src/multivariate.js";
import {verifyMultivariateRational} from "../src/multivariate-checker.js";
test("independent multivariate quotient and domain evidence",()=>{for(const s of ["(x^2-y^2)/(x-y)","1/(1/(x+y))","(x/y)^0","0/(x-y)","1/(x-x)","(x/y)/(y/x)","(a+b)/(a*b)"]){const r=rationalMultivariate(s);assert.equal(verifyMultivariateRational(s,r).status,"VALID",s+" "+JSON.stringify(r))}const s="(x^2-y^2)/(x-y)",r=rationalMultivariate(s);assert.equal(verifyMultivariateRational(s,{...r,nonzero:[]}).status,"INVALID");assert.equal(verifyMultivariateRational(s,{...r,numerator:[]}).status,"INVALID")});
