import {solveExponentialIntegral} from "./exponential-integral.js";
import {exactToolkit} from "./exact-tools.js";
import {elementaryCalculus} from "./elementary-calculus.js";
import {verifyElementaryCalculus} from "./elementary-checker.js";
function advancedIntegration(make,base,verify){
 const Q=s=>["q",String(s)],V=x=>["var",x],A=(...xs)=>xs.length===0?Q("0"):xs.length===1?xs[0]:["add",...xs],M=(...xs)=>xs.length===0?Q("1"):xs.length===1?xs[0]:["mul",...xs],P=(x,n)=>n===0?Q("1"):n===1?x:["pow",x,n],neg=x=>M(Q("-1"),x);
 function integrateElementary(expression,variable="x"){
  try{
   const k=make(),{read,q,fmt,Z,O,need,pAdd,pMul,pPow,pScale,deriv,div,neg:qn}=k,x=V(variable);
   let count=0;function validate(t,d=0){if(++count>512||d>40)throw new k.BudgetError("analytic AST budget");need(Array.isArray(t),"invalid AST");const [tag,a,b]=t;
    if(tag==="q"){need(t.length===2,"bad constant");read(a);return}
    if(tag==="var"){need(t.length===2&&typeof a==="string"&&/^[A-Za-z_][A-Za-z_0-9]{0,31}$/.test(a),"invalid variable");return}
    if(["sin","cos","exp","logabs","atan"].includes(tag)){need(t.length===2,"bad function");validate(a,d+1);return}
    if(tag==="pow"){need(t.length===3&&Number.isInteger(b)&&Math.abs(b)<=64,"bad exponent");validate(a,d+1);return}
    need(["add","mul"].includes(tag)&&t.length>=3&&t.length<=65,"invalid operation");Array.from(t.slice(1)).forEach(a=>validate(a,d+1))
   }validate(expression);
   const domain=new Map();function collect(t){const [tag,a,b]=t;if(tag==="pow"&&b<0||tag==="logabs")domain.set(JSON.stringify(a),a);if(["add","mul"].includes(tag))t.slice(1).forEach(collect);else if(tag==="pow"||["sin","cos","exp","logabs","atan"].includes(tag))collect(a)}collect(expression);
   const prior=base(expression,variable,"integral");
   if(prior.status==="EMPTY_DOMAIN")return prior;
   if(prior.status==="TRANSFORMED"&&verify(expression,variable,"integral",prior).status==="VALID")return {...prior,verification:{status:"VALID"},strategy:"BASE"};
   function poly(t){
    const [tag,a,b]=t;if(tag==="q"){const c=read(a);return c[0]?[c]:[]}if(tag==="var")return a===variable?[Z,O]:null;
    if(tag==="pow"&&b>=0&&b<=12){const p=poly(a);return p?pPow(p,b):null}
    if(["add","mul"].includes(tag)){let r=tag==="add"?[]:[O];for(const u of t.slice(1)){const p=poly(u);if(p===null)return null;r=(tag==="add"?pAdd:pMul)(r,p);if(r.length>13)return null}return r}
    return null;
   }
   function ast(p){return A(...p.flatMap((c,i)=>!c[0]?[]:[i===0?Q(fmt(c)):c[0]===c[1]?P(x,i):M(Q(fmt(c)),P(x,i))]))}
   const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
   function integrate(t,depth=0){
    if(depth>10)return null;const p=poly(t);if(p!==null)return ast(p.length?[Z,...p.map((c,i)=>div(c,q(BigInt(i+1))))]:[]);
    if(t[0]==="add"){const r=t.slice(1).map(z=>integrate(z,depth+1));return r.every(Boolean)?A(...r):null}
    const factors=t[0]==="mul"?t.slice(1):[t];
    // Integrate a polynomial times an affine exponential, sine or cosine.
    for(let i=0;i<factors.length;i++){
     const [tag,g]=factors[i];if(!["exp","sin","cos"].includes(tag))continue;
     const a=poly(g),p=poly(M(...factors.filter((_,j)=>j!==i)));
     if(tag==="exp"&&a&&a.length>2&&p!==null){const r=solveExponentialIntegral(k.out(p),k.out(a));if(r.status==="INTEGRATED")return M(ast(k.poly(r.coefficient)),["exp",g]);}
     if(!a||a.length!==2||!a[1][0]||p===null||p.length>5)continue;
     const slope=a[1];let term=p,scale=div(O,slope),terms=[],kind=tag;
     for(let j=0;term.length;j++){
      // Primitive cycle: exp -> exp; sin -> -cos; cos -> sin.
      let sign=1;if(kind==="sin"){kind="cos";sign=-1}else if(kind==="cos")kind="sin";
      const coefficient=pScale(term,sign===1?scale:qn(scale));
      terms.push(M(ast(coefficient),[kind,g]));
      term=deriv(term);scale=div(sign===1?qn(scale):scale,slope);
     }
     return A(...terms);
    }
    const [tag,g,n]=t;
    if(tag==="atan"){const a=poly(g);if(a&&a.length===2&&a[1][0])return M(Q(fmt(div(O,a[1]))),A(M(g,t),M(Q("-1/2"),["logabs",A(Q("1"),P(g,2))])))}
    // sin² and cos²: use the unit-circle identity, not numerical matching.
    if(tag==="pow"&&n===2&&["sin","cos"].includes(g[0])){const a=poly(g[1]);if(a&&a.length===2&&a[1][0])return M(Q(fmt(div(q(1n,2n),a[1]))),A(g[1],M(Q(g[0]==="sin"?"-1":"1"),["sin",g[1]],["cos",g[1]])))}
    if(factors.length===2){
     const [u,v]=factors;for(const [a,b] of [[u,v],[v,u]]){
      if(a[0]==="sin"&&b[0]==="pow"&&b[2]===-1&&b[1][0]==="cos"&&same(a[1],b[1][1])){const p=poly(a[1]);if(p&&p.length===2&&p[1][0])return M(Q(fmt(div(q(-1n),p[1]))),["logabs",b[1]])}
      if(a[0]==="cos"&&b[0]==="pow"&&b[2]===-1&&b[1][0]==="sin"&&same(a[1],b[1][1])){const p=poly(a[1]);if(p&&p.length===2&&p[1][0])return M(Q(fmt(div(O,p[1]))),["logabs",b[1]])}
      if(a[0]==="sin"&&b[0]==="cos"&&same(a[1],b[1])){const p=poly(a[1]);if(p&&p.length===2&&p[1][0])return M(Q(fmt(div(q(1n,2n),p[1]))),P(a,2))}
     }
    }
    // Affine inverse quadratic; positivity checked independently.
    if(tag==="pow"&&n===-1&&g[0]==="add"&&g.length===3){const p=g.slice(1).find(z=>z[0]==="pow"&&z[2]===2),one=g.slice(1).find(z=>z[0]==="q"&&read(z[1])[0]===read(z[1])[1]);if(p&&one){const a=poly(p[1]);if(a&&a.length===2&&a[1][0])return M(Q(fmt(div(O,a[1]))),["atan",p[1]])}}
    // Substitution against polynomial chain derivatives, up to rational scale.
    for(let i=0;i<factors.length;i++){
     const f=factors[i],[tag,g,n]=f;if(!["exp","sin","cos","pow"].includes(tag))continue;
     const inner=poly(g),outer=poly(M(...factors.filter((_,j)=>j!==i)));if(inner===null||outer===null)continue;
     const d=deriv(inner);if(!d.length||d.length!==outer.length)continue;
     const c=div(outer.at(-1),d.at(-1));if(!k.pEq(outer,pScale(d,c)))continue;
     let prim;if(tag==="exp")prim=f;else if(tag==="sin")prim=neg(["cos",g]);else if(tag==="cos")prim=["sin",g];else if(n===-1)prim=["logabs",g];else if(n<64)prim=M(Q(fmt(q(1n,BigInt(n+1)))),P(g,n+1));
     if(prim)return M(Q(fmt(c)),prim);
    }
    const r=base(t,variable,"integral");return r.status==="TRANSFORMED"?r.result:null;
   }
   const result=integrate(expression);
   if(!result)return {status:"UNSUPPORTED_INTEGRAL",variable,nonzero:[...domain.values()]};
   const record={schema:"ame-elementary-v1",status:"TRANSFORMED",variable,operation:"integral",expression,result,nonzero:[...domain.values()],constantOfIntegration:"ARBITRARY_FUNCTION_INDEPENDENT_OF_VARIABLE"};
   const verification=verify(expression,variable,"integral",record);
   return verification.status==="VALID"?{...record,verification,strategy:"ADVANCED"}:{status:"INCONCLUSIVE",reason:"candidate not independently certified",verification,variable};
  }catch(e){return {status:"INCONCLUSIVE",reason:e.message,variable}}
 }
 return integrateElementary;
}
export const integrateElementary=advancedIntegration(exactToolkit,elementaryCalculus,verifyElementaryCalculus);
