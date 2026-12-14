import {exactToolkit} from "./exact-tools.js";
function createCompleteFactor(make){
 function factorOverQ(coefficients){
  const k=make(),{need,poly,O,Z,q,fmt,pEq,pDiv,pMul,pScale,pAdd,pGcd,monic,value,tick}=k;
  const p=poly(coefficients);
  if(!p.length)return {status:"ZERO",unit:"0",factors:[],unresolved:[]};
  const unit=p.at(-1),factors=[],unresolved=[];
  let tried=0;
  const abs=x=>x<0n?-x:x;
  function gcd(a,b){a=abs(a);b=abs(b);while(b){tick();[a,b]=[b,a%b]}return a}
  function primitive(f){let den=1n;for(const c of f){den=den/gcd(den,c[1])*c[1];if(den.toString(2).length>8192)throw new k.BudgetError("integer lift budget")}const arr=f.map(c=>c[0]*(den/c[1])),g=arr.reduce(gcd,0n);return arr.map(v=>v/g)}
  function ds(n){n=abs(n);if(n>1000000n)return null;const out=[];for(let i=1n;i*i<=n;i++){tick();if(n%i===0n){out.push(i,-i);if(i*i!==n)out.push(n/i,-n/i)}}return out}
  function interpolate(xs,ys){
   let r=[];for(let i=0;i<xs.length;i++){let b=[O],den=O;
    for(let j=0;j<xs.length;j++)if(i!==j){b=pMul(b,[q(-xs[j]),O]);den=k.mul(den,q(xs[i]-xs[j]))}
    r=pAdd(r,pScale(b,k.div(q(ys[i]),den)));
   }return r;
  }
  function search(f){
   const n=f.length-1,ints=primitive(f),p=ints.map(v=>q(v)),points=[];
   for(let i=0;i<=Math.max(32,n*2);i++){const x=BigInt(i===0?0:i%2?(i+1)/2:-i/2),v=value(p,q(x))[0];
    if(!v)return {factor:[q(-x),O]};const divisors=ds(v);if(divisors)points.push({x,divisors});
   }
   points.sort((a,b)=>a.divisors.length-b.divisors.length);
   for(let d=1;d<=Math.floor(n/2);d++){
    if(points.length<d+1)return {limited:true};
    const selected=points.slice(0,d+1),xs=selected.map(t=>t.x),ys=[],seen=new Set();let found=null,limit=false;
    function enumerate(i){
     if(found||limit)return;
     if(i===selected.length){
      if(++tried>25000){limit=true;return}
      const candidate=interpolate(xs,ys);if(candidate.length!==d+1||candidate.some(c=>c[1]!==1n))return;
      const g=monic(candidate),id=JSON.stringify(g.map(fmt));if(seen.has(id))return;seen.add(id);
      const [quot,rem]=pDiv(f,g);if(!rem.length&&quot.length>1)found=g;return;
     }
     // The first value's sign can be positive without loss of generality.
     for(const v of selected[i].divisors){if(i===0&&v<0n)continue;ys[i]=v;enumerate(i+1);if(found||limit)break}
    }
    enumerate(0);if(found)return {factor:found};if(limit)return {limited:true};
   }
   return {irreducible:true};
  }
  function split(f){
   if(f.length<=1)return;
   if(f.length===2){factors.push(f);return}
   let found;try{found=search(f)}catch(e){if(e.name!=="BudgetError")throw e;unresolved.push(f);return}
   if(found.limited){unresolved.push(f);return}
   if(found.irreducible){factors.push(f);return}
   const [r,rem]=pDiv(f,found.factor);need(!rem.length,"invalid split");split(monic(found.factor));split(monic(r));
  }
  split(monic(p));
  const result={status:unresolved.length?"PARTIAL":"COMPLETE",unit:fmt(unit),factors:factors.map(k.out).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))),unresolved:unresolved.map(k.out),candidates:tried};
  return result;
 }
 return {factorOverQ};
}
export const {factorOverQ}=createCompleteFactor(exactToolkit);
