import test from "node:test";import assert from "node:assert/strict";
import {exportFormalPropositional} from "../src/formal-propositional.js";
test("propositional formal bridge uses finite valuation theorem",()=>{const a=["atom","a"],b=["atom","b"],r=exportFormalPropositional([a,["imp",a,b]],b);assert.equal(r.status,"SOURCE_GENERATED_NOT_CHECKED");assert.match(r.coq,/apply check_sound/);assert.equal(Object.keys(r.atoms).length,2);assert.throws(()=>exportFormalPropositional([],["eq","x=x"]))});
