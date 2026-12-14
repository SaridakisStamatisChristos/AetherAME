import {parse} from "./kernel.js";
function createAlgebra(parse){
  const LIMIT=Object.freeze({degree:64,bits:4096,dimension:32,divisor:100000,work:2000000});
  class AlgebraError extends Error{constructor(message){super(message);this.name="AlgebraError"}}
  class AlgebraLimit extends Error{constructor(message){super(message);this.name="AlgebraLimit"}}
  function require(ok,m){if(!ok)throw new AlgebraError(m)}
  function cap(ok,m){if(!ok)throw new AlgebraLimit(m)}
  const abs=n=>n<0n?-n:n;
  function gcd(a,b){a=abs(a);b=abs(b);while(b){const t=a%b;a=b;b=t}return a}
  const lcm=(a,b)=>a/gcd(a,b)*b;
  function q(n,d=1n){require(d!==0n,"zero divisor");if(d<0n){n=-n;d=-d}const g=gcd(n,d);n/=g;d/=g;cap(abs(n).toString(2).length<=LIMIT.bits&&d.toString(2).length<=LIMIT.bits,"coefficient budget");return [n,d]}
  const Z=q(0n),O=q(1n);
  const a=(x,y)=>q(x[0]*y[1]+y[0]*x[1],x[1]*y[1]);
  const m=(x,y)=>q(x[0]*y[0],x[1]*y[1]);
  const neg=x=>[-x[0],x[1]];
  const sub=(x,y)=>a(x,neg(y));
  const div=(x,y)=>q(x[0]*y[1],x[1]*y[0]);
  const cmp=(x,y)=>{const n=x[0]*y[1]-y[0]*x[1];return n<0n?-1:n>0n?1:0};
  const fmt=x=>x[1]===1n?String(x[0]):`${x[0]}/${x[1]}`;
  function read(x){require(typeof x==="string"&&x.length<=2500&&/^-?[0-9]+(?:\/[0-9]+)?$/.test(x),"expected exact rational string");const [n,d="1"]=x.split("/");return q(BigInt(n),BigInt(d))}
  function ticker(){let n=0;return (count=1)=>{n+=count;cap(n<=LIMIT.work,"work budget")}}
  function trim(p){while(p.length&&!p.at(-1)[0])p.pop();cap(p.length<=LIMIT.degree+1,"polynomial degree budget");return p}
  const out=p=>p.map(fmt);
  function input(p){require(Array.isArray(p),"expected coefficient array");cap(p.length<=LIMIT.degree+1,"polynomial degree budget");return trim(Array.from(p,read))}
  const add=(p,r,t)=>{const z=[];for(let i=0;i<Math.max(p.length,r.length);i++){t();z.push(a(p[i]||Z,r[i]||Z))}return trim(z)};
  const scale=(p,c,t)=>trim(p.map(x=>{t();return m(x,c)}));
  const minus=(p,r,t)=>add(p,scale(r,neg(O),t),t);
  function mul(p,r,t){if(!p.length||!r.length)return [];cap(p.length+r.length-2<=LIMIT.degree,"polynomial degree budget");const z=Array(p.length+r.length-1).fill(Z);for(let i=0;i<p.length;i++)for(let j=0;j<r.length;j++){t();z[i+j]=a(z[i+j],m(p[i],r[j]))}return trim(z)}
  function power(p,n,t){let result=[O];while(n){if(n%2)result=mul(result,p,t);n=Math.floor(n/2);if(n)p=mul(p,p,t)}return result}
  function divide(p,r,t){require(r.length,"zero polynomial divisor");let rem=p.slice(),quot=Array(Math.max(0,p.length-r.length+1)).fill(Z);while(rem.length>=r.length){const k=rem.length-r.length,c=div(rem.at(-1),r.at(-1));quot[k]=c;for(let j=0;j<r.length;j++){t();rem[k+j]=sub(rem[k+j],m(c,r[j]))}trim(rem)}return [trim(quot),rem]}
  function exact(p,r,t){const [s,rem]=divide(p,r,t);require(!rem.length,"non-exact quotient");return s}
  const monic=(p,t)=>p.length?scale(p,div(O,p.at(-1)),t):[];
  function pgcd(p,r,t){while(r.length){const rem=divide(p,r,t)[1];p=r;r=rem}return monic(p,t)}
  function evaluate(p,x,t){let y=Z;for(let i=p.length-1;i>=0;i--){t();y=a(m(y,x),p[i])}return y}
  function divisors(n,t){n=abs(n);if(n>BigInt(LIMIT.divisor))return null;const res=[];for(let k=1n;k*k<=n;k++){t();if(n%k===0n){res.push(k);if(k*k!==n)res.push(n/k)}}return res.sort((a,b)=>a<b?-1:a>b?1:0)}
  function primitive(p,t){let den=1n;for(const c of p){t();den=lcm(den,c[1]);cap(den.toString(2).length<=LIMIT.bits,"primitive coefficient budget")}const ints=p.map(c=>c[0]*(den/c[1]));let g=0n;for(const n of ints)g=gcd(g,n);return ints.map(n=>n/g)}
  function findRoot(p,t){if(!p[0][0])return {root:Z,complete:true};if(p.length===2)return {root:div(neg(p[0]),p[1]),complete:true};const z=primitive(p,t),ps=divisors(z[0],t),qs=divisors(z.at(-1),t);if(!ps||!qs)return {root:null,complete:false};const seen=new Set();for(const n of ps)for(const d of qs)for(const s of [1n,-1n]){t();const r=q(s*n,d),key=fmt(r);if(seen.has(key))continue;seen.add(key);if(!evaluate(p,r,t)[0])return {root:r,complete:true}}return {root:null,complete:true}}
  function factorInternal(p,t){
    if(!p.length)return {zero:true,unit:Z,factors:[],residual:[],residualStatus:"ZERO"};
    const unit=p.at(-1);let r=monic(p,t);const factors=[];let complete=true;
    while(r.length>1){const f=findRoot(r,t);if(f.root===null){complete=f.complete;break}const linear=[neg(f.root),O];let multiplicity=0;while(r.length>1&&!evaluate(r,f.root,t)[0]){r=exact(r,linear,t);multiplicity++}factors.push({root:f.root,multiplicity})}
    factors.sort((x,y)=>cmp(x.root,y.root));const residualStatus=r.length<=1?"UNIT":!complete?"SEARCH_LIMIT":r.length<=4?"IRREDUCIBLE_OVER_Q":"NO_RATIONAL_ROOT";
    return {zero:false,unit,factors,residual:r,residualStatus};
  }
  function factorPolynomial(coefficients){const f=factorInternal(input(coefficients),ticker());return {unit:fmt(f.unit),factors:f.factors.map(x=>({root:fmt(x.root),multiplicity:x.multiplicity})),residual:out(f.residual),residualStatus:f.residualStatus}}
  function polynomialGcd(left,right){return out(pgcd(input(left),input(right),ticker()))}
  function polynomialDivide(left,right){const [quotient,remainder]=divide(input(left),input(right),ticker());return {quotient:out(quotient),remainder:out(remainder)}}
  // RREF on augmented matrix; retain row-operation matrix as a certificate.
  function solveLinear(matrix,rhs){
    require(Array.isArray(matrix)&&matrix.length>0&&Array.isArray(rhs)&&rhs.length===matrix.length,"invalid system");const rows=matrix.length,cols=matrix[0]?.length;require(Number.isInteger(cols)&&cols>0&&matrix.every(r=>Array.isArray(r)&&r.length===cols),"ragged matrix");cap(rows<=LIMIT.dimension&&cols<=LIMIT.dimension,"matrix budget");
    const t=ticker(),r=matrix.map((row,i)=>Array.from(row,read).concat([read(rhs[i])])),e=Array.from({length:rows},(_,i)=>Array.from({length:rows},(_,j)=>i===j?O:Z));const pivots=[];let k=0;
    for(let j=0;j<cols&&k<rows;j++){let i=k;while(i<rows&&!r[i][j][0])i++;if(i===rows)continue;[r[k],r[i]]=[r[i],r[k]];[e[k],e[i]]=[e[i],e[k]];const pivot=r[k][j];r[k]=r[k].map(v=>{t();return div(v,pivot)});e[k]=e[k].map(v=>{t();return div(v,pivot)});for(i=0;i<rows;i++){if(i===k||!r[i][j][0])continue;const c=r[i][j];r[i]=r[i].map((v,h)=>{t();return sub(v,m(c,r[k][h]))});e[i]=e[i].map((v,h)=>{t();return sub(v,m(c,e[k][h]))})}pivots.push(j);k++}
    const certificate={rref:r.map(out),rowTransform:e.map(out),pivots};
    const bad=r.findIndex(row=>row.slice(0,cols).every(x=>!x[0])&&row[cols][0]);
    if(bad>=0)return {status:"INCONSISTENT",contradictionRow:bad,certificate};
    const free=Array.from({length:cols},(_,i)=>i).filter(i=>!pivots.includes(i)),particular=Array(cols).fill(Z);
    pivots.forEach((j,i)=>particular[j]=r[i][cols]);const nullspace=free.map(j=>{const v=Array(cols).fill(Z);v[j]=O;pivots.forEach((p,i)=>v[p]=neg(r[i][j]));return out(v)});
    return {status:free.length?"INFINITE":"UNIQUE",particular:out(particular),nullspace,free,certificate};
  }
  // Rational expression domain uses conjunction of nonzero polynomial obligations.
  function rationalInternal(source,variable,t){
    require(typeof parse==="function","parser unavailable");require(typeof variable==="string"&&/^[A-Za-z_][A-Za-z_0-9]*$/.test(variable),"invalid variable");
    const ast=parse(source);require(ast.type==="expression","expected expression, not equation");
    const obligations=new Map();let impossible=false;
    function oblig(p){if(!p.length){impossible=true;return}if(p.length===1)return;const normalized=monic(p,t);obligations.set(JSON.stringify(out(normalized)),normalized);cap(obligations.size<=256,"obligation budget")}
    function reduce(n,d){if(!d.length){impossible=true;return {n:[],d:[O]}}const g=pgcd(n,d,t);n=exact(n,g,t);d=exact(d,g,t);const c=div(O,d.at(-1));return {n:scale(n,c,t),d:scale(d,c,t)}}
    function visit(node){t();switch(node.type){
      case "integer":return {n:trim([q(BigInt(node.value))]),d:[O]};
      case "variable":require(node.name===variable,"only one declared variable supported");return {n:[Z,O],d:[O]};
      case "negate":{const u=visit(node.arg);return {n:scale(u.n,neg(O),t),d:u.d}}
      case "power":{const u=visit(node.base);return reduce(power(u.n,node.exponent,t),power(u.d,node.exponent,t))}
      case "binary":{const u=visit(node.left),v=visit(node.right);if(node.op==="/"){oblig(v.n);return reduce(mul(u.n,v.d,t),mul(u.d,v.n,t))}if(node.op==="*")return reduce(mul(u.n,v.n,t),mul(u.d,v.d,t));const left=mul(u.n,v.d,t),right=mul(v.n,u.d,t);return reduce(node.op==="+"?add(left,right,t):minus(left,right,t),mul(u.d,v.d,t))}
      default:throw new AlgebraError("unsupported node");
    }}
    const f=visit(ast.left);return {...f,obligations:[...obligations.values()],impossible};
  }
  function rationalExpression(source,variable="x"){const r=rationalInternal(source,variable,ticker());return {status:r.impossible?"EMPTY_DOMAIN":"RATIONAL_FUNCTION",variable,numerator:r.impossible?null:out(r.n),denominator:r.impossible?null:out(r.d),nonzero:r.obligations.map(out)}}
  // Complete sign chart whenever every nonconstant factor splits into rational
  // linear factors or has an irreducible quadratic residual (no real roots).
  function inequality(source,relation,variable="x"){
    require(["<","<=",">",">=","=","!="].includes(relation),"invalid relation");const t=ticker(),f=rationalInternal(source,variable,t);if(f.impossible)return {status:"SOLVED",intervals:[],points:[]};
    const critical=new Map();
    for(const p of [f.n,f.d,...f.obligations]){
      if(p.length<=1)continue;const fac=factorInternal(p,t);
      if(fac.residualStatus!=="UNIT"&&!(fac.residualStatus==="IRREDUCIBLE_OVER_Q"&&fac.residual.length===3&&cmp(sub(m(fac.residual[1],fac.residual[1]),m(q(4n),m(fac.residual[0],fac.residual[2]))),Z)<0))return {status:"UNSUPPORTED_ROOTS",intervals:[],points:[]};
      for(const x of fac.factors)critical.set(fmt(x.root),x.root)
    }
    const roots=[...critical.values()].sort(cmp);
    function satisfies(x){if(f.obligations.some(p=>!evaluate(p,x,t)[0]))return false;const d=evaluate(f.d,x,t);if(!d[0])return false;const sign=cmp(div(evaluate(f.n,x,t),d),Z);return relation==="<"?sign<0:relation==="<="?sign<=0:relation===">"?sign>0:relation===">="?sign>=0:relation==="="?sign===0:sign!==0}
    const intervals=[],points=[];
    for(let i=0;i<=roots.length;i++){const lo=roots[i-1],hi=roots[i];const sample=lo&&hi?div(a(lo,hi),q(2n)):lo?a(lo,O):hi?sub(hi,O):Z;if(satisfies(sample))intervals.push({lower:lo?fmt(lo):null,upper:hi?fmt(hi):null});if(hi&&satisfies(hi))points.push(fmt(hi))}
    return {status:"SOLVED",intervals,points};
  }
  return Object.freeze({factorPolynomial,polynomialGcd,polynomialDivide,solveLinear,rationalExpression,inequality,AlgebraError,AlgebraLimit});
}
export const {factorPolynomial,polynomialGcd,polynomialDivide,solveLinear,rationalExpression,inequality,AlgebraError,AlgebraLimit}=createAlgebra(parse);
