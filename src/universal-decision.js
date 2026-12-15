import {fol} from "./first-order-core.js";
import {findFiniteCountermodel} from "./finite-model.js";
function universalDecision(C,find){
 function contract(premises,goal){
  const c=C.context(premises);C.validate(goal);const constants=new Set(),predicates=new Map();
  function term(t){if(t[0]==="const")constants.add(t[1]);else if(t[0]!=="bound")throw Error("function symbols outside fragment")}
  function body(t){const [tag,a,b]=t;if(tag==="true"||tag==="false")return;if(tag==="pred"){predicates.set(JSON.stringify([a,t.length-2]),t.length-2);t.slice(2).forEach(term);return}if(tag==="eq"){term(a);term(b);return}if(["and","or","imp"].includes(tag)){body(a);body(b);return}throw Error("quantifier outside allowed prefix")}
  for(let f of c){while(f[0]==="forall")f=f[1];body(f)}
  let g=goal;while(g[0]==="exists")g=g[1];body(g);
  const bound=Math.max(1,constants.size);if(bound>4)throw Error("small-model bound exceeds implementation limit");
  return {c,goal,constants:[...constants].sort(),predicates:[...predicates].sort(),bound};
 }
 function verifyUniversalDecision(premises,goal,record,{maxModels=100000}={}){
  try{
   const s=contract(premises,goal);
   if(record.schema!=="ame-universal-decision-v1"||record.status!=="ENTAILED"||record.bound!==s.bound||record.scope!=="FUNCTION_FREE_UNIVERSAL_PREMISES_EXISTENTIAL_GOAL")return {status:"INVALID"};
   if(!Number.isInteger(maxModels)||maxModels<1||maxModels>100000)throw Error("model budget");
   let checked=0,work=0;const limit=10000000;
   // Independently enumerate constant and predicate assignments and evaluate
   // quantifier prefixes using recursive binding stacks.
   for(let n=1;n<=s.bound;n++){
    const c=new Map(),p=new Map(),slots=[];
    for(const name of s.constants)slots.push({base:n,set:v=>c.set(name,v)});
    for(const [name,arity] of s.predicates){const size=n**arity;if(size>512)throw Error("table budget");const a=new Uint8Array(size);p.set(name,a);for(let i=0;i<size;i++)slots.push({base:2,set:v=>a[i]=v})}
    if(slots.length>512)throw Error("interpretation budget");
    function ev(f,e=[]){
     if(++work>limit)throw Error("evaluation budget");
     const [t,a,b]=f,val=x=>x[0]==="const"?c.get(x[1]):e[e.length-1-x[1]];
     if(t==="true"||t==="false")return t==="true";
     if(t==="eq")return val(a)===val(b);
     if(t==="pred"){let i=0;for(const x of f.slice(2))i=i*n+val(x);return p.get(JSON.stringify([a,f.length-2]))[i]===1}
     if(t==="and")return ev(a,e)&&ev(b,e);if(t==="or")return ev(a,e)||ev(b,e);if(t==="imp")return !ev(a,e)||ev(b,e);
     if(t==="forall"){for(let j=0;j<n;j++)if(!ev(a,[...e,j]))return false;return true}
     if(t==="exists"){for(let j=0;j<n;j++)if(ev(a,[...e,j]))return true;return false}throw Error("formula")
    }
    function search(i){if(++work>limit)throw Error("enumeration budget");if(i===slots.length){if(++checked>maxModels)throw Error("model budget");return !s.c.every(f=>ev(f))||ev(s.goal)}
     const a=slots[i];for(let j=0;j<a.base;j++){a.set(j);if(!search(i+1))return false}return true}
    if(!search(0))return {status:"INVALID",reason:"finite countermodel exists"};
   }
   return {status:record.tested===checked?"VALID":"INVALID",tested:checked};
  }catch(e){return {status:"INCONCLUSIVE",reason:e.message}}
 }
 function decideUniversalFragment(premises,goal,{maxModels=100000}={}){
  try{
   const s=contract(premises,goal),r=find(premises,goal,{maxDomain:s.bound,maxModels,maxWork:10000000});
   if(r.status==="REFUTED")return r;
   if(r.completeThrough!==s.bound)return {status:"INCONCLUSIVE",reason:"incomplete finite model coverage",search:r};
   const record={schema:"ame-universal-decision-v1",status:"ENTAILED",scope:"FUNCTION_FREE_UNIVERSAL_PREMISES_EXISTENTIAL_GOAL",bound:s.bound,tested:r.tested};
   const v=verifyUniversalDecision(premises,goal,record,{maxModels});return v.status==="VALID"?record:{status:"INCONCLUSIVE",reason:v.reason??v.status};
  }catch(e){return {status:"INCONCLUSIVE",reason:e.message}}
 }
 return {decideUniversalFragment,verifyUniversalDecision};
}
export const {decideUniversalFragment,verifyUniversalDecision}=universalDecision(fol,findFiniteCountermodel);
