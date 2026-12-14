import {analyze} from "./kernel.js";
import {check} from "./checker.js";
function createTransmutation(analyze,check){
 const LIMIT=Object.freeze({bits:4096,degree:64,source:4096});
 class TransformError extends Error{constructor(message){super(message);this.name="TransformError"}}
 class TransformLimit extends Error{constructor(message){super(message);this.name="TransformLimit"}}
 const need=(ok,m)=>{if(!ok)throw new TransformError(m)};
 const cap=(ok,m)=>{if(!ok)throw new TransformLimit(m)};
 const abs=n=>n<0n?-n:n;
 function rat(n,d=1n){need(d!==0n,"zero divisor");if(d<0n){n=-n;d=-d}let a=abs(n),b=d;while(b)[a,b]=[b,a%b];n/=a;d/=a;cap(abs(n).toString(2).length<=LIMIT.bits&&d.toString(2).length<=LIMIT.bits,"coefficient budget");return [n,d]}
 const zero=rat(0n),one=rat(1n),two=rat(2n);
 const add=(a,b)=>rat(a[0]*b[1]+b[0]*a[1],a[1]*b[1]);
 const neg=a=>[-a[0],a[1]];
 const sub=(a,b)=>add(a,neg(b));
 const mul=(a,b)=>rat(a[0]*b[0],a[1]*b[1]);
 const div=(a,b)=>rat(a[0]*b[1],a[1]*b[0]);
 const fmt=a=>a[1]===1n?String(a[0]):`${a[0]}/${a[1]}`;
 function read(s){need(typeof s==="string"&&s.length<=2500&&/^-?[0-9]+(?:\/[0-9]+)?$/.test(s),"invalid rational");const [n,d="1"]=s.split("/");return rat(BigInt(n),BigInt(d))}
 const same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
 function name(s){need(typeof s==="string"&&/^[A-Za-z_][A-Za-z_0-9]{0,31}$/.test(s),"invalid variable");return s}
 const scalar=x=>"("+fmt(x)+")";
 const sq=x=>mul(x,x);
 function exactSource(source,kind){
  const c=analyze(source);need(kind==="equation"?["IDENTITY","NON_IDENTITY"].includes(c.status):c.status==="NORMALIZED","incorrect source kind");
  const v=check(source,c);if(v.status==="INCONCLUSIVE")throw new TransformLimit("source checker inconclusive");need(v.status==="VALID","source not independently verified");return c;
 }
 function identity(source){cap(source.length<=LIMIT.source,"generated identity source budget");const c=analyze(source);need(c.status==="IDENTITY","transformation identity failed");const verdict=check(source,c);if(verdict.status==="INCONCLUSIVE")throw new TransformLimit("identity checker inconclusive");need(verdict.status==="VALID","identity checker rejected");return {source,certificate:c}}
 function termsText(terms){return terms.length?terms.map(t=>"("+t.coefficient+")"+t.powers.map(([v,e])=>"*"+v+"^"+e).join("")).join("+"):"0"}
 function coefficientMap(terms,x,y){const m=new Map();for(const t of terms){let i=0,j=0;for(const [v,e] of t.powers){need(v===x||v===y,"unexpected variable");if(v===x)i=e;else j=e}m.set(`${i},${j}`,read(t.coefficient))}return m}
 function geometryFromTerms(terms,x="x",y="y"){
  name(x);name(y);need(x!==y,"distinct coordinate variables required");const m=coefficientMap(terms,x,y),get=(i,j)=>m.get(`${i},${j}`)||zero;
  const c=get(0,0),a=get(1,0),b=get(0,1),xx=get(2,0),yy=get(0,2);
  if(!terms.length)return {kind:"PLANE",scale:"1",canonical:"0"};
  if(terms.length===1&&c[0])return {kind:"EMPTY",scale:fmt(c),canonical:"1"};
  if([...m.keys()].every(k=>["0,0","1,0","0,1"].includes(k))){
   const s=a[0]?a:b,A=div(a,s),B=div(b,s),C=div(c,s);
   return {kind:"LINE",scale:fmt(s),coefficients:[fmt(A),fmt(B),fmt(C)],canonical:scalar(A)+"*"+x+"+"+scalar(B)+"*"+y+"+"+scalar(C)};
  }
  if(xx[0]&&same(xx,yy)&&[...m.keys()].every(k=>["0,0","1,0","0,1","2,0","0,2"].includes(k))){
   const h=div(neg(a),mul(two,xx)),k=div(neg(b),mul(two,xx)),r2=sub(add(sq(h),sq(k)),div(c,xx));
   return {kind:r2[0]<0n?"EMPTY_CIRCLE":r2[0]===0n?"POINT":"CIRCLE",scale:fmt(xx),center:[fmt(h),fmt(k)],radiusSquared:fmt(r2),canonical:"("+x+"-"+scalar(h)+")^2+("+y+"-"+scalar(k)+")^2-"+scalar(r2)};
  }
  if(b[0]&&xx[0]&&[...m.keys()].every(k=>["0,0","1,0","0,1","2,0"].includes(k))){
   const A=div(neg(xx),b),B=div(neg(a),b),C=div(neg(c),b),h=div(neg(B),mul(two,A)),k=add(add(mul(A,sq(h)),mul(B,h)),C);
   return {kind:"PARABOLA",scale:fmt(b),axis:y,independent:x,coefficients:[fmt(C),fmt(B),fmt(A)],vertex:[fmt(h),fmt(k)],canonical:y+"-("+scalar(A)+"*"+x+"^2+"+scalar(B)+"*"+x+"+"+scalar(C)+")"};
  }
  if(a[0]&&yy[0]&&[...m.keys()].every(k=>["0,0","1,0","0,1","0,2"].includes(k))){
   const A=div(neg(yy),a),B=div(neg(b),a),C=div(neg(c),a),h=div(neg(B),mul(two,A)),k=add(add(mul(A,sq(h)),mul(B,h)),C);
   return {kind:"PARABOLA",scale:fmt(a),axis:x,independent:y,coefficients:[fmt(C),fmt(B),fmt(A)],vertex:[fmt(k),fmt(h)],canonical:x+"-("+scalar(A)+"*"+y+"^2+"+scalar(B)+"*"+y+"+"+scalar(C)+")"};
  }
  return {kind:"UNSUPPORTED"};
 }
 function intSqrt(n){need(n>=0n,"negative square root");if(n<2n)return n;let x=1n<<BigInt(Math.ceil(n.toString(2).length/2));while(true){const y=(x+n/x)/2n;if(y>=x)return x;x=y}}
 function rationalSqrt(a){if(a[0]<0n)return null;const n=intSqrt(a[0]),d=intSqrt(a[1]);return n*n===a[0]&&d*d===a[1]?rat(n,d):null}
 function parametrize(model,x,y,t){
  name(t);need(t!==x&&t!==y,"parameter must differ from coordinates");
  const denominator="1";
  if(model.kind==="LINE"){const [a,b,c]=model.coefficients.map(read);
   if(b[0])return {kind:"RATIONAL_MAP",parameter:t,x:t,y:scalar(div(neg(a),b))+"*"+t+"+"+scalar(div(neg(c),b)),denominator,excludedPoints:[],coverage:"ALL_REAL_POINTS"};
   return {kind:"RATIONAL_MAP",parameter:t,x:scalar(div(neg(c),a)),y:t,denominator,excludedPoints:[],coverage:"ALL_REAL_POINTS"};
  }
  if(model.kind==="PARABOLA"){const [c,b,a]=model.coefficients.map(read),p=scalar(a)+"*"+t+"^2+"+scalar(b)+"*"+t+"+"+scalar(c);
   return {kind:"RATIONAL_MAP",parameter:t,x:model.independent===x?t:p,y:model.independent===y?t:p,denominator,excludedPoints:[],coverage:"ALL_REAL_POINTS"};
  }
  if(model.kind==="POINT")return {kind:"RATIONAL_MAP",parameter:t,x:scalar(read(model.center[0])),y:scalar(read(model.center[1])),denominator,excludedPoints:[],coverage:"ALL_REAL_POINTS"};
  if(model.kind==="CIRCLE"){
   const [h,k]=model.center.map(read),r=rationalSqrt(read(model.radiusSquared));
   if(!r)return {kind:"UNSUPPORTED_PARAMETERIZATION",reason:"radius is not rational"};
   const d="(1+"+t+"^2)";
   return {kind:"RATIONAL_MAP",parameter:t,x:scalar(h)+"*"+d+"+"+scalar(r)+"*(1-"+t+"^2)",y:scalar(k)+"*"+d+"+"+scalar(mul(two,r))+"*"+t,denominator:d,excludedPoints:[[fmt(sub(h,r)),fmt(k)]],coverage:"ALL_REAL_POINTS_EXCEPT_LISTED",nonzeroDenominatorReason:"ONE_PLUS_REAL_SQUARE"};
  }
  return {kind:"NOT_APPLICABLE"};
 }
 function substitutionText(terms,p,x,y){
  // Clear denominators uniformly to the highest total degree; positive denominator
  // is proved structurally for the allowed maps (1 or 1+t^2).
  const degree=Math.max(0,...terms.map(t=>t.powers.reduce((n,[,e])=>n+e,0)));
  return (terms.length?terms.map(term=>{
   const d=term.powers.reduce((n,[,e])=>n+e,0);
   return "("+term.coefficient+")"+term.powers.map(([v,e])=>"*("+(v===x?p.x:p.y)+")^"+e).join("")+"*("+p.denominator+")^"+(degree-d);
  }).join("+"):"0")+"=0";
 }
 function transmuteGeometry(source,x="x",y="y",t="t"){
  name(x);name(y);name(t);need(x!==y&&t!==x&&t!==y,"distinct variables required");
  const sourceCertificate=exactSource(source,"equation"),terms=sourceCertificate.difference,model=geometryFromTerms(terms,x,y);
  if(model.kind==="UNSUPPORTED")return {schema:"ame-geometry-v1",status:"UNSUPPORTED",coordinates:[x,y],sourceCertificate,model};
  const equivalence=identity(termsText(terms)+"=("+model.scale+")*("+model.canonical+")");
  const parameterization=parametrize(model,x,y,t);
  const substitution=parameterization.kind==="RATIONAL_MAP"?identity(substitutionText(terms,parameterization,x,y)):null;
  return {schema:"ame-geometry-v1",status:"TRANSFORMED",coordinates:[x,y],sourceCertificate,model,parameterization,equivalence,substitution};
 }
 function derivativeTerms(terms,variable){
  return terms.flatMap(term=>{const e=term.powers.find(([v])=>v===variable)?.[1]||0;if(!e)return [];
   return [{coefficient:fmt(mul(read(term.coefficient),rat(BigInt(e)))),powers:term.powers.map(([v,n])=>[v,v===variable?n-1:n]).filter(([,n])=>n>0)}]});
 }
 function integralTerms(terms,variable){
  return terms.map(term=>{const e=term.powers.find(([v])=>v===variable)?.[1]||0;const powers=term.powers.filter(([v])=>v!==variable).concat([[variable,e+1]]).sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);
   cap(powers.reduce((n,[,e])=>n+e,0)<=LIMIT.degree,"integral degree budget");
   return {coefficient:fmt(div(read(term.coefficient),rat(BigInt(e+1)))),powers};});
 }
 function calculus(source,variable="x",operation="derivative"){
  name(variable);need(["derivative","integral"].includes(operation),"unsupported calculus operation");
  const sourceCertificate=exactSource(source,"expression"),terms=sourceCertificate.normalForm;
  const transformed=operation==="derivative"?derivativeTerms(terms,variable):integralTerms(terms,variable);
  const expression=termsText(transformed),resultCertificate=exactSource(expression,"expression");
  const inverse=operation==="integral"?identity(termsText(derivativeTerms(resultCertificate.normalForm,variable))+"="+termsText(terms)):null;
  return {schema:"ame-calculus-v1",status:"TRANSFORMED",variable,operation,sourceCertificate,expression,resultCertificate,inverse,constantOfIntegration:operation==="integral"?"ARBITRARY_FUNCTION_INDEPENDENT_OF_VARIABLE":null};
 }
 function definiteIntegral(source,lower,upper,variable="x"){
  name(variable);const lo=read(lower),hi=read(upper),r=calculus(source,variable,"integral");
  const terms=r.resultCertificate.normalForm;need(terms.every(t=>t.powers.every(([v])=>v===variable)),"definite integral requires univariate polynomial");
  function value(x){let z=zero;for(const t of terms){const e=t.powers[0]?.[1]||0;let power=one;for(let i=0;i<e;i++)power=mul(power,x);z=add(z,mul(read(t.coefficient),power))}return z}
  const a=value(lo),b=value(hi),v=sub(b,a);
  const certificate=identity(scalar(b)+"-"+scalar(a)+"="+scalar(v));
  return {schema:"ame-definite-v1",status:"TRANSFORMED",variable,lower:fmt(lo),upper:fmt(hi),value:fmt(v),primitive:r,certificate};
 }
 // Replay verifies all semantic fields and every source/equivalence certificate.
 // It shares transformation code, but all emitted algebraic identities are checked
 // by Campaign A's separately implemented checker.
 function canonical(value){if(value===null||typeof value!=="object")return value;if(Array.isArray(value))return value.map(canonical);return Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])]))}
 function verifyTransformation(source,record){
  try{
   need(record&&typeof record==="object","missing transformation");let expected;
   if(record.schema==="ame-geometry-v1"){const [x,y]=record.coordinates;expected=transmuteGeometry(source,x,y,record.parameterization?.parameter||"t")}
   else if(record.schema==="ame-calculus-v1")expected=calculus(source,record.variable,record.operation);
   else if(record.schema==="ame-definite-v1")expected=definiteIntegral(source,record.lower,record.upper,record.variable);
   else return {status:"INVALID"};
   return {status:JSON.stringify(canonical(expected))===JSON.stringify(canonical(record))?"VALID":"INVALID"};
  }catch(e){return {status:e instanceof TransformLimit||e?.name==="LimitError"?"INCONCLUSIVE":"INVALID",reason:e.message}}
 }
 return Object.freeze({transmuteGeometry,calculus,definiteIntegral,verifyTransformation,geometryFromTerms,derivativeTerms,integralTerms,TransformError,TransformLimit});
}
export const {transmuteGeometry,calculus,definiteIntegral,verifyTransformation,geometryFromTerms,derivativeTerms,integralTerms,TransformError,TransformLimit}=createTransmutation(analyze,check);
