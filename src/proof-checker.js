import {logic} from "./logic.js";
import {check} from "./checker.js";
function createVerifier(L,checkMath){
 const {LIMIT,LogicLimit,require,cap,key,same,validate,sequent,atomKeys,tickBudget}=L;
 function evaluate(f,values,tick){
  tick();switch(f[0]){
   case "atom":case "eq":return values.get(key(f));
   case "true":return true;case "false":return false;
   case "not":return !evaluate(f[1],values,tick);
   case "and":return evaluate(f[1],values,tick)&&evaluate(f[2],values,tick);
   case "or":return evaluate(f[1],values,tick)||evaluate(f[2],values,tick);
   case "imp":return !evaluate(f[1],values,tick)||evaluate(f[2],values,tick);
   default:throw Error("unreachable");
  }
 }
 function verifyProof(premises,goal,proof){
  try{
   sequent(premises,goal);const tick=tickBudget();
   require(proof&&proof.schema==="ame-proof-v1"&&Array.isArray(proof.nodes),"invalid proof");
   cap(proof.nodes.length<=LIMIT.proofNodes,"proof budget");
   require(Number.isInteger(proof.root)&&proof.root===proof.nodes.length-1&&proof.root>=0,"invalid root");
   const derived=[];
   for(let i=0;i<proof.nodes.length;i++){
    tick();const n=proof.nodes[i];require(n&&typeof n==="object"&&!Array.isArray(n)&&typeof n.rule==="string"&&Array.isArray(n.parents),"invalid node");
    validate(n.formula);cap(n.parents.length<=LIMIT.assumptions,"parent budget");
    require(n.parents.every(p=>Number.isInteger(p)&&p>=0&&p<i),"non-topological dependency");
    const p=n.parents.map(j=>derived[j]),f=n.formula,arity=k=>require(p.length===k,"incorrect arity");
    switch(n.rule){
     case "assumption":arity(0);require(Number.isInteger(n.index)&&n.index>=0&&n.index<premises.length&&same(f,premises[n.index]),"unlicensed assumption");break;
     case "true":arity(0);require(f[0]==="true","invalid truth introduction");break;
     case "and_intro":arity(2);require(f[0]==="and"&&same(f[1],p[0])&&same(f[2],p[1]),"invalid conjunction");break;
     case "and_left":case "and_right":arity(1);require(p[0][0]==="and"&&same(f,p[0][n.rule==="and_left"?1:2]),"invalid conjunction elimination");break;
     case "or_left":case "or_right":arity(1);require(f[0]==="or"&&same(p[0],f[n.rule==="or_left"?1:2]),"invalid disjunction");break;
     case "mp":arity(2);require(p[0][0]==="imp"&&same(p[0][1],p[1])&&same(p[0][2],f),"invalid modus ponens");break;
     case "contradiction":arity(2);require(f[0]==="false"&&p[1][0]==="not"&&same(p[0],p[1][1]),"invalid contradiction");break;
     case "ex_falso":arity(1);require(p[0][0]==="false","invalid explosion");break;
     case "double_negation":arity(1);require(p[0][0]==="not"&&p[0][1][0]==="not"&&same(f,p[0][1][1]),"invalid double negation");break;
     case "polynomial":arity(0);require(f[0]==="eq"&&n.certificate?.status==="IDENTITY","not an identity certificate");{const checked=checkMath(f[1],n.certificate);if(checked.status==="INCONCLUSIVE")throw new LogicLimit("polynomial checker inconclusive");require(checked.status==="VALID","invalid polynomial certificate")}break;
     case "cases":{
      const atoms=atomKeys([...p,f]),size=2**atoms.length;
      require(Array.isArray(n.rows)&&n.rows.length===size,"incomplete case coverage");
      for(let mask=0;mask<size;mask++){
       tick();const values=new Map(atoms.map((x,j)=>[x,Boolean(mask&(1<<j))]));const selector=n.rows[mask];
       require(Number.isInteger(selector)&&selector>=-1&&selector<p.length,"invalid case selector");
       require(selector===-1?evaluate(f,values,tick):!evaluate(p[selector],values,tick),"unclosed case");
      }
      break;
     }
     default:require(false,"unknown inference rule");
    }
    derived.push(f);
   }
   require(same(derived[proof.root],goal),"wrong conclusion");return {status:"VALID"};
  }catch(e){if(e instanceof LogicLimit)return {status:"INCONCLUSIVE",reason:e.message};if(e instanceof L.LogicError)return {status:"INVALID",reason:e.message};return {status:"INCONCLUSIVE",reason:"unexpected verifier failure"}}
 }
 return {verifyProof};
}
export const {verifyProof}=createVerifier(logic,check);
