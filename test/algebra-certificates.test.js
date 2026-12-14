import test from "node:test";
import assert from "node:assert/strict";
import {analyze} from "../src/kernel.js";
import {check} from "../src/checker.js";
import {factorPolynomial,solveLinear,polynomialDivide,polynomialGcd} from "../src/algebra.js";

const scalar=x=>"("+x+")";
const polynomial=p=>p.length?p.map((c,i)=>scalar(c)+"*x^"+i).join("+"):"0";
function identity(s){const cert=analyze(s);assert.equal(cert.status,"IDENTITY",s);assert.equal(check(s,cert).status,"VALID",s)}
function reconstruct(p){
 const f=factorPolynomial(p);
 const factors=f.factors.map(v=>"(x-"+scalar(v.root)+")^"+v.multiplicity);
 identity(polynomial(p)+"="+scalar(f.unit)+"*("+polynomial(f.residual)+")"+factors.map(s=>"*"+s).join(""));
}
test("factorization and polynomial division reconstruct via both Campaign A engines",()=>{
 for(let a=-4;a<=4;a++)for(let b=-4;b<=4;b++){
  const p=[String(2*a*b),String(-2*a-2*b),"2"];reconstruct(p);
  const divisor=[String(-a),"1"],d=polynomialDivide(p,divisor);
  identity(polynomial(p)+"=("+polynomial(divisor)+")*("+polynomial(d.quotient)+")+"("+polynomial(d.remainder)+")");
  assert.deepEqual(d.remainder,[]);
  const g=polynomialGcd(p,divisor);assert.deepEqual(g,divisor);
 }
 for(const p of [[],["7"],["1","0","1"],["-1","2"],["1","0","0","0","1"],["100001","0","1"],["0","0","-3","6"]])reconstruct(p);
});
function dot(a,b){return a.map((v,i)=>scalar(v)+"*"+scalar(b[i])).join("+")||"0"}
function verifySystem(A,b){
 const s=solveLinear(A,b),{rref,rowTransform,pivots}=s.certificate;
 const cols=A[0].length,aug=A.map((row,i)=>[...row,b[i]]);
 // Compare each row operation result with the exact original augmented system.
 for(let i=0;i<A.length;i++)for(let j=0;j<=cols;j++)identity(dot(rowTransform[i],aug.map(row=>row[j]))+"="+scalar(rref[i][j]));
 // Check E is invertible independently for these small (1–3 row) cases using
 // explicit determinant expansion and the primary exact identity engine.
 function determinant(M){if(M.length===1)return scalar(M[0][0]);return "("+M[0].map((c,j)=>(j%2?"-":"+")+scalar(c)+"*"+determinant(M.slice(1).map(row=>row.filter((_,k)=>k!==j)))).join("")+")"}
 const det=determinant(rowTransform)+"=0",cert=analyze(det);
 assert.equal(cert.status,"NON_IDENTITY");assert.equal(check(det,cert).status,"VALID");
 for(let i=0;i<pivots.length;i++){
  const p=pivots[i];for(let j=0;j<A.length;j++)assert.equal(rref[j][p],i===j?"1":"0");
  assert.ok(rref[i].slice(0,p).every(v=>v==="0"));
  if(i)assert.ok(p>pivots[i-1]);
 }
 if(s.status==="INCONSISTENT"){
  assert.ok(rref[s.contradictionRow].slice(0,cols).every(x=>x==="0"));
  assert.notEqual(rref[s.contradictionRow][cols],"0");return;
 }
 for(let i=pivots.length;i<A.length;i++)assert.ok(rref[i].every(x=>x==="0"));
 for(let i=0;i<A.length;i++){
  identity(dot(A[i],s.particular)+"="+scalar(b[i]));
  for(const v of s.nullspace)identity(dot(A[i],v)+"=0");
 }
 assert.equal(s.nullspace.length,cols-pivots.length);
 assert.equal(s.status,pivots.length===cols?"UNIQUE":"INFINITE");
 for(let i=0;i<s.free.length;i++)for(let j=0;j<s.free.length;j++)assert.equal(s.nullspace[i][s.free[j]],i===j?"1":"0");
}
test("linear certificates checked against independent exact arithmetic",()=>{
 for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++)verifySystem([["2","3"],["5","7"]],[String(2*a+3*b),String(5*a+7*b)]);
 verifySystem([["1","2","3"],["2","4","6"]],["1","2"]);
 verifySystem([["1","1"],["2","2"]],["1","3"]);
 verifySystem([["0","1"],["1","0"]],["2","3"]);
 verifySystem([["0","0"]],["0"]);
 verifySystem([["1/2"]],["1/3"]);
 verifySystem([["1","1"],["1","-1"],["2","0"]],["3","1","4"]);
 verifySystem([["1","1"],["1","-1"],["2","0"]],["3","1","5"]);
});
