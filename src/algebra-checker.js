import {exactToolkit} from "./exact-tools.js";
function algebraChecks(make){
 function guarded(fn){try{return {status:fn()?"VALID":"INVALID"}}catch(e){return {status:e.name==="BudgetError"?"INCONCLUSIVE":"INVALID",reason:e.message}}}
 function verifyLinear(A,b,result){
 return guarded(()=>{
 const k=make(),{need,read,eq,Z,O,add,sub,mul,div}=k;
 need(Array.isArray(A)&&A.length>0&&A.length<=32&&Array.isArray(b)&&b.length===A.length,"invalid matrix");
 const m=A.length,n=A[0].length;need(n>0&&n<=32,"invalid dimensions");
 const mat=(a,r,c)=>{need(Array.isArray(a)&&a.length===r&&a.every(x=>Array.isArray(x)&&x.length===c),"matrix shape");return Array.from(a,x=>Array.from(x,read))};
 const a=mat(A,m,n),bb=Array.from(b,read),aug=a.map((r,i)=>[...r,bb[i]]);
 const {certificate:s}=result,E=mat(s.rowTransform,m,m),R=mat(s.rref,m,n+1);
 function dot(x,y){return x.reduce((acc,v,i)=>add(acc,mul(v,y[i])),Z)}
 for(let i=0;i<m;i++)for(let j=0;j<=n;j++)need(eq(dot(E[i],aug.map(r=>r[j])),R[i][j]),"row transform mismatch");
 // Independent forward elimination establishes invertibility without replaying RREF.
 const W=E.map(r=>r.slice());for(let j=0;j<m;j++){let i=j;while(i<m&&!W[i][j][0])i++;need(i<m,"singular row transform");[W[i],W[j]]=[W[j],W[i]];for(let h=j+1;h<m;h++){const c=div(W[h][j],W[j][j]);for(let l=j;l<m;l++)W[h][l]=sub(W[h][l],mul(c,W[j][l]))}}
 const pivots=[];let exhausted=false;
 for(let i=0;i<m;i++){const j=R[i].slice(0,n).findIndex(v=>v[0]!==0n);if(j<0){exhausted=true;continue}need(!exhausted&&(!pivots.length||j>pivots.at(-1)),"not echelon");pivots.push(j);for(let h=0;h<m;h++)need(eq(R[h][j],h===i?O:Z),"not reduced");}
 need(JSON.stringify(pivots)===JSON.stringify(s.pivots),"pivot mismatch");
 const bad=R.findIndex(r=>r.slice(0,n).every(x=>!x[0])&&r[n][0]);
 if(bad>=0)return result.status==="INCONSISTENT"&&Number.isInteger(result.contradictionRow)&&result.contradictionRow>=0&&result.contradictionRow<m&&R[result.contradictionRow].slice(0,n).every(x=>!x[0])&&R[result.contradictionRow][n][0]!==0n;
 const free=Array.from({length:n},(_,i)=>i).filter(i=>!pivots.includes(i));
 need(result.status===(free.length?"INFINITE":"UNIQUE")&&JSON.stringify(free)===JSON.stringify(result.free),"solution kind");
 const p=mat([result.particular],1,n)[0],basis=mat(result.nullspace,free.length,n);
 for(let i=0;i<m;i++){need(eq(dot(a[i],p),bb[i]),"bad particular");for(const v of basis)need(eq(dot(a[i],v),Z),"bad null vector")}
 for(let i=0;i<free.length;i++)for(let j=0;j<free.length;j++)need(eq(basis[i][free[j]],i===j?O:Z),"bad free coordinate basis");
 return true;
 });
 }
 function verifyFactorization(coefficients,result){
 return guarded(()=>{
 const k=make(),{need,poly,read,pMul,pPow,pScale,pEq,O,Z,neg,value,fmt}=k;
 const p=poly(coefficients),res=poly(result.residual),unit=read(result.unit);
 need(Array.isArray(result.factors)&&result.factors.length<=128,"factor shape");
 if(!p.length)return !unit[0]&&!res.length&&!result.factors.length&&result.residualStatus==="ZERO";
 need(unit[0]&&res.length&&k.eq(res.at(-1),O),"noncanonical unit/residual");
 let product=pScale(res,unit);const seen=new Set();
 for(const f of result.factors){const root=read(f.root),key=fmt(root);need(!seen.has(key)&&Number.isInteger(f.multiplicity)&&f.multiplicity>0&&f.multiplicity<=128,"bad factor");seen.add(key);need(value(res,root)[0]!==0n,"factor multiplicity incomplete");product=pMul(product,pPow([neg(root),O],f.multiplicity))}
 need(pEq(p,product),"factor reconstruction");
 if(res.length===1)return result.residualStatus==="UNIT";
 if(result.residualStatus==="SEARCH_LIMIT")return true; // no irreducibility claim
 // Independently enumerate rational roots of the primitive integer residual.
 need(["IRREDUCIBLE_OVER_Q","NO_RATIONAL_ROOT"].includes(result.residualStatus),"unknown residual status");
 let den=1n;for(const c of res)den*=c[1];const ints=res.map(c=>c[0]*(den/c[1]));
 function gcd(a,b){a=a<0n?-a:a;b=b<0n?-b:b;while(b)[a,b]=[b,a%b];return a}
 const content=ints.reduce(gcd,0n),primitive=ints.map(c=>c/content);
 function divisors(x){x=x<0n?-x:x;if(x>100000n)throw new k.BudgetError("rational root enumeration budget");const ds=[];for(let i=1n;i*i<=x;i++){k.tick();if(x%i===0n){ds.push(i);if(i*i!==x)ds.push(x/i)}}return ds}
 need(primitive[0]!==0n,"missed zero root");
 for(const n of divisors(primitive[0]))for(const d of divisors(primitive.at(-1)))for(const s of [-1n,1n])need(value(res,k.q(s*n,d))[0]!==0n,"missed rational root");
 return result.residualStatus===(res.length<=4?"IRREDUCIBLE_OVER_Q":"NO_RATIONAL_ROOT")&&res.length>=3;
 });
 }
 function verifyDivision(a,b,r){return guarded(()=>{const k=make(),p=k.poly(a),d=k.poly(b),q=k.poly(r.quotient),rem=k.poly(r.remainder);return d.length>0&&rem.length<d.length&&k.pEq(p,k.pAdd(k.pMul(d,q),rem))})}
 function verifyGcd(a,b,g){return guarded(()=>{const k=make(),p=k.poly(a),r=k.poly(b),d=k.poly(g);if(!d.length)return !p.length&&!r.length;return k.eq(d.at(-1),k.O)&&k.pEq(k.pGcd(p,r),d)})}
 return {verifyLinear,verifyFactorization,verifyDivision,verifyGcd};
}
export const {verifyLinear,verifyFactorization,verifyDivision,verifyGcd}=algebraChecks(exactToolkit);
