import {exactToolkit} from "./exact-tools.js";
import {verifyRational} from "./rational-checker.js";
import {verifyLinear} from "./algebra-checker.js";

// No call to the producer's problem construction or differential solver.
// Derive coefficient rows by convolution of D,T,Q' and monomial derivatives.
export function verifyRationalExponentialIntegral(source,q,variable,r){
 try{
  const k=exactToolkit(),{need,poly,out,Z,O,add,sub,mul,pMul,pGcd,pEq,deriv}=k;
  const Q=poly(q);need(Q.length>=2&&Q.length<=17,"nonconstant exponent polynomial required (degree <=16)");
  need(r?.schema==="ame-rational-exp-integral-v1"&&r.variable===variable&&JSON.stringify(r.q)===JSON.stringify(out(Q))&&r.meaning==="RATIONAL_COEFFICIENT_PRIMITIVE_R_EXP_Q","record mismatch");
  const vr=verifyRational(source,variable,r.original);if(vr.status!=="VALID")return vr;
  if(r.original.status==="EMPTY_DOMAIN")return {status:r.status==="EMPTY_DOMAIN"&&r.numerator===null&&r.denominator===null&&r.linear===null?"VALID":"INVALID"};
  const N=poly(r.original.numerator),D=poly(r.original.denominator);
  need(N.length<=17&&D.length<=17,"rational coefficient degree budget");
  // For a monic denominator, its gcd with its derivative is precisely
  // the product of repeated factors with multiplicities decreased by one.
  const T=pGcd(D,deriv(D)),H=deriv(Q),DT=pMul(D,T);
  const F=pMul(DT,H),G=pMul(D,deriv(T)),B=pMul(pMul(T,T),N);
  // Compute the bound from the leading term of the cleared operator,
  // rather than the producer's four polynomial-length formula.
  const degree=N.length?B.length-F.length:-1;
  need(r.degreeBound===degree&&JSON.stringify(r.denominator)===JSON.stringify(out(T)),"wrong pole or degree bound");
  if(degree<0){
   need(r.linear===null,"unexpected linear evidence");
   return {status:!N.length?r.status==="INTEGRATED"&&Array.isArray(r.numerator)&&r.numerator.length===0?"VALID":"INVALID":r.status==="NO_RATIONAL_COEFFICIENT_PRIMITIVE"&&r.numerator===null?"VALID":"INVALID"};
  }
  need(degree<32,"linear dimension budget");
  const rows=Math.max(1,B.length,F.length+degree);need(rows<=32,"linear row budget");
  const coeff=(i,j)=>add(sub(F[i-j]??Z,G[i-j]??Z),j?mul(k.q(BigInt(j)),DT[i-j+1]??Z):Z);
  const matrix=Array.from({length:rows},(_,i)=>Array.from({length:degree+1},(_,j)=>k.fmt(coeff(i,j))));
  const rhs=Array.from({length:rows},(_,i)=>k.fmt(B[i]??Z));
  const result=verifyLinear(matrix,rhs,r.linear);if(result.status!=="VALID")return result;
  if(r.linear.status==="INCONSISTENT")return {status:r.status==="NO_RATIONAL_COEFFICIENT_PRIMITIVE"&&r.numerator===null?"VALID":"INVALID"};
  need(r.linear.status==="UNIQUE"&&r.status==="INTEGRATED","unexpected solution kind");
  const A=poly(r.numerator);
  need(A.length<=degree+1&&JSON.stringify(out(A))===JSON.stringify(r.numerator)&&pEq(A,poly(r.linear.particular)),"wrong solution");
  // Cleared identity checked by summing explicit coefficient rows, independent
  // of the producer's polynomial-level transformation.
  for(let i=0;i<rows;i++){
   let c=Z;for(let j=0;j<A.length;j++)c=add(c,mul(coeff(i,j),A[j]));
   need(k.eq(c,B[i]??Z),"wrong differential coefficient");
  }
  return {status:"VALID",scope:"RATIONAL_COEFFICIENT_CLASS"};
 }catch(e){return {status:e.name==="BudgetError"?"INCONCLUSIVE":"INVALID",reason:e.message}}
}
