import {writeFileSync} from "node:fs";
import {exportFormalPropositional} from "../src/formal-propositional.js";
const a=["atom","a"],b=["atom","b"],n=x=>["not",x],imp=(x,y)=>["imp",x,y];
const cases=[[[a,imp(a,b)],b,true],[[],["or",a,n(a)],true],[[a],b,false],[[],imp(["and",a,b],a),true],[[],["and",a,n(a)],false],[[],imp(imp(imp(a,b),a),a),true]];
let text="From Coq Require Import List Bool.\nImport ListNotations.\nRequire Import Propositional.\n";
for(const [i,[p,g,expected]] of cases.entries()){const r=exportFormalPropositional(p,g);text+="Example fixture_prop_"+i+" : "+r.check+" = "+expected+". Proof. vm_compute. reflexivity. Qed.\n";if(expected)text+=r.coq.split("\n").filter(l=>l.startsWith("Theorem")||l.startsWith("Proof.")||l.startsWith("Print Assumptions")).join("\n").replaceAll("generated_proposition","generated_proposition_"+i)+"\n"}
writeFileSync("formal/PropositionalFixtures.v",text);console.log("6 propositional reference fixtures generated");
