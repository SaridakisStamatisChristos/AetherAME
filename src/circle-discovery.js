import {isolateRealRoots} from "./real-algebra.js";
import {verifyRealRoots} from "./real-checker.js";
import {parse} from "./kernel.js";
import {assessRationalIdentity,verifyRationalIdentity,discoverRational} from "./rational-discovery.js";
// Polynomial expressions in s=sin(theta), c=cos(theta). Substitute the rational
// parameterization of the unit circle minus (-1,0); continuity covers that point.
function convert(source){
 const ast=parse(source);if(ast.type!=="expression")throw Error("expression required");
 function walk(t){switch(t.type){case "integer":return t.value;case "variable":if(t.name==="s")return "2*x/(1+x^2)";if(t.name==="c")return "(1-x^2)/(1+x^2)";throw Error("only s,c allowed");case "negate":return "-("+walk(t.arg)+")";case "power":return "("+walk(t.base)+")^"+t.exponent;case "binary":if(t.op==="/")throw Error("polynomial circle expressions only");return "("+walk(t.left)+")"+t.op+"("+walk(t.right)+")";default:throw Error("invalid AST")}}
 return walk(ast.left);
}
function noParameterHoles(domain){const roots=isolateRealRoots(domain);return roots.status!=="ALL_REAL"&&roots.roots.length===0&&verifyRealRoots(domain,roots).status==="VALID"}
export function assessCircleIdentity(left,right){
 try{const a=convert(left),b=convert(right),r=assessRationalIdentity(a,b);if(!["PROVED","REFUTED"].includes(r.status)||verifyRationalIdentity(r).status!=="VALID"||!noParameterHoles(r.domain))return {status:"INCONCLUSIVE",left,right};return {schema:"ame-circle-identity-v1",status:r.status,left,right,substitution:r,meaning:"FOR_ALL_REAL_ANGLES"}}
 catch(e){return {status:"INCONCLUSIVE",left,right,reason:e.message}}
}
export function verifyCircleIdentity(r){
 try{return {status:r.schema==="ame-circle-identity-v1"&&r.meaning==="FOR_ALL_REAL_ANGLES"&&r.status===r.substitution.status&&["PROVED","REFUTED"].includes(r.status)&&convert(r.left)===r.substitution.left&&convert(r.right)===r.substitution.right&&verifyRationalIdentity(r.substitution).status==="VALID"&&noParameterHoles(r.substitution.domain)?"VALID":"INVALID"}}catch(e){return {status:"INVALID",reason:e.message}}
}
export function discoverCircle({seed=42,expressions=60,pairs=30}={}){
 if(!Number.isInteger(seed)||seed<0||seed>0xffffffff||!Number.isInteger(expressions)||expressions<12||expressions>96||!Number.isInteger(pairs)||pairs<4||pairs>64)throw Error("circle discovery budget");
 let state=seed>>>0;const rand=n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state*n/4294967296)};
 const pool=["0","1","s","c","s^2","c^2"],seen=new Set(pool);
 for(let i=0;i<expressions*50&&pool.length<expressions;i++){const a=pool[rand(pool.length)],b=pool[rand(pool.length)],t="("+a+["+","-","*"][rand(3)]+b+")";if(t.length<60&&!seen.has(t)){seen.add(t);pool.push(t)}}
 const groups=new Map(),entries=[];
 for(const a of pool){const r=assessRationalIdentity(convert(a),"0");if(!["PROVED","REFUTED"].includes(r.status))continue;const key=JSON.stringify([r.a.numerator,r.a.denominator]);const e={a,key};entries.push(e);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(e)}
 const records=[],used=new Set();function add(a,b){const id=JSON.stringify([a,b].sort());if(a!==b&&!used.has(id)&&records.length<pairs){used.add(id);records.push(assessCircleIdentity(a,b))}}
 for(const g of groups.values())for(let i=1;i<g.length&&records.length<Math.floor(pairs*3/4);i++)add(g[0].a,g[i].a);
 for(let i=0;i<pairs*100&&records.length<pairs;i++){const a=entries[rand(entries.length)],b=entries[rand(entries.length)];if(a.key!==b.key)add(a.a,b.a)}
 return {schema:"ame-circle-discovery-v1",config:{seed,expressions,pairs},generated:pool.length,records,summary:Object.fromEntries(["PROVED","REFUTED","INCONCLUSIVE"].map(s=>[s,records.filter(r=>r.status===s).length]))};
}
export function verifyCircleDiscovery(report){try{return {status:JSON.stringify(discoverCircle(report.config))===JSON.stringify(report)?"VALID":"INVALID"}}catch{return {status:"INVALID"}}}
