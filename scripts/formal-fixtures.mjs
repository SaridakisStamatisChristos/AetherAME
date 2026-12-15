import {writeFileSync} from "node:fs";
import assert from "node:assert/strict";
import {exportFormalIdentity} from "../src/formal-export.js";
import {analyze} from "../src/kernel.js";
let text="From Coq Require Import ZArith.\nRequire Import Polynomial.\nOpen Scope Z_scope.\n";
const cases=["(x+1)^2=x^2+2*x+1","(x-1)*(x+1)=x^2-1","x^0=1","-x^2=-(x*x)","(x+x)*(x-x)=0","x^2=x","2+2=5","(x+1)^3=x^3+3*x^2+3*x+1"];
for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){cases.push("(x+("+a+"))*(x+("+b+"))=x^2+("+ (a+b)+")*x+("+(a*b)+")");cases.push("(x+("+a+"))*(x+("+b+"))=x^2+("+ (a+b)+")*x+("+(a*b+1)+")")}
for(const [i,s] of cases.entries()){const {left,right}=exportFormalIdentity(s),valid=analyze(s).status==="IDENTITY";text+="Example fixture_"+i+" : check "+left+" "+right+" = "+valid+". Proof. vm_compute. reflexivity. Qed.\n";if(valid)text+="Theorem sound_"+i+" : forall x, denote "+left+" x = denote "+right+" x. Proof. apply check_sound. exact fixture_"+i+". Qed.\n";}
writeFileSync("formal/Fixtures.v",text);console.log(cases.length+" JS/Coq differential certificates generated");
