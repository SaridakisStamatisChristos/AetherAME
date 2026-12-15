import {fol} from "./first-order-core.js";
import {decideUniversalFragment,verifyUniversalDecision} from "./universal-decision.js";
import {verifyFiniteCountermodel} from "./finite-model.js";
function eprDecision(C,decide,verifyUniversal,verifyModel){
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),scope="FUNCTION_FREE_PRENEX_EXISTS_FORALL_SATISFIABILITY";
 function prepare(premises,goal){
  const c=C.context(premises);C.validate(goal);
  const names=C.constants([...c,goal]),originalNames=new Set(names),witnesses=[];
  function fresh(){let i=witnesses.length,n;do{n="epr_w"+i++}while(names.has(n));names.add(n);witnesses.push(n);return ["const",n]}
  function convert(f,negate){
   const dual=t=>negate?(t==="forall"?"exists":"forall"):t;
   // Existentials preceding universals can be replaced by fresh constants.
   while(["exists","forall"].includes(f[0])&&dual(f[0])==="exists")f=C.instantiate(f,fresh());
   let n=0;while(["exists","forall"].includes(f[0])&&dual(f[0])==="forall"){f=f[1];n++}
   function term(t){if(t[0]!=="const"&&t[0]!=="bound")throw Error("function symbols outside EPR")}
   function matrix(x){const [t,a,b]=x;if(t==="pred"){x.slice(2).forEach(term);return}if(t==="eq"){term(a);term(b);return}if(t==="true"||t==="false")return;if(["and","or","imp"].includes(t)){matrix(a);matrix(b);return}throw Error("not an existential-universal prenex satisfiability formula")}
   matrix(f);if(negate)f=["imp",f,["false"]];while(n--)f=["forall",f];return C.validate(f);
  }
  const transformed=C.context([...c.map(x=>convert(x,false)),convert(goal,true)]);
  return {transformed,witnesses,originalNames};
 }
 function verifyEPR(premises,goal,r,options={}){
  try{
   if(r.status==="REFUTED")return verifyModel(premises,goal,r.model);
   const p=prepare(premises,goal);
   if(r.schema!=="ame-epr-decision-v1"||r.status!=="ENTAILED"||r.scope!==scope||!same(r.witnesses,p.witnesses)||!same(r.transformed,p.transformed))return {status:"INVALID"};
   return verifyUniversal(p.transformed,["false"],r.certificate,options);
  }catch(e){return {status:"INCONCLUSIVE",reason:e.message}}
 }
 function decideEPR(premises,goal,options={}){
  try{
   const p=prepare(premises,goal),r=decide(p.transformed,["false"],options);
   if(r.status==="REFUTED"){const model=JSON.parse(JSON.stringify(r.model));for(const n of Object.keys(model.constants))if(!p.originalNames.has(n))delete model.constants[n];
    const v=verifyModel(premises,goal,model);return v.status==="VALID"?{status:"REFUTED",model,scope,witnesses:p.witnesses}:{status:"INCONCLUSIVE",reason:"original model verification "+v.status}}
   if(r.status!=="ENTAILED")return {status:"INCONCLUSIVE",reason:r.reason??"incomplete EPR decision"};
   const record={schema:"ame-epr-decision-v1",status:"ENTAILED",scope,witnesses:p.witnesses,transformed:p.transformed,certificate:r};
   const v=verifyEPR(premises,goal,record,options);return v.status==="VALID"?record:{status:"INCONCLUSIVE",reason:v.reason??v.status};
  }catch(e){return {status:"INCONCLUSIVE",reason:e.message}}
 }
 return {decideEPR,verifyEPR};
}
export const {decideEPR,verifyEPR}=eprDecision(fol,decideUniversalFragment,verifyUniversalDecision,verifyFiniteCountermodel);
