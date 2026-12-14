import test from "node:test";
import assert from "node:assert/strict";
import {classifyConic,verifyConic} from "../src/conics.js";
import {verifyCalculus} from "../src/calculus-checker.js";
import {calculus,definiteIntegral} from "../src/transmutation.js";
test("general real conics, rotated and degenerate, with exact affine maps and radical parameterization",()=>{
 const cases=[["x^2+2*y^2=1","ELLIPSE"],["x^2+y^2=2","ELLIPSE"],["x^2+x*y+y^2=1","ELLIPSE"],["x*y=1","HYPERBOLA"],["x^2-y^2=1","HYPERBOLA"],["x^2-y^2=0","INTERSECTING_LINES"],["(x+y)^2=4","PARALLEL_LINES"],["(x+y)^2=0","DOUBLE_LINE"],["(x+y)^2=-1","EMPTY"],["(x+y)^2=x-y","PARABOLA"],["x^2+y^2=0","POINT"],["x^2+y^2=-1","EMPTY"],["x=1","LINE"],["2*x+y=3","LINE"],["0=0","PLANE"],["1=0","EMPTY"]];
 for(const [s,k] of cases){const r=classifyConic(s);assert.equal(r.kind,k,s);assert.equal(verifyConic(s,r).status,"VALID",s+" "+JSON.stringify(r))}
 const s="x^2+x*y+y^2=1",r=classifyConic(s),bad=structuredClone(r);bad.affine.basis=[["0","0"],["0","0"]];assert.equal(verifyConic(s,bad).status,"INVALID");const p=structuredClone(r);p.parameterization.excluded=[];assert.equal(verifyConic(s,p).status,"INVALID");
});
test("independent calculus certificate checks",()=>{for(const s of ["x^3+2*x-5","(x+y)^3","0","7","x*y^2+3*x^2/7"]){for(const op of ["derivative","integral"]){const r=calculus(s,"x",op);assert.equal(verifyCalculus(s,r).status,"VALID",s)}}const r=definiteIntegral("x^2","0","3");assert.equal(verifyCalculus("x^2",r).status,"VALID");assert.equal(verifyCalculus("x^2",{...r,value:"10"}).status,"INVALID");const d=calculus("x^2","x","derivative");assert.equal(verifyCalculus("x^2",{...d,expression:"2*x+1"}).status,"INVALID")});
