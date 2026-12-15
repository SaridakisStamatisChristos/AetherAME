import {exactToolkit} from "./exact-tools.js";
import {parse} from "./kernel.js";
import {inspectPolynomial} from "./checker.js";
import {factorMultivariate} from "./multivariate.js";
import {verifyCompleteMultivariateFactorization} from "./factor-checker.js";
function multivariateVerifier(make,parse,inspect,factor,verifyFactor){
 const key=x=>JSON.stringify(x),cmp=(a,b)=>a<b?-1:a>b?1:0;
 function verifyMultivariateRational(source,record){
  try{
   const k=make(),{need,read,fmt,O,div,mul}=k;
   const ast=parse(source);need(ast.type==="expression","expression required");
   const names=new Set();function visit(t){if(t.type==="variable")names.add(t.name);if(t.arg)visit(t.arg);if(t.base)visit(t.base);if(t.left){visit(t.left);visit(t.right)}}visit(ast.left);
   const vars=[...names].sort(cmp);need(key(vars)===key(record.variables),"variable mismatch");
   const wrap=s=>"("+s+")";
   function cap(s){if(s.length>3500)throw new k.BudgetError("independent polynomial expression budget");return s}
   const product=(a,b)=>a==="0"||b==="0"?"0":a==="1"?b:b==="1"?a:cap(wrap(a)+"*"+wrap(b));
   const plus=(a,b,op="+")=>b==="0"?a:a==="0"&&op==="+"?b:cap(wrap(a)+op+wrap(b));
   const power=(a,n)=>n===0?"1":n===1?a:cap(wrap(a)+"^"+n);
   function normalize(s){const r=inspect(s);if(r.status!=="COMPUTED")throw new k.BudgetError("independent polynomial checker: "+r.status);need(r.certificate.status==="NORMALIZED","bad expression");return r.certificate.normalForm}
   function exponents(t){const m=new Map(t.powers);return vars.map(v=>m.get(v)||0)}
   function leading(ts){let best=null;for(const t of ts){if(!best){best=t;continue}const a=exponents(t),b=exponents(best);for(let i=vars.length-1;i>=0;i--)if(a[i]!==b[i]){if(a[i]>b[i])best=t;break}}return best}
   function monic(ts){if(!ts.length)return ts;const c=div(O,read(leading(ts).coefficient));return ts.map(t=>({...t,coefficient:fmt(mul(read(t.coefficient),c))}))}
   function text(ts){
    need(Array.isArray(ts)&&ts.length<=512,"invalid polynomial terms");
    return ts.length?cap(ts.map(t=>{need(t&&Array.isArray(t.powers)&&t.powers.length<=32,"invalid powers");const c=fmt(read(t.coefficient));let prev="";
     const p=t.powers.map(([v,e])=>{need(vars.includes(v)&&v>prev&&Number.isInteger(e)&&e>0&&e<=128,"invalid monomial");prev=v;return "*"+v+"^"+e}).join("");
     return wrap(c)+p;
    }).join("+")):"0";
   }
   function validatedTerms(ts){const n=normalize(text(ts));need(key(n)===key(ts),"noncanonical polynomial");return n}
   const domain=new Map();let empty=false;
   function obligation(s){const p=normalize(s);if(!p.length){empty=true;return}if(p.length===1&&!p[0].powers.length)return;const m=monic(p);domain.set(key(m),m)}
   function walk(t){
    switch(t.type){
    case "integer":return {n:t.value,d:"1"};
    case "variable":return {n:t.name,d:"1"};
    case "negate":{const a=walk(t.arg);return {n:"-("+a.n+")",d:a.d}}
    case "power":{const a=walk(t.base);return {n:power(a.n,t.exponent),d:power(a.d,t.exponent)}}
    case "binary":{const a=walk(t.left),b=walk(t.right);
     if(t.op==="/"){obligation(b.n);return {n:product(a.n,b.d),d:product(a.d,b.n)}}
     if(t.op==="*")return {n:product(a.n,b.n),d:product(a.d,b.d)};
     return {n:plus(product(a.n,b.d),product(b.n,a.d),t.op),d:product(a.d,b.d)}}
    default:throw Error("bad AST");
    }
   }
   const f=walk(ast.left);need(Array.isArray(record.nonzero)&&record.nonzero.length<=256,"obligation shape");
   const got=new Set(record.nonzero.map(ts=>key(validatedTerms(ts))));
   need(got.size===record.nonzero.length&&got.size===domain.size&&[...domain.keys()].every(x=>got.has(x)),"domain mismatch");
   if(empty||!normalize(f.d).length)return {status:record.status==="EMPTY_DOMAIN"&&record.numerator===null&&record.denominator===null?"VALID":"INVALID"};
   need(record.status==="RATIONAL_FUNCTION","wrong rational status");
   const n=validatedTerms(record.numerator),d=validatedTerms(record.denominator);
   need(d.length&&k.eq(read(leading(d).coefficient),O),"nonmonic or zero denominator");
   const identity=product(text(n),f.d)+"="+product(text(d),f.n);
   if(identity.length>4096)throw new k.BudgetError("cross multiplication budget");
   const r=inspect(identity);if(r.status!=="COMPUTED")throw new k.BudgetError("independent identity checker: "+r.status);
   need(r.certificate.status==="IDENTITY","rational identity mismatch");
   need(["REDUCED","PARTIALLY_REDUCED","EXACT_UNREDUCED"].includes(record.reduction),"invalid reduction status");
   if(record.reduction!=="REDUCED")return {status:"VALID",scope:"EXACT_REPRESENTATION_AND_DOMAIN"};
   if(d.length===1&&!d[0].powers.length)return {status:"VALID",scope:"REDUCED_REPRESENTATION_AND_DOMAIN"};
   need(n.length>0,"zero numerator must have unit denominator");
   const denominator=text(d),factors=factor(denominator),verified=verifyFactor(denominator,factors);
   if(verified.status==="INVALID")throw Error("invalid denominator factorization evidence");
   if(factors.status!=="COMPLETE"||verified.status!=="VALID")throw new k.BudgetError("denominator irreducibility proof incomplete");
   // Independent sparse long division checks whether any irreducible factor of
   // the denominator divides the claimed numerator.
   function asMap(terms){return new Map(terms.map(t=>[exponents(t).join(","),read(t.coefficient)]))}
   const exp=s=>s===""?[]:s.split(",").map(Number);
   function lead(p){let best=null;for(const s of p.keys()){if(best===null){best=s;continue}const a=exp(s),b=exp(best);for(let i=vars.length-1;i>=0;i--)if(a[i]!==b[i]){if(a[i]>b[i])best=s;break}}return best}
   function divides(f,n){
    const divisor=asMap(f),rem=asMap(n),l=lead(divisor),e=exp(l),lc=divisor.get(l);
    need(divisor.size>0,"empty divisor");
    while(rem.size){k.tick();const s=lead(rem),a=exp(s);if(a.some((v,i)=>v<e[i]))return false;const shift=a.map((v,i)=>v-e[i]),c=div(rem.get(s),lc);
     for(const [t,b] of divisor){const h=exp(t).map((v,i)=>v+shift[i]).join(","),z=k.sub(rem.get(h)||k.Z,mul(c,b));if(z[0])rem.set(h,z);else rem.delete(h)}
    }
    return true;
   }
   for(const f of factors.factors)need(!divides(f,n),"numerator and denominator share an irreducible factor");
   return {status:"VALID",scope:"REDUCED_REPRESENTATION_AND_DOMAIN"};
  }catch(e){return {status:e.name==="BudgetError"||e.name==="LimitError"?"INCONCLUSIVE":"INVALID",reason:e.message}}
 }
 return verifyMultivariateRational;
}
export const verifyMultivariateRational=multivariateVerifier(exactToolkit,parse,inspectPolynomial,factorMultivariate,verifyCompleteMultivariateFactorization);
