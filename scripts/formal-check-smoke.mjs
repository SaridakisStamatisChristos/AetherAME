import assert from "node:assert/strict";
import {checkFormalStatement} from "../src/formal-check.js";
const a=["atom","a"],b=["atom","b"],v=["bound",0];
const cases=[
 ["multivariate",{source:"(x+y)^2=x^2+2*x*y+y^2"}],
 ["integer",{source:"(x+1)^2=x^2+2*x+1"}],
 ["rational",{source:"(x^2-y^2)/(x-y)=x+y"}],
 ["prop",{premises:[a,["imp",a,b]],goal:b}],
 ["fol",{premises:[["forall",["pred","P",v]]],goal:["pred","P",["const","a"]]}]
];
for(const [kind,input] of cases){const r=checkFormalStatement(kind,input);assert.equal(r.status,"VERIFIED_BY_COQC",JSON.stringify(r))}
for(const [kind,input] of [["integer",{source:"2+2=5"}],["prop",{premises:[a],goal:b}]])assert.equal(checkFormalStatement(kind,input).status,"NOT_PROVED");
console.log("Optional Coq execution bridge: 5 verified statements, 2 rejected proof attempts.");
