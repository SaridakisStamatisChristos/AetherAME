import {writeFileSync} from "node:fs";
import {exportFormalRationalIdentity,exportFormalFirstOrder} from "../src/formal-extended.js";
const rational=["(x+y)^2=x^2+2*x*y+y^2","x/2+x/3=5*x/6","(x^2-1)/(x-1)=x+1","(x+y)/(x+y)=1","x/y+y/x=(x^2+y^2)/(x*y)","(x+y)*(x-y)=x^2-y^2"];
const fol=[
 {premises:[["forall",["pred","P",["bound",0]]]],goal:["pred","P",["const","a"]]},
 {premises:[["pred","P",["const","a"]]],goal:["exists",["pred","P",["bound",0]]]},
 {premises:[],goal:["forall",["imp",["pred","P",["bound",0]],["pred","P",["bound",0]]]]},
 {premises:[["eq",["const","a"],["const","b"]],["pred","P",["const","a"]]],goal:["pred","P",["const","b"]]}
];
let i=0,text="";for(const s of rational){text+=exportFormalRationalIdentity(s).coq.replaceAll("generated_rational","generated_rational_"+i++)+"\n";}
i=0;for(const f of fol){text+=exportFormalFirstOrder(f.premises,f.goal).coq.replaceAll("generated_first_order","generated_first_order_"+i++)+"\n";}
writeFileSync("formal/ExtendedFixtures.v",text);console.log("10 extended rational/logic theorems generated");
