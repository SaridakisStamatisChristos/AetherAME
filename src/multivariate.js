import {exactToolkit} from "./exact-tools.js";
import {parse,analyze} from "./kernel.js";
import {check} from "./checker.js";
import {factorOverQ} from "./factor-complete.js";
function multivariate(make,parse,analyze,check,factorOverQ){
 const cmp=(a,b)=>a<b?-1:a>b?1:0;
 function algebra(k,vars){
  const {need,Z,O,q,add,mul,div,neg,read,fmt}=k,n=vars.length,empty=Array(n).fill(0),key=e=>e.join(","),exps=s=>s===""?[]:s.split(",").map(Number);
  const K=key(empty),zero=()=>new Map(),constant=c=>c[0]?new Map([[K,c]]):zero();
  function insert(p,e,c){k.tick();const s=key(e),z=add(p.get(s)||Z,c);if(z[0])p.set(s,z);else p.delete(s);if(p.size>512||e.reduce((a,b)=>a+b,0)>128)throw new k.BudgetError("multivariate term/degree budget")}
  function pAdd(a,b,subtract=false){const p=new Map(a);for(const [s,c] of b)insert(p,exps(s),subtract?neg(c):c);return p}
  function pMul(a,b){const p=zero();for(const [s,c] of a)for(const [t,d] of b){const e=exps(s),f=exps(t);insert(p,e.map((x,i)=>x+f[i]),mul(c,d))}return p}
  function scale(p,c){const out=zero();for(const [s,v] of p)insert(out,exps(s),mul(v,c));return out}
  function leading(p){let best=null;for(const s of p.keys()){const e=exps(s);if(best===null){best=s;continue}const b=exps(best);for(let i=n-1;i>=0;i--)if(e[i]!==b[i]){if(e[i]>b[i])best=s;break}}return best}
  const monic=p=>p.size?scale(p,div(O,p.get(leading(p)))):p;
  function pPow(p,e){let r=constant(O);while(e){if(e%2)r=pMul(r,p);e=Math.floor(e/2);if(e)p=pMul(p,p)}return r}
  const equal=(a,b)=>a.size===b.size&&[...a].every(([s,c])=>b.has(s)&&k.eq(c,b.get(s)));
  function fromTerms(ts){const p=zero();for(const t of ts){const e=empty.slice();for(const [v,x] of t.powers){const i=vars.indexOf(v);need(i>=0,"unexpected variable");e[i]=x}insert(p,e,read(t.coefficient))}return p}
  function toTerms(p){return [...p].map(([s,c])=>({powers:exps(s).flatMap((e,i)=>e?[[vars[i],e]]:[]),coefficient:fmt(c)})).sort((a,b)=>cmp(JSON.stringify(a.powers),JSON.stringify(b.powers)))}
  const isConstant=p=>p.size===0||p.size===1&&p.has(K);
  function divide(p,d){
   need(d.size,"zero divisor");let r=new Map(p),quot=zero();const s=leading(d),e=exps(s),lc=d.get(s);
   while(r.size){const t=leading(r),f=exps(t);if(f.some((v,i)=>v<e[i]))return null;const c=div(r.get(t),lc),qexp=f.map((v,i)=>v-e[i]);insert(quot,qexp,c);
    const m=zero();insert(m,qexp,c);r=pAdd(r,pMul(m,d),true)}
   return quot;
  }
  return {K,constant,insert,exps,leading,monic,pAdd,pMul,pPow,scale,equal,fromTerms,toTerms,isConstant,divide};
 }
 function factorMap(k,vars,P,p){
  if(!p.size)return {status:"ZERO",unit:"0",factors:[],unresolved:[]};
  const unit=p.get(P.leading(p));p=P.monic(p);if(P.isConstant(p))return {status:"COMPLETE",unit:k.fmt(unit),factors:[],unresolved:[]};
  const bounds=vars.map((_,i)=>Math.max(0,...[...p.keys()].map(s=>P.exps(s)[i]))),weights=[];let capacity=1;
  for(const d of bounds){weights.push(capacity);capacity*=d+1;if(!Number.isSafeInteger(capacity)||capacity>129)return {status:"PARTIAL",unit:k.fmt(unit),factors:[],unresolved:[P.toTerms(p)],reason:"Kronecker degree bound"}}
  const encoded=Array(capacity).fill(k.Z);for(const [s,c] of p){const i=P.exps(s).reduce((a,e,j)=>a+e*weights[j],0);encoded[i]=c}
  const f=factorOverQ(k.out(encoded));
  const entries=[...f.factors.map(v=>({p:k.poly(v),complete:true})),...f.unresolved.map(v=>({p:k.poly(v),complete:false}))];
  const factors=[],unresolved=[];let attempts=0;
  function product(group){let u=[k.O];for(const g of group)u=k.pMul(u,g.p);return u}
  function decode(q){const z=new Map();for(let i=0;i<q.length;i++){if(!q[i][0])continue;if(i>=capacity)return null;let j=i;const e=bounds.map(d=>{const r=j%(d+1);j=Math.floor(j/(d+1));return r});if(j)return null;P.insert(z,e,q[i])}return z}
  function split(g,poly){
   if(g.length<=1){(g.every(v=>v.complete)?factors:unresolved).push(P.toTerms(poly));return}
   if(g.length>18){unresolved.push(P.toTerms(poly));return}
   const total=1<<g.length;
   for(let mask=1;mask<total-1;mask++){
    if(!(mask&1))continue;if(++attempts>20000){unresolved.push(P.toTerms(poly));return}
    const left=g.filter((_,i)=>mask&(1<<i)),right=g.filter((_,i)=>!(mask&(1<<i)));
    const a=decode(product(left)),b=decode(product(right));if(!a||!b||P.isConstant(a)||P.isConstant(b))continue;
    if(P.equal(P.pMul(a,b),poly)){split(left,a);split(right,b);return}
   }
   (g.every(v=>v.complete)?factors:unresolved).push(P.toTerms(poly));
  }
  try{const rebuilt=decode(product(entries));k.need(rebuilt&&P.equal(rebuilt,p),"Kronecker reconstruction");split(entries,p)}
  catch(e){if(e.name!=="BudgetError")throw e;return {status:"PARTIAL",unit:k.fmt(unit),factors:[],unresolved:[P.toTerms(p)],reason:e.message}}
  return {status:unresolved.length?"PARTIAL":"COMPLETE",unit:k.fmt(unit),factors:factors.sort((a,b)=>cmp(JSON.stringify(a),JSON.stringify(b))),unresolved};
 }
 function factorMultivariate(source){
  const cert=analyze(source);if(cert.status!=="NORMALIZED"||check(source,cert).status!=="VALID")throw Error("verified polynomial expression required");
  const variables=[...new Set(cert.normalForm.flatMap(t=>t.powers.map(([v])=>v)))].sort(cmp);const k=make(),P=algebra(k,variables);
  return {schema:"ame-multifactor-v1",variables,sourceCertificate:cert,...factorMap(k,variables,P,P.fromTerms(cert.normalForm))};
 }
 function verifyMultivariateFactorization(source,record){
  try{const k=make(),v=check(source,record.sourceCertificate);if(v.status!=="VALID")return v;k.need(record.sourceCertificate.status==="NORMALIZED"&&record.schema==="ame-multifactor-v1","invalid certificate");
   const variables=[...new Set(record.sourceCertificate.normalForm.flatMap(t=>t.powers.map(([v])=>v)))].sort(cmp);k.need(JSON.stringify(variables)===JSON.stringify(record.variables),"variable mismatch");
   const P=algebra(k,variables),p=P.fromTerms(record.sourceCertificate.normalForm);let r=P.constant(k.read(record.unit));
   k.need(Array.isArray(record.factors)&&Array.isArray(record.unresolved)&&record.factors.length+record.unresolved.length<=128,"factor shape");
   for(const f of [...record.factors,...record.unresolved]){const a=P.fromTerms(f);k.need(!P.isConstant(a)&&k.eq(a.get(P.leading(a)),k.O),"nonmonic or constant factor");r=P.pMul(r,a)}
   k.need(P.equal(p,r),"factor reconstruction");
   // This checker verifies exact decomposition; irreducibility claims are
   // not independently certified by reconstruction alone.
   return {status:"VALID",scope:"PRODUCT_IDENTITY_ONLY"};
  }catch(e){return {status:e.name==="BudgetError"?"INCONCLUSIVE":"INVALID",reason:e.message}}
 }
 function rationalMultivariate(source){
  const ast=parse(source);if(ast.type!=="expression")throw Error("expression required");
  const names=new Set();function visit(t){if(t.type==="variable")names.add(t.name);if(t.arg)visit(t.arg);if(t.base)visit(t.base);if(t.left){visit(t.left);visit(t.right)}}visit(ast.left);
  const variables=[...names].sort(cmp),k=make();if(variables.length>32)throw new k.BudgetError("variable budget");const P=algebra(k,variables),O=P.constant(k.O),constraints=new Map();let empty=false;
  function obligation(p){if(!p.size){empty=true;return}if(P.isConstant(p))return;const ts=P.toTerms(P.monic(p));constraints.set(JSON.stringify(ts),ts);if(constraints.size>256)throw new k.BudgetError("obligation budget")}
  function walk(t){
   k.tick();switch(t.type){
    case "integer":return {n:P.constant(k.q(BigInt(t.value))),d:O};
    case "variable":return {n:P.fromTerms([{powers:[[t.name,1]],coefficient:"1"}]),d:O};
    case "negate":{const a=walk(t.arg);return {n:P.scale(a.n,k.neg(k.O)),d:a.d}}
    case "power":{const a=walk(t.base);return {n:P.pPow(a.n,t.exponent),d:P.pPow(a.d,t.exponent)}}
    case "binary":{const a=walk(t.left),b=walk(t.right);
     if(t.op==="/"){obligation(b.n);return {n:P.pMul(a.n,b.d),d:P.pMul(a.d,b.n)}}
     if(t.op==="*")return {n:P.pMul(a.n,b.n),d:P.pMul(a.d,b.d)};
     return {n:P.pAdd(P.pMul(a.n,b.d),P.pMul(b.n,a.d),t.op==="-"),d:P.pMul(a.d,b.d)}}
    default:throw Error("invalid AST");
   }
  }
  let {n,d}=walk(ast.left);if(empty||!d.size)return {status:"EMPTY_DOMAIN",variables,numerator:null,denominator:null,nonzero:[...constraints.values()]};
  let reduction="EXACT_UNREDUCED";
  if(!n.size){d=O;reduction="REDUCED"}else if(P.isConstant(d)){n=P.scale(n,k.div(k.O,d.get(P.K)));d=O;reduction="REDUCED"}else{
   // Factor the denominator and cancel each verified exact common factor.
   const f=factorMap(k,variables,P,d),groups=[...f.factors,...f.unresolved];
   for(const terms of groups){const g=P.fromTerms(terms),a=P.divide(n,g);if(a){const b=P.divide(d,g);k.need(b,"denominator factor mismatch");n=a;d=b}}
   reduction=f.status==="COMPLETE"?"REDUCED":"PARTIALLY_REDUCED";
   const c=k.div(k.O,d.get(P.leading(d)));n=P.scale(n,c);d=P.scale(d,c);
  }
  return {status:"RATIONAL_FUNCTION",variables,numerator:P.toTerms(n),denominator:P.toTerms(d),nonzero:[...constraints.values()],reduction};
 }
 return {factorMultivariate,verifyMultivariateFactorization,rationalMultivariate};
}
export const {factorMultivariate,verifyMultivariateFactorization,rationalMultivariate}=multivariate(exactToolkit,parse,analyze,check,factorOverQ);
