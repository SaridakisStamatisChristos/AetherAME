import test from "node:test";
import assert from "node:assert/strict";
import * as api from "../src/algebra.js";
function directTests(api,assert){
 const eq=(x,y,label)=>assert(JSON.stringify(x)===JSON.stringify(y),label);
 eq(api.factorPolynomial(["-6","11","-6","1"]),{unit:"1",factors:[{root:"1",multiplicity:1},{root:"2",multiplicity:1},{root:"3",multiplicity:1}],residual:["1"],residualStatus:"UNIT"},"three rational roots");
 eq(api.factorPolynomial(["1","-2","1"]).factors,[{root:"1",multiplicity:2}],"repeated root");
 eq(api.factorPolynomial(["-1","2"]).factors,[{root:"1/2",multiplicity:1}],"fraction root");
 eq(api.factorPolynomial(["1","0","1"]).residualStatus,"IRREDUCIBLE_OVER_Q","quadratic irreducible");
 eq(api.factorPolynomial(["1","0","0","0","1"]).residualStatus,"NO_RATIONAL_ROOT","not claiming quartic irreducibility");
 eq(api.factorPolynomial(["100001","0","1"]).residualStatus,"SEARCH_LIMIT","bounded search");
 eq(api.factorPolynomial([]).residualStatus,"ZERO","zero");
 eq(api.factorPolynomial(["7"]).unit,"7","constant");
 eq(api.polynomialGcd(["-1","0","1"],["-1","1"]),["-1","1"],"gcd");
 eq(api.polynomialDivide(["-1","0","1"],["-1","1"]),{quotient:["1","1"],remainder:[]},"division");
 eq(api.polynomialDivide(["1","0","1"],["-1","1"]),{quotient:["1","1"],remainder:["2"]},"remainder");
 const u=api.solveLinear([["2","1"],["1","-1"]],["5","1"]);eq(u.status,"UNIQUE","unique");eq(u.particular,["2","1"],"solution");
 const v=api.solveLinear([["1","2","3"],["2","4","6"]],["1","2"]);eq(v.status,"INFINITE","infinite");eq(v.particular,["1","0","0"],"particular");eq(v.nullspace,[["-2","1","0"],["-3","0","1"]],"nullspace");
 eq(api.solveLinear([["1","1"],["2","2"]],["1","3"]).status,"INCONSISTENT","contradiction");
 eq(api.solveLinear([["0","1"],["1","0"]],["2","3"]).particular,["3","2"],"pivot swap");
 eq(api.solveLinear([["0","0"]],["0"]).nullspace,[["1","0"],["0","1"]],"zero matrix");
 eq(api.solveLinear([["1/2"]],["1/3"]).particular,["2/3"],"rational matrix");
 for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){
   const coefficients=[String(i*j),String(-i-j),"1"];
   const f=api.factorPolynomial(coefficients);
   eq(f.factors,i===j?[{root:String(i),multiplicity:2}]:[Math.min(i,j),Math.max(i,j)].map(x=>({root:String(x),multiplicity:1})),"factor grid "+i+","+j);
   const x=String(i),y=String(j);eq(api.solveLinear([["2","3"],["5","7"]],[String(2*i+3*j),String(5*i+7*j)]).particular,[x,y],"linear grid");
 }
 for(const fn of [()=>api.polynomialDivide(["1"],[]),()=>api.solveLinear([["1"],["1","2"]],["1","2"]),()=>api.factorPolynomial(["0.5"]),()=>api.solveLinear([["1"]],["1/0"])]){let caught=false;try{fn()}catch(e){caught=e instanceof api.AlgebraError||e instanceof api.AlgebraLimit}assert(caught,"reject invalid input")}
}
function expressionTests(api,assert){
 const eq=(x,y,m)=>assert(JSON.stringify(x)===JSON.stringify(y),m);
 const r=api.rationalExpression("(x^2-1)/(x-1)");
 eq(r,{status:"RATIONAL_FUNCTION",variable:"x",numerator:["1","1"],denominator:["1"],nonzero:[["-1","1"]]},"cancel without losing hole");
 eq(api.rationalExpression("1/(1/x)").nonzero,[["0","1"]],"nested division");
 eq(api.rationalExpression("(1/x)^0").nonzero,[["0","1"]],"zero power domain");
 eq(api.rationalExpression("1/(x-x)").status,"EMPTY_DOMAIN","identically zero divisor");
 eq(api.rationalExpression("0/(x-2)").nonzero,[["-2","1"]],"zero numerator domain");
 eq(api.inequality("(x^2-1)/(x-1)",">="),{status:"SOLVED",intervals:[{lower:"-1",upper:"1"},{lower:"1",upper:null}],points:["-1"]},"hole and closed root");
 eq(api.inequality("x^2-1","<"),{status:"SOLVED",intervals:[{lower:"-1",upper:"1"}],points:[]},"bounded interval");
 eq(api.inequality("1/x",">"),{status:"SOLVED",intervals:[{lower:"0",upper:null}],points:[]},"pole");
 eq(api.inequality("x^2+1",">"),{status:"SOLVED",intervals:[{lower:null,upper:null}],points:[]},"positive irreducible quadratic");
 eq(api.inequality("x^2-2",">").status,"UNSUPPORTED_ROOTS","irrational roots not guessed");
 eq(api.inequality("x-x","="),{status:"SOLVED",intervals:[{lower:null,upper:null}],points:[]},"identically zero");
 eq(api.inequality("x^2","="),{status:"SOLVED",intervals:[],points:["0"]},"isolated root");
 eq(api.inequality("1/(x-x)","!="),{status:"SOLVED",intervals:[],points:[]},"empty domain");
 let caught=false;try{api.rationalExpression("x+y")}catch(e){caught=e instanceof api.AlgebraError}assert(caught,"reject extra variable");
}
test("exact polynomial and linear algebra",()=>directTests(api,(ok,m)=>assert.ok(ok,m)));
test("rational domain obligations and sign charts",()=>expressionTests(api,(ok,m)=>assert.ok(ok,m)));
