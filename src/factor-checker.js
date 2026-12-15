import {exactToolkit} from "./exact-tools.js";
import {factorOverQ} from "./factor-complete.js";
import {verifyMultivariateFactorization} from "./multivariate.js";
function factorVerifier(make){
 function verifyCompleteFactorization(coefficients,result){
  try{
   const k=make(),{need,poly,O,Z,q,fmt,pMul,pEq,pDiv,pScale,pAdd,value,monic}=k,p=poly(coefficients);
   need(Array.isArray(result.factors)&&Array.isArray(result.unresolved)&&result.factors.length+result.unresolved.length<=128,"bad factor record");
   const unit=k.read(result.unit);
   if(!p.length)return {status:!unit[0]&&result.status==="ZERO"&&!result.factors.length&&!result.unresolved.length?"VALID":"INVALID"};
   need(unit[0]!==0n&&result.status===(result.unresolved.length?"PARTIAL":"COMPLETE"),"wrong decomposition status");
   let product=[unit];for(const raw of [...result.factors,...result.unresolved]){const f=poly(raw);need(f.length>=2&&k.eq(f.at(-1),O),"factor is not monic nonconstant");product=pMul(product,f)}
   need(pEq(product,p),"factor reconstruction");
   const abs=x=>x<0n?-x:x;
   function gcd(a,b){a=abs(a);b=abs(b);while(b){k.tick();[a,b]=[b,a%b]}return a}
   function primitive(f){let denominator=1n;for(const c of f){denominator=denominator/gcd(denominator,c[1])*c[1];if(denominator.toString(2).length>8192)throw new k.BudgetError("integer lift budget")}
    const ints=f.map(c=>c[0]*(denominator/c[1])),g=ints.reduce(gcd,0n);return ints.map(c=>q(c/g))}
   function divisors(v){v=abs(v);if(v>1000000n)return null;const result=[];for(let i=1n;i*i<=v;i++){k.tick();if(v%i===0n){result.push(i);if(i*i!==v)result.push(v/i)}}return result.sort((a,b)=>a<b?-1:a>b?1:0)}
   let candidates=0;
   function irreducible(f){
    if(f.length===2)return true;
    const P=primitive(f),n=P.length-1,points=[];
    for(let i=0;i<Math.max(33,2*n+1);i++){
     const x=BigInt(i===0?0:i%2?(i+1)/2:-i/2),y=value(P,q(x))[0];if(!y)return false;
     const ds=divisors(y);if(ds)points.push({x,ds});
    }
    points.sort((a,b)=>a.ds.length-b.ds.length||(a.x<b.x?-1:a.x>b.x?1:0));
    for(let d=1;d<=Math.floor(n/2);d++){
     if(points.length<d+1)throw new k.BudgetError("insufficient bounded divisor samples");
     const selected=points.slice(0,d+1);
     // Newton incremental interpolation: enumerate values and extend the
     // interpolant one sample at a time; no producer interpolation code.
     function search(i,interpolant,basis){
      if(i===selected.length){
       if(++candidates>25000)throw new k.BudgetError("irreducibility enumeration budget");
       if(interpolant.length!==d+1||interpolant.some(c=>c[1]!==1n))return false;
       return pDiv(P,interpolant)[1].length===0;
      }
      const {x,ds}=selected[i],X=q(x),current=value(interpolant,X),den=value(basis,X),nextBasis=pMul(basis,[q(-x),O]);
      for(const magnitude of ds)for(const v of i===0?[magnitude]:[magnitude,-magnitude]){
       const c=k.div(k.sub(q(v),current),den),next=pAdd(interpolant,pScale(basis,c));
       if(search(i+1,next,nextBasis))return true;
      }
      return false;
     }
     if(search(0,[],[O]))return false;
    }
    return true;
   }
   for(const raw of result.factors)need(irreducible(poly(raw)),"factor is reducible over Q");
   return {status:"VALID",scope:result.status==="COMPLETE"?"COMPLETE_FACTORIZATION":"VERIFIED_FACTORS_AND_PARTIAL_DECOMPOSITION",candidates};
  }catch(e){return {status:e.name==="BudgetError"?"INCONCLUSIVE":"INVALID",reason:e.message}}
 }
 return verifyCompleteFactorization;
}
function multiFactorVerifier(make,factorOverQ,verifyFull,verifyProduct){
 function verifyCompleteMultivariateFactorization(source,record){
  const basic=verifyProduct(source,record);if(basic.status!=="VALID")return basic;
  try{
   const k=make(),{need,Z,O,pMul,poly,out,fmt,read,add,mul,eq}=k,vars=record.variables;
   need(record.status==="ZERO"||record.status===(record.unresolved.length?"PARTIAL":"COMPLETE"),"factor status mismatch");
   if(record.status==="ZERO")return {status:record.sourceCertificate.normalForm.length===0&&read(record.unit)[0]===0n&&record.factors.length===0&&record.unresolved.length===0?"VALID":"INVALID",scope:"COMPLETE_FACTORIZATION"};
   need(record.sourceCertificate.normalForm.length>0&&read(record.unit)[0]!==0n,"invalid nonzero factor status");
   let attempts=0;
   function proveIrreducible(terms){
    const bounds=vars.map(v=>Math.max(0,...terms.map(t=>t.powers.find(([name])=>name===v)?.[1]||0))),weights=[];let capacity=1;
    for(const d of bounds){weights.push(capacity);capacity*=d+1;if(capacity>129)throw new k.BudgetError("Kronecker verification degree bound")}
    const sourceMap=new Map(),encoded=Array(capacity).fill(Z);
    for(const t of terms){const e=vars.map(v=>t.powers.find(([name])=>name===v)?.[1]||0),c=read(t.coefficient),s=e.join(",");need(!sourceMap.has(s),"duplicate monomial");sourceMap.set(s,c);encoded[e.reduce((a,v,i)=>a+v*weights[i],0)]=c}
    const uni=factorOverQ(out(encoded)),verdict=verifyFull(out(encoded),uni);
    if(verdict.status==="INVALID")throw Error("invalid encoded factor certificate");
    if(uni.status!=="COMPLETE"||verdict.status!=="VALID")throw new k.BudgetError("univariate irreducibility proof incomplete");
    const entries=uni.factors.map(poly);if(entries.length<=1)return true;if(entries.length>18)throw new k.BudgetError("recombination verification budget");
    function product(g){let p=[O];for(const i of g)p=pMul(p,entries[i]);return p}
    function decode(p){const m=new Map();for(let i=0;i<p.length;i++){if(!p[i][0])continue;if(i>=capacity)return null;let j=i;const ex=bounds.map(d=>{const r=j%(d+1);j=Math.floor(j/(d+1));return r});m.set(ex.join(","),p[i])}return m}
    function exps(s){return s===""?[]:s.split(",").map(Number)}
    function nonconstant(p){return [...p.keys()].some(s=>exps(s).some(e=>e>0))}
    function reconstruct(a,b){
     const result=new Map();for(const [x,c] of a)for(const [y,d] of b){k.tick();const e=exps(x),f=exps(y),s=e.map((v,i)=>v+f[i]).join(","),z=add(result.get(s)||Z,mul(c,d));if(z[0])result.set(s,z);else result.delete(s)}
     return result.size===sourceMap.size&&[...result].every(([s,c])=>sourceMap.has(s)&&eq(c,sourceMap.get(s)));
    }
    const indices=entries.map((_,i)=>i),total=1<<indices.length;
    for(let mask=1;mask<total-1;mask+=2){
     if(++attempts>20000)throw new k.BudgetError("recombination verification limit");
     const a=decode(product(indices.filter(i=>mask&(1<<i)))),b=decode(product(indices.filter(i=>!(mask&(1<<i)))));
     if(a&&b&&nonconstant(a)&&nonconstant(b)&&reconstruct(a,b))return false;
    }
    return true;
   }
   for(const factor of record.factors)need(proveIrreducible(factor),"multivariate factor is reducible");
   return {status:"VALID",scope:record.status==="COMPLETE"?"COMPLETE_FACTORIZATION":"VERIFIED_FACTORS_AND_PARTIAL_DECOMPOSITION",attempts};
  }catch(e){return {status:e.name==="BudgetError"?"INCONCLUSIVE":"INVALID",reason:e.message}}
 }
 return verifyCompleteMultivariateFactorization;
}
export const verifyCompleteFactorization=factorVerifier(exactToolkit);
export const verifyCompleteMultivariateFactorization=multiFactorVerifier(exactToolkit,factorOverQ,verifyCompleteFactorization,verifyMultivariateFactorization);
