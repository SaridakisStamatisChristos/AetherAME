import {analyze} from "./kernel.js";
import {check} from "./checker.js";
import {verifyProof} from "./proof-checker.js";
function createDiscovery(analyze,check,verifyProof){
 const LIMIT=Object.freeze({expressions:384,depth:4,pairs:192,records:512,expression:1024});
 class DiscoveryError extends Error{constructor(message){super(message);this.name="DiscoveryError"}}
 const need=(ok,m)=>{if(!ok)throw new DiscoveryError(m)};
 const cmp=(a,b)=>a<b?-1:a>b?1:0;
 const clone=x=>JSON.parse(JSON.stringify(x));
 function canonical(x){if(x===null||typeof x!=="object")return x;if(Array.isArray(x))return x.map(canonical);return Object.fromEntries(Object.keys(x).sort(cmp).map(k=>[k,canonical(x[k])]))}
 const same=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
 function config(options={}){
  need(options&&typeof options==="object"&&!Array.isArray(options),"invalid configuration");
  need(Object.keys(options).every(k=>["seed","expressions","depth","pairs","samples"].includes(k)),"unknown configuration field");
  const c={seed:0xA37E2026,expressions:144,depth:3,pairs:96,samples:5,...options};
  for(const [k,min,max] of [["seed",0,0xffffffff],["expressions",12,LIMIT.expressions],["depth",1,LIMIT.depth],["pairs",4,LIMIT.pairs],["samples",3,12]])need(Number.isInteger(c[k])&&c[k]>=min&&c[k]<=max,"invalid "+k);
  return c;
 }
 function random(seed){let state=seed>>>0;return n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state*n/4294967296)}}
 function generate(options={}){
  const c=config(options),next=random(c.seed),pool=[],seen=new Set();
  function add(text,depth,variables,tree){if(seen.has(text)||pool.length>=c.expressions||text.length>LIMIT.expression)return false;seen.add(text);pool.push({text,depth,variables,tree});return true}
  for(const [text,value] of [["0",0],["1",1],["2",2],["(-1)",-1]])add(text,0,false,["int",value]);
  for(const v of ["x","y"])add(v,0,true,["var",v]);
  // Breadth-stratified grammar exploration with a deterministic seeded order.
  for(let d=1;d<=c.depth&&pool.length<c.expressions;d++){
   const prior=pool.slice(),front=prior.filter(e=>e.depth===d-1);
   if(!front.length)break;
   const target=Math.min(c.expressions,6+Math.ceil((c.expressions-6)*d/c.depth));
   const candidates=[];
   for(const a of front)candidates.push([a,null,"square"]);
   for(const a of front)for(const b of prior)for(const op of ["+","-","*"]){candidates.push([a,b,op]);if(b.depth<d-1)candidates.push([b,a,op])}
   // Partial Fisher-Yates: no enumeration-order bias; at most 6*384^2 entries.
   for(let i=0;i<candidates.length&&pool.length<target;i++){
    const j=i+next(candidates.length-i);[candidates[i],candidates[j]]=[candidates[j],candidates[i]];
    const [a,b,op]=candidates[i];
    if(op==="square")add("("+a.text+")^2",d,a.variables,["square",a.tree]);
    else add("("+a.text+op+b.text+")",d,a.variables||b.variables,[op,a.tree,b.tree]);
   }
  }
  const points=[[-1,-1],[0,0],[1,1]],pointRng=random(c.seed^0x9E3779B9);
  while(points.length<c.samples){const p=[pointRng(11)-5,pointRng(11)-5];if(!points.some(q=>q[0]===p[0]&&q[1]===p[1]))points.push(p)}
  function evaluate(t,p){switch(t[0]){case "int":return BigInt(t[1]);case "var":return BigInt(p[t[1]==="x"?0:1]);case "square":{const a=evaluate(t[1],p);return a*a}case "+":return evaluate(t[1],p)+evaluate(t[2],p);case "-":return evaluate(t[1],p)-evaluate(t[2],p);case "*":return evaluate(t[1],p)*evaluate(t[2],p);default:throw new DiscoveryError("invalid generated tree")}}
  const expressions=pool.map(e=>({text:e.text,depth:e.depth,variables:e.variables,signature:points.map(p=>String(evaluate(e.tree,p)))}));
  return {config:c,points,expressions};
 }
 function pairKey(a,b){return JSON.stringify(a<b?[a,b]:[b,a])}
 function nominate(generated){
  const {config:c,expressions}=generated,groups=new Map(),signatures=new Map(expressions.map(e=>[e.text,JSON.stringify(e.signature)]));
  for(const e of expressions){const s=JSON.stringify(e.signature);if(!groups.has(s))groups.set(s,[]);groups.get(s).push(e)}
  const collisions=[];
  for(const group of groups.values())for(let i=0;i<group.length;i++)for(let j=i+1;j<group.length;j++){
   const a=group[i],b=group[j];if(!a.variables&&!b.variables)continue;
   // Prioritize variable-bearing, structurally richer conjectures. No score implies truth.
   const score=(a.variables&&b.variables?100:0)+10*Math.min(a.depth,b.depth)+Math.max(a.depth,b.depth);
   collisions.push({left:a.text,right:b.text,origin:"collision",score});
  }
  collisions.sort((a,b)=>b.score-a.score||cmp(pairKey(a.left,a.right),pairKey(b.left,b.right)));
  const selected=[],seen=new Set();
  function take(a,b,origin){const k=pairKey(a,b);if(a===b||seen.has(k)||selected.length>=c.pairs)return false;seen.add(k);selected.push({left:a,right:b,origin});return true}
  const positiveBudget=Math.floor(c.pairs*3/4);
  // Round-robin signature buckets avoids consuming the entire budget in one class.
  const buckets=new Map();
  for(const pair of collisions){const s=signatures.get(pair.left);if(!buckets.has(s))buckets.set(s,[]);buckets.get(s).push(pair)}
  const lists=[...buckets.values()];let level=0;
  while(selected.length<positiveBudget){let found=false;for(const list of lists){const p=list[level];if(p){found=true;take(p.left,p.right,p.origin)}if(selected.length>=positiveBudget)break}if(!found)break;level++}
  const next=random(c.seed^0x85ebca6b);let attempts=0;
  // Deliberate negative controls: differing exact integer samples cannot be identities.
  while(selected.length<c.pairs&&attempts++<c.pairs*40){const a=expressions[next(expressions.length)],b=expressions[next(expressions.length)];if(JSON.stringify(a.signature)!==JSON.stringify(b.signature))take(a.text,b.text,"challenge")}
  return selected;
 }
 function validatePair(left,right,origin){
  for(const s of [left,right])need(typeof s==="string"&&s.length>0&&s.length<=LIMIT.expression&&!s.includes("="),"invalid expression");
  need(left!==right,"distinct expressions required");need(["collision","challenge","manual"].includes(origin),"invalid origin");
 }
 function assess(left,right,origin="manual"){
  validatePair(left,right,origin);if(left>right)[left,right]=[right,left];
  const id=pairKey(left,right),source="("+left+")=("+right+")";
  const record={id,left,right,source,origin,status:"INCONCLUSIVE",certificate:null,proof:null,reason:null};
  try{
   const cert=analyze(source),result=check(source,cert);
   if(result.status!=="VALID")return {...record,reason:"independent polynomial checker: "+result.status};
   if(cert.status==="NON_IDENTITY")return {...record,status:"REFUTED",certificate:cert};
   if(cert.status!=="IDENTITY")return {...record,reason:"not an equality result"};
   const formula=["eq",source],proof={schema:"ame-proof-v1",nodes:[{formula,rule:"polynomial",parents:[],certificate:cert}],root:0};
   const verdict=verifyProof([],formula,proof);
   if(verdict.status!=="VALID")return {...record,reason:"proof checker: "+verdict.status};
   return {...record,status:"PROVED",certificate:cert,proof};
  }catch(e){if(["DomainError","LimitError"].includes(e?.name))return {...record,reason:e.name+": "+e.message};throw e}
 }
 function createGraph(){
  const records=new Map();
  function add(left,right,origin="manual"){
   validatePair(left,right,origin);const id=pairKey(left,right);
   if(records.has(id))return clone(records.get(id));
   need(records.size<LIMIT.records,"graph record budget");const r=assess(left,right,origin);records.set(id,r);return clone(r);
  }
  function snapshot(){return {schema:"ame-discovery-graph-v1",records:[...records.values()].map(clone)}}
  function view(){
   const expressions=new Set(),edges=[];
   for(const r of records.values()){expressions.add(r.left);expressions.add(r.right);edges.push({id:r.id,from:r.left,to:r.right,relation:r.status==="PROVED"?"EQUIVALENT":r.status==="REFUTED"?"NOT_IDENTICAL":"UNRESOLVED",origin:r.origin})}
   return {nodes:[...expressions].sort(cmp).map(expression=>({id:expression,expression})),edges};
  }
  function neighbors(expression){need(typeof expression==="string","invalid graph query");return view().edges.filter(e=>e.from===expression||e.to===expression)}
  return Object.freeze({add,snapshot,view,neighbors});
 }
 function restoreGraph(snapshot){
  need(snapshot&&snapshot.schema==="ame-discovery-graph-v1"&&Array.isArray(snapshot.records),"invalid graph snapshot");
  need(snapshot.records.length<=LIMIT.records,"graph record budget");const graph=createGraph(),seen=new Set();
  for(const r of snapshot.records){need(r&&typeof r==="object"&&!seen.has(r.id),"duplicate or invalid record");const fresh=graph.add(r.left,r.right,r.origin);need(same(fresh,r),"graph evidence mismatch");seen.add(r.id)}
  need(same(graph.snapshot(),snapshot),"snapshot metadata mismatch");return graph;
 }
 function runDiscovery(options={}){
  const generated=generate(options),nominations=nominate(generated),graph=createGraph();
  for(const pair of nominations)graph.add(pair.left,pair.right,pair.origin);
  const snapshot=graph.snapshot(),summary={generated:generated.expressions.length,nominated:nominations.length,PROVED:0,REFUTED:0,INCONCLUSIVE:0,collisions:0,challenges:0,collisionRefutations:0};
  for(const r of snapshot.records){summary[r.status]++;if(r.origin==="collision"){summary.collisions++;if(r.status==="REFUTED")summary.collisionRefutations++}else summary.challenges++}
  return {schema:"ame-discovery-experiment-v1",config:generated.config,points:generated.points,summary,graph:snapshot};
 }
 function verifyExperiment(report){try{need(report&&report.schema==="ame-discovery-experiment-v1","invalid experiment");return {status:same(runDiscovery(report.config),report)?"VALID":"INVALID"}}catch(e){return {status:e instanceof DiscoveryError?"INVALID":"INCONCLUSIVE",reason:e.message}}}
 return Object.freeze({generateExpressions:generate,nominateConjectures:nominate,assessConjecture:assess,createKnowledgeGraph:createGraph,restoreKnowledgeGraph:restoreGraph,runDiscovery,verifyExperiment,DiscoveryError});
}
export const {generateExpressions,nominateConjectures,assessConjecture,createKnowledgeGraph,restoreKnowledgeGraph,runDiscovery,verifyExperiment,DiscoveryError}=createDiscovery(analyze,check,verifyProof);
