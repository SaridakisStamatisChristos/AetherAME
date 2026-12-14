function exactToolkit(){
 const abs=x=>x<0n?-x:x;
 class BudgetError extends Error{constructor(m){super(m);this.name="BudgetError"}}
 const need=(x,m)=>{if(!x)throw Error(m)};
 let work=0;
 const tick=(n=1)=>{work+=n;if(work>3000000)throw new BudgetError("exact work limit")};
 function gcd(a,b){a=abs(a);b=abs(b);while(b){tick();[a,b]=[b,a%b]}return a}
 function q(n,d=1n){tick();need(d!==0n,"zero divisor");if(d<0n){n=-n;d=-d}const g=gcd(n,d);n/=g;d/=g;if(abs(n).toString(2).length>8192||d.toString(2).length>8192)throw new BudgetError("coefficient limit");return [n,d]}
 const Z=[0n,1n],O=[1n,1n],T=[2n,1n];
 function read(s){need(typeof s==="string"&&s.length<=5000&&/^-?\d+(?:\/\d+)?$/.test(s),"invalid rational");const [a,b="1"]=s.split("/");return q(BigInt(a),BigInt(b))}
 const fmt=x=>x[1]===1n?String(x[0]):x[0]+"/"+x[1],neg=x=>[-x[0],x[1]];
 const add=(a,b)=>q(a[0]*b[1]+b[0]*a[1],a[1]*b[1]),sub=(a,b)=>add(a,neg(b)),mul=(a,b)=>q(a[0]*b[0],a[1]*b[1]),div=(a,b)=>q(a[0]*b[1],a[1]*b[0]);
 const sign=x=>x[0]<0n?-1:x[0]>0n?1:0,cmp=(a,b)=>sign(sub(a,b)),eq=(a,b)=>a[0]===b[0]&&a[1]===b[1];
 function trim(p){while(p.length&&!p.at(-1)[0])p.pop();if(p.length>129)throw new BudgetError("polynomial degree limit");return p}
 function poly(p){need(Array.isArray(p)&&p.length<=129,"invalid polynomial");return trim(Array.from(p,read))}
 const out=p=>p.map(fmt),pEq=(p,r)=>p.length===r.length&&p.every((a,i)=>eq(a,r[i]));
 function pAdd(p,r){return trim(Array.from({length:Math.max(p.length,r.length)},(_,i)=>add(p[i]||Z,r[i]||Z)))}
 function pScale(p,c){return trim(p.map(x=>mul(x,c)))}
 const pSub=(p,r)=>pAdd(p,pScale(r,neg(O)));
 function pMul(p,r){if(!p.length||!r.length)return [];if(p.length+r.length>130)throw new BudgetError("polynomial degree limit");const s=Array(p.length+r.length-1).fill(Z);for(let i=0;i<p.length;i++)for(let j=0;j<r.length;j++)s[i+j]=add(s[i+j],mul(p[i],r[j]));return trim(s)}
 function pPow(p,n){need(Number.isInteger(n)&&n>=0&&n<=128,"invalid power");let z=[O];while(n){if(n%2)z=pMul(z,p);n=Math.floor(n/2);if(n)p=pMul(p,p)}return z}
 function pDiv(p,r){need(r.length,"zero polynomial divisor");let rem=p.slice(),quot=Array(Math.max(0,p.length-r.length+1)).fill(Z);while(rem.length>=r.length){const k=rem.length-r.length,c=div(rem.at(-1),r.at(-1));quot[k]=c;for(let i=0;i<r.length;i++)rem[i+k]=sub(rem[i+k],mul(c,r[i]));trim(rem)}return [trim(quot),rem]}
 function exact(p,r){const [s,t]=pDiv(p,r);need(!t.length,"not divisible");return s}
 const monic=p=>p.length?pScale(p,div(O,p.at(-1))):[];
 function pGcd(p,r){while(r.length){const t=pDiv(p,r)[1];p=r;r=t}return monic(p)}
 const deriv=p=>trim(p.slice(1).map((v,i)=>mul(v,q(BigInt(i+1)))));
 const squarefree=p=>p.length?monic(exact(p,pGcd(p,deriv(p)))):[];
 function value(p,x){let s=Z;for(let i=p.length-1;i>=0;i--)s=add(mul(s,x),p[i]);return s}
 const pow=(x,n)=>{let r=O;for(let i=0;i<n;i++)r=mul(r,x);return r};
 return {BudgetError,need,tick,q,read,fmt,Z,O,T,neg,add,sub,mul,div,sign,cmp,eq,poly,out,pEq,pAdd,pScale,pSub,pMul,pPow,pDiv,exact,monic,pGcd,deriv,squarefree,value,pow};
}
export {exactToolkit};
