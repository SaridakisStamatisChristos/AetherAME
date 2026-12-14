import test from "node:test";
import assert from "node:assert/strict";
import * as kernel from "../src/kernel.js";
function runSuite(k,assert){
  const cases=[
    ["2+2=4","IDENTITY"],["2+2=5","NON_IDENTITY"],["(x+y)^2=x^2+2*x*y+y^2","IDENTITY"],["x²+y²=-1","NON_IDENTITY"],["(x-y)*(x+y)=x^2-y^2","IDENTITY"],["-x^2=-(x*x)","IDENTITY"],["(-x)^2=x^2","IDENTITY"],["x/2+x/3=5*x/6","IDENTITY"],["(x-x+2)/2=1","IDENTITY"],["x^0=1","IDENTITY"],["0^0=1","IDENTITY"],["x*y=y*x","IDENTITY"],["x^2=x","NON_IDENTITY"],["x*y=0","NON_IDENTITY"],["__proto__=1","NON_IDENTITY"],["a^3+b^3=(a+b)*(a^2-a*b+b^2)","IDENTITY"],["(x+1)^3","NORMALIZED"],["x-x","NORMALIZED"]];
  for(const [s,status] of cases){const r=k.analyze(s);assert(r.status===status,s);assert(k.verify(s,r),"replay "+s);assert(!k.verify(s,{...r,status:"FORGED"}),"forgery "+s);if(r.witness)assert(r.witness.difference!=="0","nonzero witness "+s)}
  for(const s of ["x/x=1","0/0","1/(x-x)","x^-1","x^2^3","x==x","x y","1.2","alert(1)","x^65","(".repeat(65)+"x"+")".repeat(65),"9".repeat(4097)]){let rejected=false;try{k.analyze(s)}catch(e){rejected=e instanceof k.DomainError||e instanceof k.LimitError}assert(rejected,"reject "+s.slice(0,40))}
  for(let a=-4;a<=4;a++)for(let b=-4;b<=4;b++){
    const s=`(x+(${a}))*(x+(${b}))=x^2+(${a+b})*x+(${a*b})`;assert(k.analyze(s).status==="IDENTITY",s);
    const t=`(x+(${a}))*(x+(${b}))=x^2+(${a+b})*x+(${a*b+1})`;const r=k.analyze(t);assert(r.status==="NON_IDENTITY"&&r.witness.difference==="-1",t);
  }
  const r=k.analyze("x*(x-1)*(x-2)=0");assert(r.witness.assignment.x==="3"&&r.witness.difference==="6","specialization skips roots");
  assert(!k.verify("x=0",{...k.analyze("x=0"),witness:{assignment:{x:"0"},difference:"0"}}),"forged witness");
  assert(JSON.stringify(k.analyze("x/2+x/3").normalForm)==='[{"powers":[["x",1]],"coefficient":"5/6"}]',"canonical rational");
}
test("exact polynomial kernel and adversarial regression suite",()=>runSuite(kernel,(ok,m)=>assert.ok(ok,m)));
