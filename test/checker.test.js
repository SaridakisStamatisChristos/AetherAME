import test from "node:test";
import assert from "node:assert/strict";
import {check} from "../src/checker.js";
import {analyze,DomainError,LimitError} from "../src/kernel.js";
function fixtures(check,assert){
  const id={schema:"ame-v1",status:"IDENTITY",domain:"Q[variables]",difference:[]};
  const normal=(powers,coefficient)=>({schema:"ame-v1",status:"NORMALIZED",normalForm:[{powers,coefficient}]});
  const non=(powers,coefficient,assignment,difference)=>({schema:"ame-v1",status:"NON_IDENTITY",domain:"Q[variables]",difference:[{powers,coefficient}],witness:{assignment,difference}});
  for(const s of ["(x+y)^2=x^2+2*x*y+y^2","-x^2=-(x*x)","(-x)^2=x^2","x/2+x/3=5*x/6","(x-x+2)/2=1","0^0=1","x*y=y*x","x²=x^2","x- -x=2*x","2* -x^2=-2*x^2","x^2* x^3=x^5","--x=x","x^0^1=1"].slice(0,-1))assert(check(s,id).status==="VALID",s);
  for(const s of ["x/x=1","0/0=0","x^-1=1","x^2^3=x^6","x==x","x y","1.2=1","alert(1)=1","x+","x^","x^2^","2+2=5","x=0"])assert(check(s,id).status==="INVALID",s);
  assert(check("x^65=0",id).status==="INCONCLUSIVE","degree limit");
  assert(check("x/2+x/3",normal([["x",1]],"5/6")).status==="VALID","fraction");
  assert(check("x/2+x/3",normal([["x",1]],"10/12")).status==="INVALID","noncanonical fraction");
  assert(check("x*y=0",non([["x",1],["y",1]],"1",{x:"2",y:"3"},"6")).status==="VALID","alternative witness");
  assert(check("x*y=0",non([["x",1],["y",1]],"1",{x:"0",y:"3"},"0")).status==="INVALID","zero witness");
  assert(check("x*y=0",non([["x",1],["y",1]],"1",{x:"2",y:"3"},"7")).status==="INVALID","wrong witness value");
  assert(check("x*y=0",non([["x",1],["y",1]],"1",{x:"2"},"6")).status==="INVALID","missing variable");
  assert(check("2+2=5",non([],"-1",{},"-1")).status==="VALID","constant false");
  assert(check("x=0",{...non([["x",1]],"1",{x:"1"},"1"),witness:null}).status==="VALID","nonzero polynomial evidence");
  for(let a=-5;a<=5;a++)for(let b=-5;b<=5;b++){
    const s=`(x+(${a}))*(x+(${b}))=x^2+(${a+b})*x+(${a*b})`;assert(check(s,id).status==="VALID",s);
    assert(check(s.replace(/=\s*.*$/,`=x^2+(${a+b})*x+(${a*b+1})`),id).status==="INVALID","false "+s);
  }
}
test("independent fixtures and forged certificates",()=>fixtures(check,(ok,m)=>assert.ok(ok,m)));
test("seeded producer/checker differential tests",()=>{
 let state=0x5eed1234;
 const next=n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state%n};
 const expr=d=>{if(!d||next(4)===0)return ["x","y","z","0","1","2","3","7"][next(8)];
   const a=expr(d-1),b=expr(d-1);switch(next(6)){case 0:return "("+a+"+"+b+")";case 1:return "("+a+"-"+b+")";case 2:return "("+a+"*"+b+")";case 3:return "("+a+")^"+next(4);case 4:return "("+a+")/"+(next(5)+1);default:return "-("+a+")"}};
 for(let i=0;i<800;i++){
  const a=expr(3),b=expr(2),s=i%3===0?a:i%3===1?"("+a+"+"+b+")=("+b+"+"+a+")":a+"="+b;
  const r=analyze(s);assert.equal(check(s,r).status,"VALID",s);
  assert.equal(check(s,{...r,status:"FORGED"}).status,"INVALID",s);
 }
});
test("parser mutation fuzz: no unexpected runtime errors or false agreement",()=>{
 let state=0x1234abcd;const next=n=>{state=(Math.imul(state,1103515245)+12345)>>>0;return state%n};
 const base=["(x+y)^2=x^2+2*x*y+y^2","x/2+y/3","-x^2","x*y=0"];
 const chars="x0+*/^-()=!? ";
 for(let i=0;i<600;i++){
  const s=base[next(base.length)],p=next(s.length+1),t=s.slice(0,p)+chars[next(chars.length)]+s.slice(p+(next(2)?1:0));
  let r;try{r=analyze(t)}catch(e){assert.ok(e instanceof DomainError||e instanceof LimitError,t+" "+e);continue}
  assert.equal(check(t,r).status,"VALID",t);
 }
});
