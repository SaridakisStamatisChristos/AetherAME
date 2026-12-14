import {logic} from "./logic.js";
import {analyze} from "./kernel.js";
import {verifyProof} from "./proof-checker.js";
function createProver(L,analyzeMath,verifyProof){
 const {LIMIT,LogicError,LogicLimit,sequent,key,same,atomKeys,tickBudget,cap}=L;
 // Separate evaluator uses recursively constructed Boolean columns rather than
 // the verifier's pointwise evaluation.
 function columns(fs,atoms,tick){
  const size=2**atoms.length,cache=new Map(),index=new Map(atoms.map((k,i)=>[k,i]));
  function col(f){const k=key(f);if(cache.has(k))return cache.get(k);const tag=f[0];let out;
   if(tag==="atom"||tag==="eq")out=Array.from({length:size},(_,i)=>{tick();return !!(i&(1<<index.get(k)))});
   else if(tag==="true"||tag==="false")out=Array(size).fill(tag==="true");
   else {const a=col(f[1]),b=tag==="not"?null:col(f[2]);out=a.map((v,i)=>{tick();return tag==="not"?!v:tag==="and"?v&&b[i]:tag==="or"?v||b[i]:!v||b[i]})}
   cache.set(k,out);return out;
  }return fs.map(col);
 }
 function prove(premises,goal){
  try{
   sequent(premises,goal);const tick=tickBudget(),nodes=[],seen=new Map();
   function add(formula,rule,parents=[],extra={}){
    const k=key(formula);if(seen.has(k))return seen.get(k);cap(nodes.length<LIMIT.proofNodes,"proof budget");const id=nodes.length;nodes.push({formula,rule,parents,...extra});seen.set(k,id);return id;
   }
   function finish(root){
    // retain only ancestors, so the root is last and all references are topological
    const used=new Set(),stack=[root];while(stack.length){const i=stack.pop();if(used.has(i))continue;used.add(i);stack.push(...nodes[i].parents)}
    const order=[...used].sort((a,b)=>a-b),map=new Map(order.map((v,i)=>[v,i]));
    const proof={schema:"ame-proof-v1",nodes:order.map(i=>({...nodes[i],parents:nodes[i].parents.map(p=>map.get(p))})),root:order.length-1};
    const verdict=verifyProof(premises,goal,proof);return verdict.status==="VALID"?{status:"PROVED",proof}:{status:"INCONCLUSIVE",reason:"candidate did not pass independent verifier: "+verdict.reason};
   }
   premises.forEach((f,index)=>add(f,"assumption",[],{index}));
   if(seen.has(key(goal)))return finish(seen.get(key(goal)));
   add(["true"],"true");
   if(goal[0]==="eq"){try{const certificate=analyzeMath(goal[1]);if(certificate.status==="IDENTITY")return finish(add(goal,"polynomial",[],{certificate}))}catch{/* unsupported mathematics remains opaque */}}
   // Bounded analytic closure. No implication assumptions are silently discharged.
   for(let i=0;i<nodes.length;i++){
    tick();const f=nodes[i].formula;
    if(f[0]==="and"){add(f[1],"and_left",[i]);add(f[2],"and_right",[i])}
    if(f[0]==="not"&&f[1][0]==="not")add(f[1][1],"double_negation",[i]);
    if(f[0]==="false")return finish(add(goal,"ex_falso",[i]));
    for(let j=0;j<=i;j++){tick();const g=nodes[j].formula;
     if(f[0]==="imp"&&same(f[1],g))add(f[2],"mp",[i,j]);
     if(g[0]==="imp"&&same(g[1],f))add(g[2],"mp",[j,i]);
     if(f[0]==="not"&&same(f[1],g))add(["false"],"contradiction",[j,i]);
     if(g[0]==="not"&&same(g[1],f))add(["false"],"contradiction",[i,j]);
    }
    if(seen.has(key(goal)))return finish(seen.get(key(goal)));
   }
   if(goal[0]==="and"&&seen.has(key(goal[1]))&&seen.has(key(goal[2])))return finish(add(goal,"and_intro",[seen.get(key(goal[1])),seen.get(key(goal[2]))]));
   if(goal[0]==="or"){for(let j=1;j<=2;j++)if(seen.has(key(goal[j])))return finish(add(goal,j===1?"or_left":"or_right",[seen.get(key(goal[j]))]))}
   // Completeness within the finite classical propositional abstraction.
   const refs=[...new Set(premises.map(f=>seen.get(key(f))))],fs=refs.map(i=>nodes[i].formula),atoms=atomKeys([...fs,goal]),table=columns([...fs,goal],atoms,tick),rows=[];
   for(let i=0;i<2**atoms.length;i++){
    tick();if(table.at(-1)[i]){rows.push(-1);continue}
    const failed=table.slice(0,-1).findIndex(c=>!c[i]);
    if(failed<0)return {status:atoms.some(a=>JSON.parse(a)[0]==="eq")?"ABSTRACT_COUNTERMODEL":"COUNTERMODEL",assignment:atoms.map((a,j)=>({atom:JSON.parse(a),value:Boolean(i&(1<<j))}))};
    rows.push(failed);
   }
   return finish(add(goal,"cases",refs,{rows}));
  }catch(e){if(e instanceof LogicLimit)return {status:"INCONCLUSIVE",reason:e.message};if(e instanceof LogicError)return {status:"INVALID_INPUT",reason:e.message};return {status:"INCONCLUSIVE",reason:"unexpected proof search failure"}}
 }
 return {prove};
}
export const {prove}=createProver(logic,analyze,verifyProof);
