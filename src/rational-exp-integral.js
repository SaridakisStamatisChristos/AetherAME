import {exactToolkit} from "./exact-tools.js";
import {rationalExpression,solveLinear} from "./algebra.js";
import {verifyRational} from "./rational-checker.js";
import {verifyRationalExponentialIntegral} from "./rational-exp-checker.js";
export {verifyRationalExponentialIntegral} from "./rational-exp-checker.js";
function rationalExp(make,normalize,verifyRational,solveLinear){
 const key=JSON.stringify;
 function problem(source,q,variable,original){
  const k=make(),Q=k.poly(q),g=k.deriv(Q);
  k.need(Q.length<=17&&g.length>0,"nonconstant exponent polynomial required (degree <=16)");
  k.need(verifyRational(source,variable,original).status==="VALID","invalid rational coefficient evidence");
  if(original.status==="EMPTY_DOMAIN")return {k,Q,empty:true};
  const N=k.poly(original.numerator),D=k.poly(original.denominator);
  k.need(N.length<=17&&D.length<=17,"rational coefficient degree budget");
  const T=k.exact(D,k.squarefree(D)),Td=k.deriv(T);
  const degree=N.length?T.length+N.length-D.length-g.length:-1;
  // deg(A/T) = deg(N/D)-deg(Q'), unless coefficient is zero.
  // D*(A'T - A*T' + Q'*A*T) = N*T^2.
  const rhs=k.pMul(N,k.pMul(T,T));
  const transform=A=>k.pMul(D,k.pAdd(k.pSub(k.pMul(k.deriv(A),T),k.pMul(A,Td)),k.pMul(g,k.pMul(A,T))));
  let matrix=null,b=null;
  if(degree>=0){
   k.need(degree<32,"linear dimension budget");
   const cols=Array.from({length:degree+1},(_,i)=>transform([...Array(i).fill(k.Z),k.O]));
   const rows=Math.max(1,rhs.length,...cols.map(c=>c.length));k.need(rows<=32,"linear row budget");
   matrix=Array.from({length:rows},(_,i)=>cols.map(c=>k.fmt(c[i]||k.Z)));b=Array.from({length:rows},(_,i)=>k.fmt(rhs[i]||k.Z));
  }
  return {k,Q,N,D,T,g,degree,rhs,transform,matrix,b};
 }
 function integrateRationalExponential(source,q,variable="x"){
  try{
   const original=normalize(source,variable),s=problem(source,q,variable,original),{k}=s,base={schema:"ame-rational-exp-integral-v1",variable,q:k.out(s.Q),original,meaning:"RATIONAL_COEFFICIENT_PRIMITIVE_R_EXP_Q"};
   let r;
   if(s.empty)r={...base,status:"EMPTY_DOMAIN",numerator:null,denominator:null,linear:null};
   else{
    const fields={...base,degreeBound:s.degree,denominator:k.out(s.T)};
    if(s.degree<0)r={...fields,status:s.N.length?"NO_RATIONAL_COEFFICIENT_PRIMITIVE":"INTEGRATED",numerator:s.N.length?null:[],linear:null};
    else{const linear=solveLinear(s.matrix,s.b);r={...fields,status:linear.status==="INCONSISTENT"?"NO_RATIONAL_COEFFICIENT_PRIMITIVE":"INTEGRATED",numerator:linear.status==="INCONSISTENT"?null:k.out(k.poly(linear.particular)),linear}}
   }
   const v=verifyRationalExponentialIntegral(source,q,variable,r);return v.status==="VALID"?{...r,verification:v}:{status:"INCONCLUSIVE",reason:v.reason??v.status};
  }catch(e){return {status:"INCONCLUSIVE",reason:e.message}}
 }
 return {integrateRationalExponential};
}
export const {integrateRationalExponential}=rationalExp(exactToolkit,rationalExpression,verifyRational,solveLinear);
