import {writeFileSync} from "node:fs";
import {exportFormalMultivariate} from "../src/formal-multivariate.js";
import {analyze} from "../src/kernel.js";
const cases=["(x+y)^2=x^2+2*x*y+y^2","x*y=y*x","x*y*z=z*y*x","(x+y)*(x-y)=x^2-y^2","(x+y+z)^2=x^2+y^2+z^2+2*x*y+2*y*z+2*x*z","x*y=x+y","x^2+y^2=(x+y)^2","(x+y)^0=1"];
for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){cases.push("(x+("+a+")*y)*(x+("+b+")*y)=x^2+("+ (a+b)+")*x*y+("+(a*b)+")*y^2");cases.push("(x+("+a+")*y)*(x+("+b+")*y)=x^2+("+ (a+b)+")*x*y+("+(a*b+1)+")*y^2")}
let text="From Coq Require Import ZArith.\nRequire Import Multivariate.\nOpen Scope Z_scope.\n";
for(const [i,s] of cases.entries()){const {left,right}=exportFormalMultivariate(s),valid=analyze(s).status==="IDENTITY";text+="Example fixture_multi_"+i+" : check "+left+" "+right+" = "+valid+". Proof. vm_compute. reflexivity. Qed.\n";if(valid)text+="Theorem sound_multi_"+i+" : forall v, denote "+left+" v = denote "+right+" v. Proof. apply check_sound. exact fixture_multi_"+i+". Qed.\n"}
writeFileSync("formal/MultivariateFixtures.v",text);console.log(cases.length+" multivariate JS/Coq differential certificates generated");
