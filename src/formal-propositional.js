import {logic} from "./logic.js";
export function exportFormalPropositional(premises,goal){
 logic.sequent(premises,goal);const names=new Map();
 function walk(f){const [tag,a,b]=f;
  if(tag==="eq")throw Error("only pure propositional formulas supported");
  if(tag==="atom"){if(!names.has(a))names.set(a,names.size);return "(Atom "+names.get(a)+")"}
  if(tag==="true")return "Truth";if(tag==="false")return "Falsehood";
  if(tag==="not")return "(Not "+walk(a)+")";
  return "("+({and:"And",or:"Or",imp:"Imp"}[tag])+" "+walk(a)+" "+walk(b)+")";
 }
 const ps=premises.map(walk),g=walk(goal),n=names.size;if(n>10)throw Error("formal valuation budget");
 const list="["+ps.join(";")+"]";
 const theorem="Theorem generated_proposition : forall v, length v = "+n+" -> (forall f, In f "+list+" -> eval v f = true) -> eval v "+g+" = true.\nProof. apply check_sound. vm_compute. reflexivity. Qed.";
 return {schema:"ame-coq-propositional-source-v1",status:"SOURCE_GENERATED_NOT_CHECKED",atoms:Object.fromEntries(names),coq:"From Coq Require Import List Bool.\nImport ListNotations.\nRequire Import Propositional.\n"+theorem+"\nPrint Assumptions generated_proposition.\n",check:"check "+n+" "+list+" "+g};
}
