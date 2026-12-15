import {parse} from "./kernel.js";
// Emit only validated constructors and decimal integer literals. Never interpolate
// user identifiers into Coq commands. This is a restricted integer polynomial bridge.
export function exportFormalIdentity(source,variable="x"){
 const ast=parse(source);if(ast.type!=="equality")throw Error("equality required");
 let count=0;
 function term(t){if(++count>2048)throw Error("formal expression budget");
  switch(t.type){
   case "integer":return "(Lit "+BigInt(t.value).toString()+")";
   case "variable":if(t.name!==variable)throw Error("only one variable supported");return "X";
   case "negate":return "(Neg "+term(t.arg)+")";
   case "binary":if(t.op==="/")throw Error("integer polynomial formal bridge does not accept division");return t.op==="+"?"(Add "+term(t.left)+" "+term(t.right)+")":t.op==="-"?"(Add "+term(t.left)+" (Neg "+term(t.right)+"))":"(Mul "+term(t.left)+" "+term(t.right)+")";
   case "power":{if(t.exponent===0){term(t.base);return "(Lit 1)"}const a=term(t.base);let s="(Lit 1)";for(let i=0;i<t.exponent;i++){s="(Mul "+s+" "+a+")";if(s.length>20000)throw Error("formal expression budget")}return s}
   default:throw Error("invalid AST");
  }
 }
 const left=term(ast.left),right=term(ast.right);if(left.length+right.length>20000)throw Error("formal expression budget");
 return {left,right,coq:"From Coq Require Import ZArith.\nRequire Import Polynomial.\nOpen Scope Z_scope.\nExample generated_identity : forall x, denote "+left+" x = denote "+right+" x.\nProof. apply check_sound. vm_compute. reflexivity. Qed.\nPrint Assumptions generated_identity.\n"};
}
