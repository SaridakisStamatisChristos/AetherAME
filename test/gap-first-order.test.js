import test from "node:test";
import assert from "node:assert/strict";
import {proveFirstOrder} from "../src/first-order.js";
import {verifyFirstOrder} from "../src/first-order-checker.js";
function tests(prove,verify,assert){
 const v=["bound",0],a=["const","a"],b=["const","b"],P=t=>["pred","P",t],Q=t=>["pred","Q",t],all=f=>["forall",f],ex=f=>["exists",f],imp=(a,b)=>["imp",a,b];
 function good(c,g){const r=prove(c,g);assert(r.status==="PROVED",JSON.stringify([c,g,r]));assert(verify(c,g,r.proof).status==="VALID","verification");return r.proof}
 good([all(P(v))],P(a));good([all(imp(P(v),Q(v))),P(a)],Q(a));good([P(a)],ex(P(v)));good([],all(imp(P(v),P(v))));good([ex(P(v)),all(imp(P(v),Q(v)))],ex(Q(v)));good([["eq",a,b],P(a)],P(b));good([],all(["eq",v,v]));
 const p=good([],all(all(imp(P(["bound",1]),P(["bound",1])))));
 assert(prove([P(a)],all(P(v)),{depth:5,budget:1000}).status==="INCONCLUSIVE","invalid generalization");
 const forged={schema:"ame-fol-v1",nodes:[{context:[P(a)],goal:P(a),rule:"assume",parents:[]},{context:[P(a)],goal:all(P(v)),rule:"forall_right",term:a,parents:[0]}],root:1};
 assert(verify([P(a)],all(P(v)),forged).status==="INVALID","eigencondition");
 assert(prove([],P(v)).status==="INVALID_INPUT","unbound");
 assert(verify([],all(all(imp(P(["bound",1]),P(["bound",1])))),{...p,root:0}).status==="INVALID","wrong root");
}
test("quantifier rules, substitution, eigenconditions and bounded proof search",()=>tests(proveFirstOrder,verifyFirstOrder,(ok,m)=>assert.ok(ok,m)));
