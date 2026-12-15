import {parse} from "./kernel.js";
export function exportFormalMultivariate(source){
 const ast=parse(source);if(ast.type!=="equality")throw Error("equality required");
 const variables=new Map();let work=0;
 function term(t){if(++work>512)throw Error("formal AST budget");
  switch(t.type){
   case "integer":return "(Lit "+BigInt(t.value).toString()+")";
   case "variable":if(!variables.has(t.name))variables.set(t.name,variables.size);return "(Var "+variables.get(t.name)+"%nat)";
   case "negate":return "(Neg "+term(t.arg)+")";
   case "binary":{if(t.op==="/")throw Error("integer polynomial reference kernel excludes division");const a=term(t.left),b=term(t.right);return t.op==="+"?"(Add "+a+" "+b+")":t.op==="-"?"(Add "+a+" (Neg "+b+"))":"(Mul "+a+" "+b+")"}
   case "power":{const a=term(t.base);let s="(Lit 1)";for(let i=0;i<t.exponent;i++){s="(Mul "+s+" "+a+")";if(s.length>16000)throw Error("formal expression budget")}return s}
   default:throw Error("invalid AST");
  }
 }
 const left=term(ast.left),right=term(ast.right);if(left.length+right.length>16000)throw Error("formal expression budget");
 return {schema:"ame-coq-multivariate-v1",status:"SOURCE_GENERATED_NOT_CHECKED",variables:Object.fromEntries(variables),left,right,coq:"From Coq Require Import ZArith.\nRequire Import Multivariate.\nOpen Scope Z_scope.\nTheorem generated_identity : forall v, denote "+left+" v = denote "+right+" v.\nProof. apply check_sound. vm_compute. reflexivity. Qed.\nPrint Assumptions generated_identity.\n"};
}
