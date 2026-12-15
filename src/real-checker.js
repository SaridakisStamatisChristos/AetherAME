import {exactToolkit} from "./exact-tools.js";
import {verifyRational} from "./rational-checker.js";
function realVerifier(make,verifyRational){
 function sequence(k,p){const s=[p];if(p.length>1)s.push(k.deriv(p));while(s.at(-1).length>1){const rem=k.pDiv(s.at(-2),s.at(-1))[1];if(!rem.length)break;s.push(k.pScale(rem,k.neg(k.O)))}return s}
 function variation(signs){let old=0,n=0;for(const s of signs){if(!s)continue;if(old&&old!==s)n++;old=s}return n}
 function at(k,seq,x){return variation(seq.map(p=>k.sign(k.value(p,x))))}
 function infinity(k,seq,side){return variation(seq.map(p=>k.sign(p.at(-1))*(side<0&&(p.length-1)%2?-1:1)))}
 function rootEvidence(k,p,roots){
  const {need,read,cmp,value,sign}=k;
  need(p.length>=1&&Array.isArray(roots)&&roots.length<=128,"invalid root record");
  const seq=sequence(k,p),count=infinity(k,seq,-1)-infinity(k,seq,1);need(count===roots.length,"incomplete root coverage");
  let previous=null;
  return Array.from(roots,(r,i)=>{
   need(r&&r.index===i,"missing or wrong root index");const lo=read(r.lower),hi=read(r.upper);
   need(cmp(lo,hi)<0&&(!previous||cmp(previous,lo)<=0),"overlapping or reversed isolating intervals");
   need(value(p,lo)[0]!==0n&&value(p,hi)[0]!==0n,"root at endpoint");
   need(at(k,seq,lo)-at(k,seq,hi)===1,"interval does not isolate a unique root");
   previous=hi;return {lo,hi};
  });
 }
 function verifyRealRoots(coefficients,record){
  try{const k=make(),p=k.poly(coefficients);k.need(record?.schema==="ame-real-roots-v1"&&Array.isArray(record.roots),"bad root record");
   if(!p.length)return {status:record.status==="ALL_REAL"&&record.polynomial.length===0&&record.roots.length===0?"VALID":"INVALID"};
   k.need(record.status===undefined&&k.pEq(k.squarefree(p),k.poly(record.polynomial)),"wrong defining polynomial");
   rootEvidence(k,k.poly(record.polynomial),record.roots);return {status:"VALID"};
  }catch(e){return {status:e.name==="BudgetError"?"INCONCLUSIVE":"INVALID",reason:e.message}}
 }
 function verifyRealInequality(source,relation,variable,normal,result){
  try{
   const k=make(),{need,poly,O,Z,sign,cmp,add,sub,div,value,pGcd,pMul,exact,squarefree,pEq}=k;
   const vr=verifyRational(source,variable,normal);if(vr.status!=="VALID")return vr;
   need(["<","<=",">",">=","=","!="].includes(relation)&&result.status==="SOLVED_ALGEBRAIC"&&Array.isArray(result.intervals)&&Array.isArray(result.points),"invalid sign chart");
   if(normal.status==="EMPTY_DOMAIN")return {status:result.polynomial.length===0&&result.roots.length===0&&result.intervals.length===0&&result.points.length===0?"VALID":"INVALID"};
   const n=poly(normal.numerator),d=poly(normal.denominator),ob=normal.nonzero.map(poly);
   let union=[O];for(const p of [n,d,...ob])if(p.length>1){const s=squarefree(p);union=pMul(union,exact(s,pGcd(union,s)))}
   const defining=poly(result.polynomial);need(pEq(k.monic(union),defining),"wrong critical polynomial");
   const roots=rootEvidence(k,defining,result.roots),accepts=s=>relation==="<"?s<0:relation==="<="?s<=0:relation===">"?s>0:relation===">="?s>=0:relation==="="?s===0:s!==0;
   const validAt=x=>ob.every(p=>value(p,x)[0])&&value(d,x)[0]&&accepts(sign(value(n,x))*sign(value(d,x)));
   function rootOf(p,r){if(!p.length)return true;if(p.length===1)return false;const g=pGcd(p,defining);if(g.length<=1)return false;const s=sequence(k,g);return at(k,s,r.lo)-at(k,s,r.hi)>0}
   const expectedIntervals=[],expectedPoints=[];
   for(let i=0;i<=roots.length;i++){
    const left=roots[i-1],right=roots[i],sample=left&&right?div(add(left.hi,right.lo),k.T):left?add(left.hi,O):right?sub(right.lo,O):Z;
    if(validAt(sample))expectedIntervals.push({lower:left?i-1:null,upper:right?i:null,left,right});
    if(right&&!rootOf(d,right)&&!ob.some(p=>rootOf(p,right))){const s=rootOf(n,right)?0:sign(value(n,right.lo))*sign(value(d,right.lo));if(accepts(s))expectedPoints.push(i)}
   }
   need(result.intervals.length===expectedIntervals.length&&JSON.stringify(result.points)===JSON.stringify(expectedPoints),"missing or spurious sign cells");
   for(let i=0;i<expectedIntervals.length;i++){const e=expectedIntervals[i],r=result.intervals[i],s=k.read(r.sample);need(r.lower===e.lower&&r.upper===e.upper&&(!e.left||cmp(s,e.left.hi)>=0)&&(!e.right||cmp(s,e.right.lo)<=0)&&validAt(s),"invalid interval evidence")}
   return {status:"VALID"};
  }catch(e){return {status:e.name==="BudgetError"?"INCONCLUSIVE":"INVALID",reason:e.message}}
 }
 return {verifyRealRoots,verifyRealInequality};
}
export const {verifyRealRoots,verifyRealInequality}=realVerifier(exactToolkit,verifyRational);
