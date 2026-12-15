import {exactToolkit} from "./exact-tools.js";
import {inspectPolynomial} from "./checker.js";
function differentialIntegration(make,inspect){
 const key=JSON.stringify;
 function setup(p,q){const k=make(),P=k.poly(p),Q=k.poly(q),D=k.deriv(Q);k.need(P.length<=33&&Q.length<=33,"differential degree limit");return {k,P,Q,D}}
 // Leading coefficient elimination for R'+Q'R=P over Q[x].
 // A rational R cannot have a finite pole: differentiation raises its order,
 // whereas multiplication by polynomial Q' does not. Thus rational R is polynomial.
 function solveExponentialIntegral(p,q){
  try{
   const {k,P,Q,D}=setup(p,q);let R=[],remainder=P.slice();
   if(!D.length){R=P.length?[k.Z,...P.map((c,i)=>k.div(c,k.q(BigInt(i+1))))]:[];remainder=[]}
   else while(remainder.length>=D.length){
    const shift=remainder.length-D.length,c=k.div(remainder.at(-1),D.at(-1)),term=[...Array(shift).fill(k.Z),c];
    R=k.pAdd(R,term);remainder=k.pSub(remainder,k.pAdd(k.deriv(term),k.pMul(D,term)));
   }
   const record={schema:"ame-exp-integral-v1",status:remainder.length?"NO_RATIONAL_COEFFICIENT_PRIMITIVE":"INTEGRATED",p:k.out(P),q:k.out(Q),coefficient:k.out(R),remainder:k.out(remainder),meaning:"P_EXP_Q_EQUALS_DERIVATIVE_OF_R_EXP_Q_PLUS_REMAINDER_EXP_Q"};
   const v=verifyExponentialIntegral(p,q,record);return v.status==="VALID"?record:{status:"INCONCLUSIVE",reason:v.reason??v.status};
  }catch(e){return {status:"INCONCLUSIVE",reason:e.message}}
 }
 function verifyExponentialIntegral(p,q,r){
  try{
   const {k,P,Q,D}=setup(p,q),R=k.poly(r.coefficient),rem=k.poly(r.remainder);
   k.need(r.schema==="ame-exp-integral-v1"&&r.meaning==="P_EXP_Q_EQUALS_DERIVATIVE_OF_R_EXP_Q_PLUS_REMAINDER_EXP_Q"&&key(r.p)===key(k.out(P))&&key(r.q)===key(k.out(Q))&&key(r.coefficient)===key(k.out(R))&&key(r.remainder)===key(k.out(rem)),"record mismatch");
   const text=a=>a.length?a.map((c,i)=>c[0]?"("+k.fmt(c)+")*x^"+i:"0").join("+"):"0";
   // Independent parser/normalizer checks the polynomial certificate.
   const equation="("+text(k.deriv(R))+")+("+text(D)+")*("+text(R)+")+("+text(rem)+")=("+text(P)+")";
   const v=inspect(equation);if(v.status!=="COMPUTED")return {status:"INCONCLUSIVE",reason:"independent polynomial budget"};
   k.need(v.certificate.status==="IDENTITY","differential identity false");
   if(r.status==="INTEGRATED")k.need(!rem.length,"nonzero remainder");
   else k.need(r.status==="NO_RATIONAL_COEFFICIENT_PRIMITIVE"&&D.length>0&&rem.length>0&&rem.length<D.length,"invalid negative certificate");
   return {status:"VALID",scope:"RATIONAL_COEFFICIENT_CLASS"};
  }catch(e){return {status:e.name==="BudgetError"?"INCONCLUSIVE":"INVALID",reason:e.message}}
 }
 return {solveExponentialIntegral,verifyExponentialIntegral};
}
export const {solveExponentialIntegral,verifyExponentialIntegral}=differentialIntegration(exactToolkit,inspectPolynomial);
