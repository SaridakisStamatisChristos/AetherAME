import {exactToolkit} from "./exact-tools.js";
import {rationalExpression} from "./algebra.js";
function realAlgebra(make){
 function isolate(k,p){
 const {Z,O,T,neg,add,sub,mul,div,sign,cmp,deriv,pDiv,pScale,squarefree,value,fmt,tick,need}=k;
 const sf=squarefree(p);if(sf.length<=1)return {poly:sf,roots:[],count:()=>0};
 function sequence(p){if(p.length<=1)return [p];const s=[p,deriv(p)];while(s.at(-1).length>1){const r=pDiv(s.at(-2),s.at(-1))[1];if(!r.length)break;s.push(pScale(r,neg(O)))}return s}
 const seq=sequence(sf);
 function variation(seq,x){let prior=0,n=0;for(const p of seq){const s=sign(value(p,x));if(s){if(prior&&prior!==s)n++;prior=s}}return n}
 const count=(l,r,s=seq)=>variation(s,l)-variation(s,r);
 let bound=O;const lc=sf.at(-1);for(const c of sf.slice(0,-1)){let a=div(c,lc);if(sign(a)<0)a=neg(a);if(cmp(a,bound)>0)bound=a}bound=add(bound,T);
 const queue=[[neg(bound),bound,count(neg(bound),bound)]],roots=[];let steps=0;
 while(queue.length){if(++steps>8192)throw new k.BudgetError("root isolation budget");const [l,r,n]=queue.pop();if(!n)continue;
 // Endpoints are nonroots. Disjoint intervals each containing exactly one distinct root.
 if(n===1&&cmp(sub(r,l),k.q(1n,256n))<=0){roots.push({lo:l,hi:r});continue}
 let mid=div(add(l,r),T),i=2;
 // Avoid rational roots as split endpoints. At most degree distinct bad choices.
 while(!value(sf,mid)[0]){i++;mid=div(add(mul(l,k.q(BigInt(i-1))),r),k.q(BigInt(i)));if(i>sf.length+3)throw new k.BudgetError("split search budget")}
 const left=count(l,mid);need(left>=0&&left<=n,"Sturm invariant");queue.push([mid,r,n-left],[l,mid,left]);tick();
 }
 roots.sort((a,b)=>cmp(a.lo,b.lo));
 return {poly:sf,roots,count,sequence,variation};
 }
 function roots(coefficients){const k=make(),p=k.poly(coefficients);if(!p.length)return {schema:"ame-real-roots-v1",status:"ALL_REAL",polynomial:[],roots:[]};const r=isolate(k,p);return {schema:"ame-real-roots-v1",polynomial:k.out(r.poly),roots:r.roots.map(({lo,hi},index)=>({index,lower:k.fmt(lo),upper:k.fmt(hi)}))}}
 function signChart(normal,relation){
 const k=make(),{need,poly,O,Z,cmp,sign,add,sub,div,mul,pMul,pGcd,squarefree,value,fmt,out}=k;
 need(["<","<=",">",">=","=","!="].includes(relation),"invalid relation");
 if(normal.status==="EMPTY_DOMAIN")return {status:"SOLVED_ALGEBRAIC",polynomial:[],roots:[],intervals:[],points:[]};
 need(normal.status==="RATIONAL_FUNCTION","invalid normal form");
 const n=poly(normal.numerator),d=poly(normal.denominator),ob=normal.nonzero.map(poly);
 let union=[O];for(const p of [n,d,...ob])if(p.length>1){const s=squarefree(p);union=pMul(union,k.exact(s,pGcd(union,s)))}
 const iso=isolate(k,union),rs=iso.roots;
 const accepts=s=>relation==="<"?s<0:relation==="<="?s<=0:relation===">"?s>0:relation===">="?s>=0:relation==="="?s===0:s!==0;
 const satisfies=x=>ob.every(p=>value(p,x)[0])&&value(d,x)[0]&&accepts(sign(value(n,x))*sign(value(d,x)));
 function vanishes(p,r){if(!p.length)return true;if(p.length===1)return false;const g=pGcd(p,iso.poly);if(g.length<=1)return false;const s=iso.sequence(g);return iso.variation(s,r.lo)-iso.variation(s,r.hi)>0}
 const intervals=[],points=[];
 for(let i=0;i<=rs.length;i++){const l=rs[i-1],r=rs[i];const sample=l&&r?div(add(l.hi,r.lo),k.T):l?add(l.hi,O):r?sub(r.lo,O):Z;
 if(satisfies(sample))intervals.push({lower:l?i-1:null,upper:r?i:null,sample:fmt(sample)});
 if(r&&!vanishes(d,r)&&!ob.some(p=>vanishes(p,r))){
 const zero=vanishes(n,r),s=zero?0:sign(value(n,r.lo))*sign(value(d,r.lo));if(accepts(s))points.push(i);
 }}
 return {status:"SOLVED_ALGEBRAIC",polynomial:out(iso.poly),roots:rs.map((r,index)=>({index,lower:fmt(r.lo),upper:fmt(r.hi)})),intervals,points};
 }
 return {isolateRealRoots:roots,algebraicSignChart:signChart};
}
export const {isolateRealRoots,algebraicSignChart}=realAlgebra(exactToolkit);
export function solveRealInequality(source,relation,variable="x"){return algebraicSignChart(rationalExpression(source,variable),relation)}
