import {fol} from "./first-order-core.js";
function firstOrderVerifier(C){
 const {same,F,need,cap,validate,closedTerm,context,extend,instantiate,constants,replaceClosed,has,Invalid,Exhausted}=C;
 return function verifyFirstOrder(premises,goal,proof){
  try{
   const ctx=context(premises);validate(goal);need(proof?.schema==="ame-fol-v1"&&Array.isArray(proof.nodes),"bad proof");cap(proof.nodes.length<=2048,"proof budget");need(proof.root===proof.nodes.length-1&&proof.root>=0,"bad root");
   const known=[];
   for(let i=0;i<proof.nodes.length;i++){
    const n=proof.nodes[i];need(n&&typeof n.rule==="string"&&Array.isArray(n.parents),"bad node");cap(n.parents.length<=2,"parent count");need(Array.from(n.parents).every(p=>Number.isInteger(p)&&p>=0&&p<i),"non-topological dependency");
    const c=context(n.context),g=validate(n.goal),p=n.parents.map(j=>known[j]);need(same(c,n.context),"noncanonical context");
    const arity=k=>need(p.length===k,"bad arity"),match=(j,cc,gg)=>need(same(p[j].context,cc)&&same(p[j].goal,gg),"incorrect premise sequent");
    const principal=()=>{validate(n.principal);need(has(c,n.principal),"unlicensed principal");return n.principal};
    function fresh(){closedTerm(n.term);need(n.term[0]==="const"&&!constants([...c,g]).has(n.term[1]),"eigenconstant is not fresh");return n.term}
    switch(n.rule){
     case "assume":arity(0);need(has(c,g),"missing assumption");break;
     case "truth":arity(0);need(g[0]==="true","not truth");break;
     case "false_left":arity(0);need(has(c,F),"missing contradiction");break;
     case "eq_refl":arity(0);need(g[0]==="eq"&&same(g[1],g[2]),"not reflexive");break;
     case "and_right":arity(2);need(g[0]==="and","not conjunction");match(0,c,g[1]);match(1,c,g[2]);break;
     case "or_right":arity(1);need(g[0]==="or"&&[1,2].includes(n.side),"bad disjunction");match(0,c,g[n.side]);break;
     case "imp_right":arity(1);need(g[0]==="imp","not implication");match(0,extend(c,g[1]),g[2]);break;
     case "and_left":{arity(1);const a=principal();need(a[0]==="and","not conjunction");match(0,extend(extend(c,a[1]),a[2]),g);break}
     case "or_left":{arity(2);const a=principal();need(a[0]==="or","not disjunction");match(0,extend(c,a[1]),g);match(1,extend(c,a[2]),g);break}
     case "imp_left":{arity(2);const a=principal();need(a[0]==="imp","not implication");match(0,c,a[1]);match(1,extend(c,a[2]),g);break}
     case "forall_left":{arity(1);const a=principal();need(a[0]==="forall","not universal");match(0,extend(c,instantiate(a,n.term)),g);break}
     case "exists_right":arity(1);need(g[0]==="exists","not existential");match(0,c,instantiate(g,n.term));break;
     case "forall_right":arity(1);need(g[0]==="forall","not universal");match(0,c,instantiate(g,fresh()));break;
     case "exists_left":{arity(1);const a=principal();need(a[0]==="exists","not existential");match(0,extend(c,instantiate(a,fresh())),g);break}
     case "eq_left":{arity(1);const a=principal();need(a[0]==="eq"&&[1,2].includes(n.side),"not equality");validate(n.target);need(has(c,n.target),"missing substitution target");match(0,extend(c,replaceClosed(n.target,a[n.side],a[3-n.side])),g);break}
     case "classical":arity(1);match(0,extend(c,["imp",g,F]),F);break;
     default:need(false,"unknown rule");
    }known.push({context:c,goal:g});
   }
   const r=known[proof.root];need(same(r.context,ctx)&&same(r.goal,goal),"root sequent mismatch");return {status:"VALID"};
  }catch(e){return {status:e instanceof Exhausted?"INCONCLUSIVE":e instanceof Invalid?"INVALID":"INCONCLUSIVE",reason:e.message}}
 };
}
export const verifyFirstOrder=firstOrderVerifier(fol);
