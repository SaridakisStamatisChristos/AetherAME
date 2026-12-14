import {exactToolkit} from "./exact-tools.js";
import {rationalExpression} from "./algebra.js";
import {verifyRational} from "./rational-checker.js";
function rationalIntegrator(make,normalize,verifyRational){
 function engine(k){
  const {Z,O,need,pAdd,pSub,pMul,pScale,pDiv,exact,pGcd,pPow,monic,deriv,squarefree,q,div,neg,poly,out,pEq}=k;
  function inverse(a,m){
   let r=m,s=pDiv(a,m)[1],u=[],v=[O];
   while(s.length){const [quo,rem]=pDiv(r,s);[r,s]=[s,rem];[u,v]=[v,pSub(u,pMul(quo,v))]}
   need(r.length===1,"modular inverse does not exist");return pDiv(pScale(u,div(O,r[0])),m)[1];
  }
  function squarefreeGroups(p){
   if(p.length<=1)return [];
   let c=pGcd(p,deriv(p)),w=exact(p,c),j=1;const groups=[];
   while(w.length>1){const y=pGcd(w,c),z=exact(w,y);if(z.length>1)groups.push({p:monic(z),j});w=y;c=exact(c,y);j++;need(j<=129,"squarefree invariant")}
   need(c.length===1,"squarefree decomposition invariant");return groups;
  }
  function derive(n,d){return {n:pSub(pMul(deriv(n),d),pMul(n,deriv(d))),d:pMul(d,d)}}
  function simplify(n,d){
   need(d.length,"zero denominator");const g=pGcd(n,d),a=exact(n,g),b=exact(d,g),s=div(O,b.at(-1));return {n:pScale(a,s),d:pScale(b,s)};
  }
  function sum(a,b){return simplify(pAdd(pMul(a.n,b.d),pMul(b.n,a.d)),pMul(a.d,b.d))}
  return {inverse,squarefreeGroups,derive,simplify,sum};
 }
 function integrateRational(source,variable="x"){
  const k=make(),{Z,O,need,pDiv,pMul,pSub,pScale,pPow,pAdd,pGcd,exact,deriv,q,div,neg,poly,out}=k,E=engine(k);
  const original=normalize(source,variable),verdict=verifyRational(source,variable,original);
  need(verdict.status==="VALID","rational source not independently verified");
  if(original.status==="EMPTY_DOMAIN")return {schema:"ame-rational-integral-v1",status:"EMPTY_DOMAIN",variable,original};
  const n=poly(original.numerator),d=poly(original.denominator),[quot,rem]=pDiv(n,d);
  const polynomial=quot.length?[Z,...quot.map((c,i)=>div(c,q(BigInt(i+1))))]:[];
  const rationalTerms=[],logRootSums=[];
  for(const {p:s,j} of E.squarefreeGroups(d)){
   const power=pPow(s,j),other=exact(d,power),inv=E.inverse(other,power);
   let a=pDiv(pMul(rem,inv),power)[1];
   // Hermite reduction: remove every repeated-pole term by a rational derivative.
   const invDerivative=E.inverse(deriv(s),s);
   for(let h=j;h>=2;h--){
    if(!a.length)break;
    const b=pDiv(pScale(pMul(pDiv(a,s)[1],invDerivative),q(-1n,BigInt(h-1))),s)[1];
    if(b.length){
     const den=pPow(s,h-1);rationalTerms.push({numerator:out(b),denominator:out(den)});
     const numerator=pSub(pMul(deriv(b),s),pScale(pMul(b,deriv(s)),q(BigInt(h-1))));
     a=exact(pSub(a,numerator),s);
    }else a=exact(a,s);
   }
   if(a.length){need(a.length<s.length,"improper square-free numerator");logRootSums.push({polynomial:out(s),numerator:out(a),meaning:"REAL_PART_OF_SUM_OF_RESIDUES_TIMES_LOCAL_COMPLEX_LOG"})}
  }
  const record={schema:"ame-rational-integral-v1",status:"INTEGRATED",variable,original,polynomial:out(polynomial),rationalTerms,logRootSums,nonzero:original.nonzero,constantOfIntegration:"ONE_CONSTANT_PER_CONNECTED_DOMAIN_COMPONENT"};
  const result=verifyRationalIntegral(source,record);if(result.status!=="VALID")throw Error("integral verification "+result.status+": "+(result.reason||"mismatch"));
  return record;
 }
 function verifyRationalIntegral(source,r){
  try{
   const k=make(),E=engine(k),{need,poly,O,Z,eq,pEq,pMul,pDiv,pGcd,deriv,squarefree,pPow}=k;
   need(r?.schema==="ame-rational-integral-v1","invalid integral record");const v=verifyRational(source,r.variable,r.original);if(v.status!=="VALID")return v;
   if(r.original.status==="EMPTY_DOMAIN")return {status:r.status==="EMPTY_DOMAIN"?"VALID":"INVALID"};
   need(r.status==="INTEGRATED"&&r.constantOfIntegration==="ONE_CONSTANT_PER_CONNECTED_DOMAIN_COMPONENT","invalid integral status");
   need(JSON.stringify(r.nonzero)===JSON.stringify(r.original.nonzero),"domain constraints changed");
   const origN=poly(r.original.numerator),origD=poly(r.original.denominator);
   const domain=squarefree(origD);
   let sum={n:deriv(poly(r.polynomial)),d:[O]};
   need(Array.isArray(r.rationalTerms)&&r.rationalTerms.length<=128&&Array.isArray(r.logRootSums)&&r.logRootSums.length<=128,"term budget");
   for(const t of r.rationalTerms){
    const n=poly(t.numerator),d=poly(t.denominator);need(d.length>1&&!pDiv(domain,squarefree(d))[1].length,"new pole in primitive");
    sum=E.sum(sum,E.derive(n,d));
   }
   for(const t of r.logRootSums){
    const p=poly(t.polynomial),n=poly(t.numerator);need(p.length>1&&n.length<p.length&&pGcd(p,deriv(p)).length===1,"not square-free proper fraction");
    need(t.meaning==="REAL_PART_OF_SUM_OF_RESIDUES_TIMES_LOCAL_COMPLEX_LOG"&&!pDiv(domain,squarefree(p))[1].length,"new logarithmic singularity");
    // For square-free p, sum_{p(alpha)=0} n(alpha)/p'(alpha)/(x-alpha)=n(x)/p(x).
    // Differentiation of each local log yields exactly this rational function.
    sum=E.sum(sum,{n,d:p});
   }
   need(pEq(pMul(sum.n,origD),pMul(origN,sum.d)),"derivative does not recover source");
   return {status:"VALID"};
  }catch(e){return {status:e.name==="BudgetError"?"INCONCLUSIVE":"INVALID",reason:e.message}}
 }
 return {integrateRational,verifyRationalIntegral};
}
export const {integrateRational,verifyRationalIntegral}=rationalIntegrator(exactToolkit,rationalExpression,verifyRational);
