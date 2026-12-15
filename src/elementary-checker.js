import {exactToolkit} from "./exact-tools.js";
import {inspectPolynomial} from "./checker.js";
function elementaryVerifier(make,inspect){
 const fn=["sin","cos","exp","logabs","atan"];
 const key=x=>JSON.stringify(x),sort=(a,b)=>key(a)<key(b)?-1:key(a)>key(b)?1:0;
 function verifyElementaryCalculus(expression,variable,operation,record){
  try{
   const k=make(),{need,read,fmt,q,Z,O,add,mul,pow,div,eq}=k;
   need(typeof variable==="string"&&/^[A-Za-z_][A-Za-z_0-9]{0,31}$/.test(variable)&&record?.schema==="ame-elementary-v1"&&record.status==="TRANSFORMED"&&record.variable===variable&&record.operation===operation&&["derivative","integral"].includes(operation),"bad calculus record");
   let work=0;
   function canon(t,d=0){
    if(++work>50000||d>48)throw new k.BudgetError("analytic verification budget");
    need(Array.isArray(t),"invalid AST");const [tag,a,b]=t;
    if(tag==="q"){need(t.length===2,"bad constant");return ["q",fmt(read(a))]}
    if(tag==="var"){need(t.length===2&&typeof a==="string"&&/^[A-Za-z_][A-Za-z_0-9]{0,31}$/.test(a),"invalid variable");return t}
    if(fn.includes(tag)){need(t.length===2,"invalid function");return [tag,canon(a,d+1)]}
    if(tag==="pow"){need(t.length===3&&Number.isInteger(b)&&Math.abs(b)<=65,"invalid power");const x=canon(a,d+1);if(b===0)return ["q","1"];if(b===1)return x;if(x[0]==="q"){const p=pow(read(x[1]),Math.abs(b));return ["q",fmt(b<0?div(O,p):p)]}return ["pow",x,b]}
    need(["add","mul"].includes(tag)&&t.length>=3&&t.length<=65,"invalid operation");let v=tag==="mul"?O:Z;
    const terms=t.slice(1).map(x=>canon(x,d+1)).flatMap(x=>x[0]===tag?x.slice(1):[x]),other=[];
    for(const x of terms){if(x[0]==="q")v=(tag==="mul"?mul:add)(v,read(x[1]));else other.push(x)}
    if(tag==="mul"&&!v[0])return ["q","0"];if(tag==="mul"?!eq(v,O):v[0]!==0n)other.push(["q",fmt(v)]);other.sort(sort);
    return !other.length?["q",tag==="mul"?"1":"0"]:other.length===1?other[0]:[tag,...other];
   }
   function constraints(t){const list=[];function go(x,d=0){if(++work>50000||d>48)throw new k.BudgetError("analytic domain budget");need(Array.isArray(x),"invalid domain AST");if(x[0]==="logabs"||x[0]==="pow"&&x[2]<0)list.push(x[1]);if(["add","mul"].includes(x[0]))x.slice(1).forEach(a=>go(a,d+1));else if(x[0]==="pow"||fn.includes(x[0]))go(x[1],d+1)}go(t);return list}
   const expected=constraints(expression),got=record.nonzero;need(Array.isArray(got)&&JSON.stringify([...new Set(expected.map(key))].sort())===JSON.stringify([...new Set(got.map(key))].sort()),"lost domain conditions");
   const permitted=new Set(expected.map(t=>key(canon(t))));
   function positive(t){if(t[0]==="q")return read(t[1])[0]!==0n;return t[0]==="add"&&t.length===3&&t.slice(1).some(x=>key(x)===key(["q","1"]))&&t.slice(1).some(x=>x[0]==="pow"&&x[2]===2)}
   for(const t of [...constraints(record.expression),...constraints(record.result)]){const c=canon(t);need(permitted.has(key(c))||positive(c),"new domain restriction")}
   const names=new Map();function symbol(t){const id=key(t);if(!names.has(id))names.set(id,"v"+names.size);return names.get(id)}
   // Independent forward-mode symbolic differentiation: pairs of polynomial
   // numerator/denominator strings, functions treated as opaque real atoms.
   // Algebraic equality is checked by Campaign A's independent kernel.
   const Q=n=>({n:String(n),d:"1"}),wrap=s=>"("+s+")";
   function capPair(p){if(p.n.length+p.d.length>3500)throw new k.BudgetError("symbolic verification expression budget");return p}
   const zero=a=>a.n==="0",one=a=>a.n===a.d;
   const product=(a,b)=>a==="0"||b==="0"?"0":a==="1"?b:b==="1"?a:wrap(a)+"*"+wrap(b);
   const sum=(a,b)=>a==="0"?b:b==="0"?a:wrap(a)+"+"+wrap(b);
   function plus(a,b){if(zero(a))return b;if(zero(b))return a;
    if(a.d===b.d)return capPair({n:sum(a.n,b.n),d:a.d});
    return capPair({n:sum(product(a.n,b.d),product(b.n,a.d)),d:product(a.d,b.d)});
   }
   function times(a,b){if(zero(a)||zero(b))return Q(0);if(one(a))return b;if(one(b))return a;
    return capPair({n:product(a.n,b.n),d:product(a.d,b.d)});
   }
   const inv=a=>({n:a.d,d:a.n}),neg=a=>zero(a)?a:{n:"-("+a.n+")",d:a.d};
   function power(a,n){if(n<0)return power(inv(a),-n);if(n===0)return Q(1);if(n===1)return a;
    if(zero(a))return Q(0);if(one(a))return Q(1);
    const p=s=>s==="1"?"1":wrap(s)+"^"+n;return capPair({n:p(a.n),d:p(a.d)})
   }
   const atom=t=>({n:symbol(t),d:"1"});
   function dual(t){
    if(++work>50000)throw new k.BudgetError("symbolic verification work");
    const [tag,a,b]=t;
    if(tag==="q"){const x=read(a);return {v:{n:String(x[0]),d:String(x[1])},d:Q(0)}}
    if(tag==="var")return {v:atom(t),d:Q(a===variable?1:0)};
    if(tag==="add"||tag==="mul"){
     const ds=t.slice(1).map(dual);let v=Q(tag==="add"?0:1),d=Q(0);
     for(const z of ds){d=tag==="add"?plus(d,z.d):plus(times(d,z.v),times(v,z.d));v=tag==="add"?plus(v,z.v):times(v,z.v)}
     return {v,d};
    }
    const z=dual(a);
    if(tag==="pow")return {v:power(z.v,b),d:b===0?Q(0):times(times(Q(b),power(z.v,b-1)),z.d)};
    const v=atom(t);
    const outer=tag==="sin"?atom(["cos",a]):tag==="cos"?neg(atom(["sin",a])):tag==="exp"?v:tag==="logabs"?inv(z.v):inv(plus(Q(1),power(z.v,2)));
    return {v,d:times(outer,z.d)};
   }
   function identity(a,b){const s=wrap(a.n)+"*"+wrap(b.d)+"="+wrap(b.n)+"*"+wrap(a.d);if(s.length>4096)throw new k.BudgetError("identity expression budget");const r=inspect(s);if(r.status!=="COMPUTED")throw new k.BudgetError("independent identity checker: "+r.status);if(r.certificate.status==="IDENTITY")return true;
    // Reduce the independently computed polynomial modulo cos(g)^2=1-sin(g)^2.
    // Functions at distinct arguments remain independent opaque atoms.
    const reverse=new Map([...names].map(([t,id])=>[id,JSON.parse(t)])),reduced=new Map();
    function insert(powers,c){const id=JSON.stringify([...powers].filter(([,n])=>n).sort((a,b)=>a[0]<b[0]?-1:1)),v=add(reduced.get(id)||Z,c);if(v[0])reduced.set(id,v);else reduced.delete(id);if(reduced.size>512)throw new k.BudgetError("trigonometric normal form budget")}
    for(const term of r.certificate.difference){
     const factors=term.powers,initial=new Map();const cos=[];
     for(const [id,n] of factors){const t=reverse.get(id);if(t?.[0]==="cos"&&n>=2){cos.push([id,t,n]);initial.set(id,n%2)}else initial.set(id,n)}
     function expand(i,p,c){k.tick();if(i===cos.length){insert(p,c);return}const [id,t,n]=cos[i],s=symbol(["sin",t[1]]),m=Math.floor(n/2);let choose=1n;
      for(let j=0;j<=m;j++){const v=new Map(p);v.set(s,(v.get(s)||0)+2*j);expand(i+1,v,mul(c,q(j%2?-choose:choose)));choose=choose*BigInt(m-j)/BigInt(j+1)}
     }
     expand(0,initial,read(term.coefficient));
    }
    return reduced.size===0}
   const src=dual(canon(expression)),stored=dual(canon(record.expression)),out=dual(canon(record.result));
   need(identity(src.v,stored.v),"changed source");
   need(operation==="derivative"?identity(src.d,out.v):identity(out.d,src.v),"derivative identity mismatch");
   need(record.constantOfIntegration===(operation==="integral"?"ARBITRARY_FUNCTION_INDEPENDENT_OF_VARIABLE":null),"incorrect integration constant");
   return {status:"VALID"};
  }catch(e){return {status:e.name==="BudgetError"?"INCONCLUSIVE":"INVALID",reason:e.message}}
 }
 return verifyElementaryCalculus;
}
export const verifyElementaryCalculus=elementaryVerifier(exactToolkit,inspectPolynomial);
