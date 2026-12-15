import {exactToolkit} from "./exact-tools.js";
import {rationalExpression} from "./algebra.js";
import {verifyRational} from "./rational-checker.js";
import {inspectPolynomial} from "./checker.js";
function rationalDiscovery(make,normalize,verifyRational,inspect){
 const key=x=>JSON.stringify(x),need=(ok,m)=>{if(!ok)throw Error(m)};
 function assessRationalIdentity(left,right,variable="x"){
  try{
   const k=make(),a=normalize(left,variable),b=normalize(right,variable);
   for(const [s,r] of [[left,a],[right,b]])need(verifyRational(s,variable,r).status==="VALID","unverified normal form");
   if(a.status==="EMPTY_DOMAIN"||b.status==="EMPTY_DOMAIN")return {status:"EMPTY_COMMON_DOMAIN",left,right,variable,a,b};
   const p=k.poly(a.numerator),q=k.poly(a.denominator),r=k.poly(b.numerator),s=k.poly(b.denominator),diff=k.pSub(k.pMul(p,s),k.pMul(r,q)),domain=[...a.nonzero,...b.nonzero].map(k.poly);
   const domainPoly=domain.reduce((v,p)=>k.pMul(v,k.exact(k.squarefree(p),k.pGcd(v,k.squarefree(p)))),[k.O]);
   const domainText=k.out(domainPoly);
   const rec={schema:"ame-rational-identity-v1",left,right,variable,a,b,domain:domainText,meaning:"EQUALITY_ON_COMMON_REAL_DOMAIN"};
   if(!diff.length){const result={...rec,status:"PROVED",difference:[],witness:null};const v=verifyRationalIdentity(result);return v.status==="VALID"?result:{status:"INCONCLUSIVE",left,right,variable,reason:"independent verification "+v.status}}
   // A nonzero univariate polynomial and finite union of excluded roots cannot
   // cover more integers than their total degrees.
   const bound=diff.length+domainPoly.length+q.length+s.length;
   for(let i=0;i<=bound;i++){const x=k.q(BigInt(i));if(k.value(domainPoly,x)[0]&&k.value(q,x)[0]&&k.value(s,x)[0]&&k.value(diff,x)[0]){const result={...rec,status:"REFUTED",difference:k.out(diff),witness:{x:String(i),left:k.fmt(k.div(k.value(p,x),k.value(q,x))),right:k.fmt(k.div(k.value(r,x),k.value(s,x)))}};const v=verifyRationalIdentity(result);return v.status==="VALID"?result:{status:"INCONCLUSIVE",left,right,variable,reason:"independent verification "+v.status}}}
   throw Error("witness invariant");
  }catch(e){return {status:"INCONCLUSIVE",left,right,variable,reason:e.message}}
 }
 function verifyRationalIdentity(rec){
  try{
   const k=make(),{left,right,variable,a,b}=rec;
   need(rec.schema==="ame-rational-identity-v1"&&rec.meaning==="EQUALITY_ON_COMMON_REAL_DOMAIN","invalid record");
   for(const [s,r] of [[left,a],[right,b]])need(verifyRational(s,variable,r).status==="VALID"&&r.status==="RATIONAL_FUNCTION","invalid source evidence");
   const p=k.poly(a.numerator),q=k.poly(a.denominator),r=k.poly(b.numerator),s=k.poly(b.denominator),d=k.poly(rec.domain);
   let union=[k.O];for(const raw of [...a.nonzero,...b.nonzero]){const v=k.squarefree(k.poly(raw));union=k.pMul(union,k.exact(v,k.pGcd(union,v)))}
   need(k.pEq(d,union),"domain changed");
   const text=p=>p.length?p.map((c,i)=>"("+k.fmt(c)+")*"+variable+"^"+i).join("+"):"0";
   const expr="("+text(p)+")*("+text(s)+")-("+text(r)+")*("+text(q)+")";
   const independent=inspect(expr);
   if(independent.status!=="COMPUTED")return {status:"INCONCLUSIVE",reason:"independent polynomial budget"};
   const actual=independent.certificate.normalForm,expected=k.poly(rec.difference);
   const actualCoeffs=Array(Math.max(0,...actual.map(t=>(t.powers[0]?.[1]||0)+1))).fill(k.Z);
   for(const t of actual)actualCoeffs[t.powers[0]?.[1]||0]=k.read(t.coefficient);
   need(k.pEq(expected,actualCoeffs),"cross product mismatch");
   if(rec.status==="PROVED")return {status:!expected.length&&rec.witness===null?"VALID":"INVALID"};
   need(rec.status==="REFUTED"&&expected.length,"invalid refutation");
   const x=k.read(rec.witness.x);need(k.value(d,x)[0]&&k.value(q,x)[0]&&k.value(s,x)[0],"witness outside domain");
   const u=k.div(k.value(p,x),k.value(q,x)),v=k.div(k.value(r,x),k.value(s,x));
   return {status:!k.eq(u,v)&&rec.witness.left===k.fmt(u)&&rec.witness.right===k.fmt(v)?"VALID":"INVALID"};
  }catch(e){return {status:e.name==="BudgetError"?"INCONCLUSIVE":"INVALID",reason:e.message}}
 }
 function discoverRational({seed=42,expressions=80,pairs=40}={}){
  need(Number.isInteger(seed)&&seed>=0&&seed<=0xffffffff&&Number.isInteger(expressions)&&expressions>=12&&expressions<=160&&Number.isInteger(pairs)&&pairs>=4&&pairs<=96,"configuration budget");
  let state=seed>>>0;const rand=n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state*n/4294967296)};
  const pool=["0","1","2","x","(x+1)","(x-1)"],seen=new Set(pool);
  for(let i=0;i<expressions*50&&pool.length<expressions;i++){const a=pool[rand(pool.length)],b=pool[rand(pool.length)],op=["+","-","*","/"][rand(4)],t="("+a+op+b+")";if(t.length<=180&&!seen.has(t)){pool.push(t);seen.add(t)}}
  const entries=[],groups=new Map();
  for(const source of pool){try{const r=normalize(source,"x");if(r.status!=="RATIONAL_FUNCTION")continue;const sig=key([r.numerator,r.denominator]);const item={source,sig};entries.push(item);if(!groups.has(sig))groups.set(sig,[]);groups.get(sig).push(item)}catch{}}
  const candidates=[],used=new Set();
  function add(a,b){if(a===b)return;const id=key([a,b].sort());if(!used.has(id)&&candidates.length<pairs){used.add(id);candidates.push([a,b])}}
  for(const g of groups.values())for(let i=1;i<g.length&&candidates.length<Math.floor(pairs*3/4);i++)add(g[0].source,g[i].source);
  for(let i=0;i<pairs*100&&candidates.length<pairs;i++){const a=entries[rand(entries.length)],b=entries[rand(entries.length)];if(a.sig!==b.sig)add(a.source,b.source)}
  const records=candidates.map(([a,b])=>assessRationalIdentity(a,b)).map(r=>["PROVED","REFUTED"].includes(r.status)&&verifyRationalIdentity(r).status!=="VALID"?{status:"INCONCLUSIVE",left:r.left,right:r.right,reason:"independent checker"}:r);
  return {schema:"ame-rational-discovery-v1",config:{seed,expressions,pairs},generated:pool.length,records,summary:Object.fromEntries(["PROVED","REFUTED","INCONCLUSIVE","EMPTY_COMMON_DOMAIN"].map(s=>[s,records.filter(r=>r.status===s).length]))};
 }
 function verifyRationalDiscovery(report){try{return {status:key(discoverRational(report.config))===key(report)?"VALID":"INVALID"}}catch(e){return {status:"INVALID",reason:e.message}}}
 return {assessRationalIdentity,verifyRationalIdentity,discoverRational,verifyRationalDiscovery};
}
export const {assessRationalIdentity,verifyRationalIdentity,discoverRational,verifyRationalDiscovery}=rationalDiscovery(exactToolkit,rationalExpression,verifyRational,inspectPolynomial);
