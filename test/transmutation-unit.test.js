import test from "node:test";
import assert from "node:assert/strict";
import * as api from "../src/transmutation.js";
function unitTests(api,assert){
 const eq=(a,b,m)=>assert(JSON.stringify(a)===JSON.stringify(b),m);
 const term=(coefficient,powers=[])=>({coefficient,powers});
 const x=e=>[["x",e]],y=e=>[["y",e]];
 const g=ts=>api.geometryFromTerms(ts);
 eq(g([]).kind,"PLANE","plane");eq(g([term("5")]).kind,"EMPTY","empty");
 eq(g([term("2",x(1)),term("4",y(1)),term("-6")]).coefficients,["1","2","-3"],"line");
 eq(g([term("3",x(2)),term("3",y(2)),term("-12",x(1)),term("6",y(1)),term("-12")]).center,["2","-1"],"shifted circle");
 eq(g([term("3",x(2)),term("3",y(2)),term("-12",x(1)),term("6",y(1)),term("-12")]).radiusSquared,"9","radius");
 eq(g([term("1",x(2)),term("1",y(2)),term("1")]).kind,"EMPTY_CIRCLE","imaginary circle");
 eq(g([term("1",x(2)),term("1",y(2))]).kind,"POINT","point");
 eq(g([term("1",y(1)),term("-2",x(2)),term("4",x(1)),term("-3")]).vertex,["1","1"],"vertical parabola");
 eq(g([term("1",x(1)),term("-2",y(2)),term("4",y(1)),term("-3")]).vertex,["1","1"],"horizontal parabola");
 eq(g([term("1",x(2)),term("-1",y(2))]).kind,"UNSUPPORTED","hyperbola");
 eq(api.derivativeTerms([term("3/2",x(3)),term("5",y(2)),term("-4",x(1))],"x"),[term("9/2",x(2)),term("-4")],"partial derivative");
 eq(api.integralTerms([term("3/2",x(3)),term("5",y(2)),term("-4",x(1))],"x"),[term("3/8",x(4)),term("5",[["x",1],["y",2]]),term("-2",x(2))],"partial primitive");
 for(let h=-4;h<=4;h++)for(let k=-4;k<=4;k++)for(let r=0;r<=4;r++){
  const ts=[term("1",x(2)),term("1",y(2)),term(String(-2*h),x(1)),term(String(-2*k),y(1)),term(String(h*h+k*k-r*r))].filter(t=>t.coefficient!=="0");
  const out=g(ts);eq(out.center,[String(h),String(k)],"center grid");eq(out.radiusSquared,String(r*r),"radius grid");eq(out.kind,r?"CIRCLE":"POINT","kind grid");
 }
 let rejected=false;try{api.integralTerms([term("1",x(64))],"x")}catch(e){rejected=e instanceof api.TransformLimit}assert(rejected,"integral degree limit");
}
test("structured exact geometry and calculus",()=>unitTests(api,(ok,m)=>assert.ok(ok,m)));
