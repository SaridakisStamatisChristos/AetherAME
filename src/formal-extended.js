import {parse} from "./kernel.js";
import {fol} from "./first-order-core.js";
function formalExports(parse,fol){
 function exportFormalRationalIdentity(source){
  const tree=parse(source);if(tree.type!=="equality")throw Error("equality required");
  const variables=new Map(),conditions=new Set();let nodes=0;
  function walk(t){
   if(++nodes>512)throw Error("formal AST budget");
   switch(t.type){
    case "integer":return BigInt(t.value).toString();
    case "variable":if(!variables.has(t.name))variables.set(t.name,"v"+variables.size);return variables.get(t.name);
    case "negate":return "(-("+walk(t.arg)+"))";
    case "power":{const a=walk(t.base);return "("+a+" ^ "+t.exponent+")"}
    case "binary":{const a=walk(t.left),b=walk(t.right);if(t.op==="/")conditions.add(b);return "("+a+" "+t.op+" "+b+")"}
    default:throw Error("unsupported AST");
   }
  }
  const left=walk(tree.left),right=walk(tree.right),guards=[...conditions];
  const binders=variables.size?"forall ("+[...variables.values()].join(" ")+" : Q), ":"";
  const assumptions=guards.map((g,i)=>"~ ("+g+" == 0) -> ").join("");
  const names=[...variables.values(),...guards.map((_,i)=>"H"+i)];
  const intros=names.length?"intros "+names.join(" ")+". ":"";
  // A generated theorem is accepted only when Coq itself checks all obligations.
  // Normalizing a guard with ring is safe; this tactic never admits subgoals.
  const tactic=guards.length?"field; repeat split; try assumption; try discriminate; try (intro K; match goal with H : ~ (?a == 0) |- False => apply H; setoid_replace a with 0; [reflexivity | try ring; try assumption] end).":"ring.";
  const coq="From Coq Require Import QArith Qring Qfield.\\nOpen Scope Q_scope.\\nTheorem generated_rational : "+binders+assumptions+left+" == "+right+".\\nProof. "+intros+tactic+" Qed.\\nPrint Assumptions generated_rational.\\n";
  if(coq.length>16000)throw Error("formal source budget");
  return {schema:"ame-coq-rational-source-v1",status:"SOURCE_GENERATED_NOT_CHECKED",variables:Object.fromEntries(variables),nonzeroGuards:guards,coq:coq.replaceAll("\\n","\n")};
 }
 function exportFormalFirstOrder(premises,goal){
  const c=fol.context(premises);fol.validate(goal);const constants=new Map(),predicates=new Map(),functions=new Map();
  function symbol(map,key,prefix,arity=0){if(!map.has(key))map.set(key,{name:prefix+map.size,arity});return map.get(key).name}
  function term(t,depth){if(t[0]==="bound")return "b"+(depth-1-t[1]);if(t[0]==="const")return symbol(constants,t[1],"c");
   const args=t.slice(2).map(x=>term(x,depth));return "("+symbol(functions,JSON.stringify([t[1],args.length]),"f",args.length)+" "+args.join(" ")+")"}
  function formula(t,d=0){
   const [tag,a,b]=t;
   if(tag==="true")return "True";if(tag==="false")return "False";
   if(tag==="pred"){const args=t.slice(2).map(t=>term(t,d)),p=symbol(predicates,JSON.stringify([a,args.length]),"p",args.length);return args.length?"("+p+" "+args.join(" ")+")":p}
   if(tag==="eq")return "("+term(a,d)+" = "+term(b,d)+")";
   if(tag==="forall"||tag==="exists")return "("+tag+" (b"+d+" : D), "+formula(a,d+1)+")";
   return "("+formula(a,d)+" "+({and:"/\\",or:"\\/",imp:"->"}[tag])+" "+formula(b,d)+")";
  }
  const fs=c.map(f=>formula(f)),g=formula(goal);
  const binders=["(D : Type)","(inhabitant : D)",...[...constants.values()].map(x=>"("+x.name+" : D)"),...[...functions.values()].map(x=>"("+x.name+" : "+Array(x.arity+1).fill("D").join(" -> ")+")"),...[...predicates.values()].map(x=>"("+x.name+" : "+Array(x.arity).fill("D").concat("Prop").join(" -> ")+")")];
  const statement="forall "+binders.join(" ")+", "+[...fs,g].join(" -> ");
  const coq="From Coq Require Import Classical.\\nTheorem generated_first_order : "+statement+".\\nProof. intros; try subst; firstorder congruence. Qed.\\nPrint Assumptions generated_first_order.\\n";
  if(coq.length>32000)throw Error("formal source budget");
  return {schema:"ame-coq-fol-source-v1",status:"SOURCE_GENERATED_NOT_CHECKED",coq:coq.replaceAll("\\n","\n"),symbols:{constants:Object.fromEntries(constants),functions:Object.fromEntries(functions),predicates:Object.fromEntries(predicates)}};
 }
 return {exportFormalRationalIdentity,exportFormalFirstOrder};
}
export const {exportFormalRationalIdentity,exportFormalFirstOrder}=formalExports(parse,fol);
