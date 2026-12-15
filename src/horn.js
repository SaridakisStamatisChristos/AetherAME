import {fol} from "./first-order-core.js";
import {verifyFirstOrder} from "./first-order-checker.js";
function hornEngine(C,verify){
 const {key,same,context,extend,instantiate,validate,has}=C;
 return function proveHorn(premises,goal,{maxSteps=80,maxWork=100000}={}){
  try{
   const initial=context(premises);validate(goal);
   if(goal[0]!=="pred"||!Number.isInteger(maxSteps)||maxSteps<1||maxSteps>80||!Number.isInteger(maxWork)||maxWork<1||maxWork>1000000)return {status:"INCONCLUSIVE",reason:"Horn scope or budget"};
   let c=initial,work=0;const facts=new Map(),history=[],rules=[];
   const tick=()=>{if(++work>maxWork)throw Error("Horn work budget")};
   const idx=f=>key([f[1],f.length-2]);
   function addFact(f){if(f[0]!=="pred")return;const id=idx(f);if(!facts.has(id))facts.set(id,new Map());facts.get(id).set(key(f),f)}
   function flatten(f){return f[0]==="and"?[...flatten(f[1]),...flatten(f[2])]:[f]}
   for(const a of initial){
    if(a[0]==="pred"){addFact(a);continue}
    let body=a,n=0;while(body[0]==="forall"){n++;body=body[1]}
    const antecedent=body[0]==="imp"?flatten(body[1]):[],head=body[0]==="imp"?body[2]:body;
    if(head[0]==="pred"&&antecedent.every(f=>f[0]==="pred")&&n<=12)rules.push({source:a,n,antecedent,head});
   }
   function matchTerm(pattern,value,env){
    tick();if(pattern[0]==="bound"){const i=pattern[1],old=env.get(i);if(old)return same(old,value);env.set(i,value);return true}
    if(pattern[0]!==value[0]||pattern[1]!==value[1]||pattern.length!==value.length)return false;
    return pattern.slice(2).every((t,i)=>matchTerm(t,value[i+2],env));
   }
   function substTerm(t,env){if(t[0]==="bound")return env.get(t[1]);if(t[0]==="fn"){const args=t.slice(2).map(x=>substTerm(x,env));return args.every(Boolean)?["fn",t[1],...args]:null}return t}
   function ground(f,env){const args=f.slice(2).map(x=>substTerm(x,env));return args.every(Boolean)?["pred",f[1],...args]:null}
   function find(rule){
    function join(i,env){
     tick();
     if(i===rule.antecedent.length){
      // Variables not bound by premises can be instantiated from the goal
      // or known ground terms. No invented witness is treated as an assumption.
      const options=C.candidates([goal,...c]);const pending=[];
      for(let j=0;j<rule.n;j++)if(!env.has(j))pending.push(j);
      function fill(j,e){tick();if(j===pending.length){const h=ground(rule.head,e);return h&&!has(c,h)?{head:h,env:e}:null}
       for(const t of options){const next=new Map(e);next.set(pending[j],t);const r=fill(j+1,next);if(r)return r}return null}
      return fill(0,env);
     }
     const f=rule.antecedent[i];for(const g of facts.get(idx(f))?.values()||[]){const e=new Map(env);if(f.slice(2).every((t,j)=>matchTerm(t,g[j+2],e))){const r=join(i+1,e);if(r)return r}}return null;
    }
    return join(0,new Map());
   }
   let derived=0;
   while(!has(c,goal)&&derived<maxSteps){
    let chosen=null;for(const rule of rules){const r=find(rule);if(r){chosen={rule,...r};break}}
    if(!chosen)break;const {rule,head,env}=chosen;let f=rule.source;
    for(let i=rule.n-1;i>=0;i--){const term=env.get(i),next=instantiate(f,term);
     if(!has(c,next)){history.push({rule:"forall_left",context:c,principal:f,term});c=extend(c,next)}f=next;
    }
    if(f[0]==="imp"&&!has(c,head)){history.push({rule:"imp_left",context:c,principal:f});c=extend(c,head)}
    if(!has(c,head))throw Error("Horn reconstruction invariant");addFact(head);derived++;
   }
   if(!has(c,goal))return {status:"INCONCLUSIVE",derived,work,reason:"Horn saturation exhausted"};
   const nodes=[];function emit(context,goal,rule,parents=[],extra={}){if(nodes.length>=2048)throw Error("proof budget");nodes.push({context,goal,rule,parents,...extra});return nodes.length-1}
   function antecedent(c,f){return f[0]==="and"?emit(c,f,"and_right",[antecedent(c,f[1]),antecedent(c,f[2])]):emit(c,f,"assume")}
   let root=emit(c,goal,"assume");
   for(let i=history.length-1;i>=0;i--){const h=history[i];if(h.rule==="forall_left")root=emit(h.context,goal,h.rule,[root],{principal:h.principal,term:h.term});else root=emit(h.context,goal,h.rule,[antecedent(h.context,h.principal[1]),root],{principal:h.principal})}
   const proof={schema:"ame-fol-v1",nodes,root},verdict=verify(premises,goal,proof);
   return verdict.status==="VALID"?{status:"PROVED",proof,derived,work,strategy:"HORN_SATURATION"}:{status:"INCONCLUSIVE",reason:"Horn proof rejected",verification:verdict};
  }catch(e){return {status:"INCONCLUSIVE",reason:e.message}}
 };
}
export const proveHorn=hornEngine(fol,verifyFirstOrder);
