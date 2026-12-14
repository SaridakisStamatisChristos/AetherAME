import {fol} from "./first-order-core.js";
function finiteModels(C){
 const {validate,context}=C;
 const key=(name,arity)=>JSON.stringify([name,arity]);
 function signature(fs){
  const c=new Set(),p=new Map(),f=new Map();
  function term(t){if(t[0]==="const")c.add(t[1]);if(t[0]==="fn"){f.set(key(t[1],t.length-2),t.length-2);t.slice(2).forEach(term)}}
  function walk(t){switch(t[0]){case "pred":p.set(key(t[1],t.length-2),t.length-2);t.slice(2).forEach(term);break;case "eq":term(t[1]);term(t[2]);break;case "forall":case "exists":walk(t[1]);break;case "and":case "or":case "imp":walk(t[1]);walk(t[2]);break}}
  fs.forEach(walk);return {constants:[...c].sort(),predicates:[...p].sort(),functions:[...f].sort()};
 }
 function layout(s,n){
  const entries=[];for(const c of s.constants)entries.push({kind:"constants",key:c,size:1,base:n});
  for(const [k,a] of s.predicates)entries.push({kind:"predicates",key:k,size:n**a,base:2});
  for(const [k,a] of s.functions)entries.push({kind:"functions",key:k,size:n**a,base:n});
  if(entries.reduce((a,e)=>a+e.size,0)>512)throw Error("model table budget");return entries;
 }
 function evaluator(n,m,tick){
  const idx=vs=>vs.reduce((a,b)=>a*n+b,0);
  function term(t,e){tick();switch(t[0]){case "bound":return e[t[1]];case "const":return m.constants[t[1]][0];case "fn":return m.functions[key(t[1],t.length-2)][idx(t.slice(2).map(x=>term(x,e)))];default:throw Error("term")}}
  function evalF(t,e=[]){tick();switch(t[0]){case "true":return true;case "false":return false;case "pred":return m.predicates[key(t[1],t.length-2)][idx(t.slice(2).map(x=>term(x,e)))]===1;case "eq":return term(t[1],e)===term(t[2],e);case "and":return evalF(t[1],e)&&evalF(t[2],e);case "or":return evalF(t[1],e)||evalF(t[2],e);case "imp":return !evalF(t[1],e)||evalF(t[2],e);case "forall":for(let i=0;i<n;i++)if(!evalF(t[1],[i,...e]))return false;return true;case "exists":for(let i=0;i<n;i++)if(evalF(t[1],[i,...e]))return true;return false;default:throw Error("formula")}}
  return evalF;
 }
 function verifyFiniteCountermodel(premises,goal,model){
  try{const c=context(premises);validate(goal);const n=model.size;if(model.schema!=="ame-finite-model-v1"||!Number.isInteger(n)||n<1||n>4)return {status:"INVALID"};
   const entries=layout(signature([...c,goal]),n);
   for(const kind of ["constants","predicates","functions"]){const table=model[kind];if(!table||Array.isArray(table)||Object.keys(table).length!==entries.filter(x=>x.kind===kind).length)return {status:"INVALID"}}
   for(const e of entries){const t=model[e.kind][e.key];if(!Array.isArray(t)||t.length!==e.size||!Array.from(t).every(v=>Number.isInteger(v)&&v>=0&&v<e.base))return {status:"INVALID"}}
   let work=0;const ev=evaluator(n,model,()=>{if(++work>2000000)throw Error("evaluation budget")});
   return {status:c.every(x=>ev(x))&&!ev(goal)?"VALID":"INVALID"};
  }catch(e){return {status:"INCONCLUSIVE",reason:e.message}}
 }
 function findFiniteCountermodel(premises,goal,{maxDomain=3,maxModels=20000,maxWork=2000000}={}){
  try{const c=context(premises);validate(goal);if(!Number.isInteger(maxDomain)||maxDomain<1||maxDomain>4||!Number.isInteger(maxModels)||maxModels<1||maxModels>100000||!Number.isInteger(maxWork)||maxWork<1||maxWork>10000000)throw Error("invalid search budget");
   const s=signature([...c,goal]);let tested=0,work=0,completeThrough=0;
   for(let n=1;n<=maxDomain;n++){
    const entries=layout(s,n),model={schema:"ame-finite-model-v1",size:n,constants:Object.create(null),predicates:Object.create(null),functions:Object.create(null)},cells=[];
    for(const e of entries){const a=Array(e.size).fill(0);model[e.kind][e.key]=a;for(let i=0;i<a.length;i++)cells.push({a,i,base:e.base})}
    const ev=evaluator(n,model,()=>{if(++work>maxWork)throw Error("model work budget")});
    while(true){
     if(tested>=maxModels)return {status:"INCONCLUSIVE",tested,completeThrough,reason:"model count budget"};
     tested++;
     if(c.every(x=>ev(x))&&!ev(goal)){const witness=JSON.parse(JSON.stringify(model));if(verifyFiniteCountermodel(premises,goal,witness).status!=="VALID")throw Error("countermodel verification failed");return {status:"REFUTED",model:witness,tested,completeThrough}}
     let i=0;for(;i<cells.length;i++){const {a,i:j,base}=cells[i];if(++a[j]<base)break;a[j]=0}if(i===cells.length)break;
    }completeThrough=n;
   }
   return {status:"INCONCLUSIVE",tested,completeThrough,reason:"no finite countermodel within bound"};
  }catch(e){return {status:"INCONCLUSIVE",reason:e.message}}
 }
 return {findFiniteCountermodel,verifyFiniteCountermodel};
}
export const {findFiniteCountermodel,verifyFiniteCountermodel}=finiteModels(fol);
