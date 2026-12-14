import test from "node:test";
import assert from "node:assert/strict";
import {prove} from "../src/prover.js";
import {verifyProof} from "../src/proof-checker.js";
function proofTests(api,assert){
 const p=["atom","p"],q=["atom","q"],r=["atom","r"],not=x=>["not",x],and=(x,y)=>["and",x,y],or=(x,y)=>["or",x,y],imp=(x,y)=>["imp",x,y];
 function theorem(premises,goal){const result=api.prove(premises,goal);assert(result.status==="PROVED","prove "+JSON.stringify([premises,goal])+" "+JSON.stringify(result));assert(api.verifyProof(premises,goal,result.proof).status==="VALID","check");return result.proof}
 theorem([p],p);theorem([p,imp(p,q),imp(q,r)],r);theorem([and(p,q)],q);theorem([p,q],and(p,q));theorem([q],or(p,q));theorem([not(not(p))],p);theorem([p,not(p)],r);theorem([],["true"]);
 const cases=theorem([],or(p,not(p)));assert(cases.nodes.at(-1).rule==="cases","excluded middle");
 theorem([],imp(and(p,q),p));theorem([],imp(imp(p,q),imp(not(q),not(p))));theorem([or(p,q),not(p)],q);
 const wrong=api.prove([imp(p,q)],q);assert(wrong.status==="COUNTERMODEL","missing premise");
 assert(api.prove([],["eq","x=0"]).status==="ABSTRACT_COUNTERMODEL","math abstraction");
 const forge=JSON.parse(JSON.stringify(cases));forge.nodes.at(-1).rows.pop();assert(api.verifyProof([],or(p,not(p)),forge).status==="INVALID","missing branch");
 forge.nodes.at(-1).rows=[0,0];assert(api.verifyProof([],or(p,not(p)),forge).status==="INVALID","invalid selector");
 const mp=theorem([p,imp(p,q)],q);const cycle=JSON.parse(JSON.stringify(mp));cycle.nodes.at(-1).parents=[cycle.root,0];assert(api.verifyProof([p,imp(p,q)],q,cycle).status==="INVALID","cycle");
 assert(api.verifyProof([],q,mp).status==="INVALID","assumption substitution");
 assert(api.verifyProof([p,imp(p,q)],p,mp).status==="INVALID","wrong goal");
 assert(api.prove([],["and",p]).status==="INVALID_INPUT","bad arity");
 let big=["atom","x0"];for(let i=1;i<11;i++)big=or(big,["atom","x"+i]);assert(api.prove([],big).status==="INCONCLUSIVE","atom limit");
 // Exhaustive two-atom implication oracle.
 const forms=[p,q,not(p),not(q),and(p,q),or(p,q),imp(p,q),imp(q,p),["true"],["false"]];
 function ev(f,a,b){switch(f[0]){case "atom":return f[1]==="p"?a:b;case "not":return !ev(f[1],a,b);case "and":return ev(f[1],a,b)&&ev(f[2],a,b);case "or":return ev(f[1],a,b)||ev(f[2],a,b);case "imp":return !ev(f[1],a,b)||ev(f[2],a,b);case "true":return true;case "false":return false}}
 for(const a of forms)for(const b of forms){const expected=[false,true].every(x=>[false,true].every(y=>!ev(a,x,y)||ev(b,x,y)));const got=api.prove([a],b);assert(got.status===(expected?"PROVED":"COUNTERMODEL"),"oracle "+JSON.stringify([a,b]));if(expected)assert(api.verifyProof([a],b,got.proof).status==="VALID","oracle proof")}
}
test("classical deduction, exhaustive oracle and adversarial proof validation",()=>proofTests({prove,verifyProof},(ok,m)=>assert.ok(ok,m)));
test("exact polynomial bridge",()=>{const goal=["eq","(x+y)^2=x^2+2*x*y+y^2"];const result=prove([],goal);assert.equal(result.status,"PROVED");assert.equal(result.proof.nodes.at(-1).rule,"polynomial");assert.equal(verifyProof([],goal,result.proof).status,"VALID");const forged=structuredClone(result.proof);forged.nodes.at(-1).certificate.difference=[{powers:[],coefficient:"1"}];assert.equal(verifyProof([],goal,forged).status,"INVALID");assert.equal(prove([],["eq","2+2=5"]).status,"ABSTRACT_COUNTERMODEL")});
