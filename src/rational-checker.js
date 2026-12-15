import {exactToolkit} from "./exact-tools.js";
import {parse} from "./kernel.js";
function createRationalVerifier(make,parse){
 function verifyRational(source,variable,result){
  try{
   const k=make(),{need,Z,O,q,read,poly,pEq,pAdd,pSub,pMul,pPow,pScale,pGcd,exact,squarefree}=k;
   need(typeof variable==="string"&&/^[A-Za-z_][A-Za-z_0-9]*$/.test(variable)&&result.variable===variable,"variable mismatch");
   const ast=parse(source);need(ast.type==="expression","expression expected");
   let empty=false,domain=[O];
   function addConstraint(p){if(!p.length){empty=true;return}if(p.length>1){const s=squarefree(p);domain=pMul(domain,exact(s,pGcd(domain,s)))}}
   function visit(t){
    k.tick();switch(t.type){
    case "integer":{const n=q(BigInt(t.value));return {n:n[0]?[n]:[],d:[O]}}
    case "variable":need(t.name===variable,"unexpected variable");return {n:[Z,O],d:[O]};
    case "negate":{const a=visit(t.arg);return {n:pScale(a.n,k.neg(O)),d:a.d}}
    case "power":{const a=visit(t.base);return {n:pPow(a.n,t.exponent),d:pPow(a.d,t.exponent)}}
    case "binary":{const a=visit(t.left),b=visit(t.right);
      if(t.op==="/"){addConstraint(b.n);return {n:pMul(a.n,b.d),d:pMul(a.d,b.n)}}
      if(t.op==="*")return {n:pMul(a.n,b.n),d:pMul(a.d,b.d)};
      const n1=pMul(a.n,b.d),n2=pMul(a.d,b.n);return {n:t.op==="+"?pAdd(n1,n2):pSub(n1,n2),d:pMul(a.d,b.d)}}
    default:throw Error("invalid AST");
    }
   }
   const f=visit(ast.left);
   need(Array.isArray(result.nonzero)&&result.nonzero.length<=256,"obligation shape");
   if(empty)return {status:result.status==="EMPTY_DOMAIN"&&result.numerator===null&&result.denominator===null?"VALID":"INVALID"};
   need(result.status==="RATIONAL_FUNCTION","wrong domain status");
   const n=poly(result.numerator),d=poly(result.denominator);
   need(d.length&&k.eq(d.at(-1),O)&&pGcd(n,d).length===1,"not reduced monic denominator");
   need(pEq(pMul(n,f.d),pMul(d,f.n)),"rational equality mismatch");
   let claimed=[O];for(const raw of result.nonzero){const p=poly(raw);need(p.length>1,"invalid obligation");const s=squarefree(p);claimed=pMul(claimed,exact(s,pGcd(claimed,s)))}
   // Equality of square-free monic polynomial constraints is stronger than real
   // domain equality; it matches the producer's algebraic-domain contract.
   need(pEq(k.monic(domain),k.monic(claimed)),"domain mismatch");
   return {status:"VALID"};
  }catch(e){return {status:e.name==="BudgetError"||e.name==="LimitError"?"INCONCLUSIVE":"INVALID",reason:e.message}}
 }
 return {verifyRational};
}
export const {verifyRational}=createRationalVerifier(exactToolkit,parse);
