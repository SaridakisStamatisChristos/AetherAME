import {exactToolkit} from "./exact-tools.js";
function elementary(make){
 const tags=["sin","cos","exp","logabs","atan"];
 const key=x=>JSON.stringify(x),same=(a,b)=>key(a)===key(b);
 function ops(k,variable){
  const {q,read,fmt,add,mul,div,neg,eq,O,Z,need}=k;
  const C=x=>["q",fmt(x)],N=n=>C(q(BigInt(n))),zero=N(0),one=N(1);
  function validate(f){let n=0;function walk(t,d){if(++n>512||d>40)throw new k.BudgetError("analytic AST budget");need(Array.isArray(t),"invalid analytic AST");const [tag,a,b]=t;
   if(tag==="q"){need(t.length===2,"bad constant");read(a);return}
   if(tag==="var"){need(t.length===2&&typeof a==="string"&&/^[A-Za-z_][A-Za-z_0-9]{0,31}$/.test(a),"invalid variable");return}
   if(tags.includes(tag)){need(t.length===2,"invalid function");walk(a,d+1);return}
   if(tag==="pow"){need(t.length===3&&Number.isInteger(b)&&Math.abs(b)<=64,"invalid exponent");walk(a,d+1);return}
   need(["add","mul"].includes(tag)&&t.length>=3&&t.length<=65,"invalid n-ary operation");t.slice(1).forEach(x=>walk(x,d+1))}
   walk(f,0);return f;}
  function norm(t){k.tick();const [tag,a,b]=t;
   if(tag==="q")return C(read(a));if(tag==="var")return t;
   if(tags.includes(tag))return [tag,norm(a)];
   if(tag==="pow"){const x=norm(a);if(b===0)return one;if(b===1)return x;if(x[0]==="q"){let c=k.pow(read(x[1]),Math.abs(b));if(b<0)c=div(O,c);return C(c)}return ["pow",x,b]}
   const isMul=tag==="mul",flatten=t.slice(1).map(norm).flatMap(x=>x[0]===tag?x.slice(1):[x]);
   let coefficient=isMul?O:Z;const others=[];
   for(const x of flatten){if(x[0]==="q")coefficient=(isMul?mul:add)(coefficient,read(x[1]));else others.push(x)}
   if(isMul&&!coefficient[0])return zero;
   if(isMul?!eq(coefficient,O):coefficient[0])others.push(C(coefficient));
   others.sort((a,b)=>key(a)<key(b)?-1:key(a)>key(b)?1:0);
   if(!others.length)return isMul?one:zero;if(others.length===1)return others[0];return [tag,...others];
  }
  const A=(...a)=>norm(["add",...a]),M=(...a)=>norm(["mul",...a]),P=(a,n)=>norm(["pow",a,n]),negative=a=>M(N(-1),a);
  function D(t){k.tick();const [tag,a,b]=t;
   if(tag==="q")return zero;if(tag==="var")return a===variable?one:zero;
   if(tag==="add")return A(...t.slice(1).map(D));
   if(tag==="mul"){const args=t.slice(1);return A(...args.map((v,i)=>M(...args.map((x,j)=>i===j?D(x):x))))}
   if(tag==="pow")return b===0?zero:M(N(b),P(a,b-1),D(a));
   if(tag==="sin")return M(["cos",a],D(a));if(tag==="cos")return negative(M(["sin",a],D(a)));
   if(tag==="exp")return M(["exp",a],D(a));if(tag==="logabs")return M(P(a,-1),D(a));if(tag==="atan")return M(P(A(one,P(a,2)),-1),D(a));throw Error("unknown derivative");
  }
  function constraints(t){const list=new Map();function visit(x){const [tag,a,b]=x;if(tag==="pow"&&b<0||tag==="logabs")list.set(key(a),a);if(["add","mul"].includes(tag))x.slice(1).forEach(visit);else if(tag==="pow"||tags.includes(tag))visit(a)}visit(t);return [...list.values()]}
  function primitive(t){k.tick();const [tag,a,b]=t,x=["var",variable],d=D(t);
   if(same(d,zero))return M(t,x);
   if(tag==="var"&&a===variable)return M(C(q(1n,2n)),P(x,2));
   if(tag==="add"){const r=t.slice(1).map(primitive);return r.every(Boolean)?A(...r):null}
   if(tag==="mul"){const args=t.slice(1),constants=args.filter(x=>same(D(x),zero)),rest=args.filter(x=>!same(D(x),zero));if(constants.length&&rest.length){const p=primitive(rest.length===1?rest[0]:M(...rest));return p?M(...constants,p):null}
    for(const f of rest){const [tag,g,e]=f;if(!tags.includes(tag)&&tag!=="pow")continue;const others=rest.filter(x=>x!==f);if(others.length&&same(norm(M(...others)),norm(D(g)))){if(tag==="exp")return f;if(tag==="sin")return negative(["cos",g]);if(tag==="cos")return ["sin",g];if(tag==="pow")return e===-1?["logabs",g]:M(C(q(1n,BigInt(e+1))),P(g,e+1))}}
   }
   if(tag==="pow"||tags.includes(tag)){const slope=D(a);if(slope[0]==="q"&&read(slope[1])[0]){
     const inv=C(div(O,read(slope[1])));let result;
     if(tag==="pow")result=b===-1?["logabs",a]:M(C(q(1n,BigInt(b+1))),P(a,b+1));
     if(tag==="sin")result=negative(["cos",a]);if(tag==="cos")result=["sin",a];if(tag==="exp")result=t;
     if(tag==="logabs")result=A(M(a,t),negative(a));
     if(result)return M(inv,result);
   }}
   return null;
  }
  return {validate,norm,D,constraints,primitive};
 }
 function elementaryCalculus(expression,variable="x",operation="derivative"){
  const k=make();k.need(typeof variable==="string"&&/^[A-Za-z_][A-Za-z_0-9]{0,31}$/.test(variable)&&["derivative","integral"].includes(operation),"invalid analytic operation");
  const e=ops(k,variable);e.validate(expression);const domain=e.constraints(expression);
  let normalized;try{normalized=e.norm(expression)}catch(err){if(err.message==="zero divisor")return {status:"EMPTY_DOMAIN",variable,operation,nonzero:domain};throw err}
  if(domain.some(x=>{const n=e.norm(x);return n[0]==="q"&&k.read(n[1])[0]===0n}))return {status:"EMPTY_DOMAIN",variable,operation,nonzero:domain};
  const result=operation==="derivative"?e.D(normalized):e.primitive(normalized);
  if(!result)return {status:"UNSUPPORTED_INTEGRAL",variable,operation,nonzero:domain};
  e.validate(result);
  return {schema:"ame-elementary-v1",status:"TRANSFORMED",variable,operation,expression:normalized,result,nonzero:domain,constantOfIntegration:operation==="integral"?"ARBITRARY_FUNCTION_INDEPENDENT_OF_VARIABLE":null};
 }
 return {elementaryCalculus};
}
export const {elementaryCalculus}=elementary(exactToolkit);
