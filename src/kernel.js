function createKernel() {
  const limits=Object.freeze({input:4096,tokens:512,depth:64,degree:64,terms:512,bits:4096,work:200000});
  class DomainError extends Error { constructor(message){super(message);this.name="DomainError";} }
  class LimitError extends Error { constructor(message){super(message);this.name="LimitError";} }
  const fail=(m)=>{throw new DomainError(m)};
  const bound=(v,m)=>{if(!v)throw new LimitError(m)};
  function gcd(a,b){a=a<0n?-a:a;b=b<0n?-b:b;while(b)[a,b]=[b,a%b];return a}
  function q(n,d=1n){if(!d)fail("division by zero");if(d<0n){n=-n;d=-d}const g=gcd(n,d);n/=g;d/=g;bound((n<0n?-n:n).toString(2).length<=limits.bits && d.toString(2).length<=limits.bits,"coefficient limit");return [n,d]}
  const qa=(a,b)=>q(a[0]*b[1]+b[0]*a[1],a[1]*b[1]);
  const qm=(a,b)=>q(a[0]*b[0],a[1]*b[1]);
  const qn=a=>[-a[0],a[1]];
  const qs=a=>a[1]===1n?String(a[0]):`${a[0]}/${a[1]}`;
  const one=q(1n),zero=q(0n);
  function budget(){let work=0;return (n=1)=>{work+=n;bound(work<=limits.work,"work limit")}}
  function tokenize(source){
    if(typeof source!=="string")fail("expected text");bound(source.length<=limits.input,"input limit");
    source=source.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/gu,s=>"^"+[...s].map(c=>"⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(c)).join("")).replace(/−/g,"-").replace(/×/g,"*");
    const re=/\s+|[0-9]+|[A-Za-z_][A-Za-z_0-9]*|[+\-*/^()=]/gy;let pos=0,ts=[];
    while(pos<source.length){re.lastIndex=pos;const m=re.exec(source);if(!m)fail(`invalid token at ${pos}`);pos=re.lastIndex;if(!/^\s/.test(m[0])){ts.push(m[0]);bound(ts.length<=limits.tokens,"token limit")}}
    ts.push("<end>");return ts;
  }
  function parse(source){
    const ts=tokenize(source);let i=0;
    const take=()=>ts[i++],peek=()=>ts[i],eat=t=>peek()===t?(i++,true):false;
    const num=t=>/^[0-9]+$/.test(t);
    function atom(d){bound(d<=limits.depth,"nesting limit");const t=take();if(num(t))return {type:"integer",value:t};if(/^[A-Za-z_]/.test(t))return {type:"variable",name:t};if(t==="("){const x=add(d+1);if(!eat(")"))fail("expected closing parenthesis");return x}fail("expected atom")}
    function power(d){let a=atom(d);if(eat("^")){const t=take();if(!num(t))fail("exponent must be a nonnegative integer literal");const n=BigInt(t);bound(n<=BigInt(limits.degree),"exponent limit");a={type:"power",base:a,exponent:Number(n)}}return a}
    function unary(d){bound(d<=limits.depth,"nesting limit");if(eat("+"))return unary(d+1);if(eat("-"))return {type:"negate",arg:unary(d+1)};return power(d)}
    function mul(d){let a=unary(d);while(["*","/"].includes(peek())){const op=take();a={type:"binary",op,left:a,right:unary(d)}}return a}
    function add(d){let a=mul(d);while(["+","-"].includes(peek())){const op=take();a={type:"binary",op,left:a,right:mul(d)}}return a}
    const left=add(0);const right=eat("=")?add(0):null;if(peek()!=="<end>")fail("unexpected trailing token");
    return {type:right?"equality":"expression",left,right};
  }
  // Canonical key: sorted JSON array of [variable, exponent] pairs.
  const key0="[]";
  const constant=a=>a[0]===0n?new Map():new Map([[key0,a]]);
  const variable=name=>new Map([[JSON.stringify([[name,1]]),one]]);
  function insert(p,k,v,tick){tick();const c=qa(p.get(k)||zero,v);if(c[0]===0n)p.delete(k);else p.set(k,c);bound(p.size<=limits.terms,"term limit")}
  function add(a,b,tick,sign=1){const p=new Map(a);for(const [k,v] of b)insert(p,k,sign===1?v:qn(v),tick);return p}
  function keyMul(a,b){const m=new Map(JSON.parse(a));for(const [v,e] of JSON.parse(b))m.set(v,(m.get(v)||0)+e);const pairs=[...m].sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);bound(pairs.reduce((n,p)=>n+p[1],0)<=limits.degree,"degree limit");return JSON.stringify(pairs)}
  function mul(a,b,tick){const p=new Map();for(const [ka,va] of a)for(const [kb,vb] of b){tick();insert(p,keyMul(ka,kb),qm(va,vb),tick)}return p}
  function normalize(ast,tick){
    tick();
    switch(ast.type){
      case "integer":return constant(q(BigInt(ast.value)));
      case "variable":return variable(ast.name);
      case "negate":return add(new Map(),normalize(ast.arg,tick),tick,-1);
      case "power":{let b=normalize(ast.base,tick),n=ast.exponent,p=constant(one);while(n){if(n%2)p=mul(p,b,tick);n=Math.floor(n/2);if(n)b=mul(b,b,tick)}return p}
      case "binary":{const a=normalize(ast.left,tick),b=normalize(ast.right,tick);if(ast.op==="+")return add(a,b,tick);if(ast.op==="-")return add(a,b,tick,-1);if(ast.op==="*")return mul(a,b,tick);
        if(!b.size)fail("division by zero");if(b.size!==1||!b.has(key0))fail("division by nonconstant polynomial is outside the domain");const c=b.get(key0);return mul(a,constant(q(c[1],c[0])),tick)}
      default:fail("unknown AST node");
    }
  }
  function serialize(p){return [...p].sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0).map(([k,v])=>({powers:JSON.parse(k),coefficient:qs(v)}))}
  function vars(p){return [...new Set([...p.keys()].flatMap(k=>JSON.parse(k).map(([v])=>v)))].sort()}
  function specialize(p,name,value,tick){const out=new Map();for(const [k,c] of p){const powers=JSON.parse(k),idx=powers.findIndex(([v])=>v===name);let z=c;if(idx>=0){z=qm(c,q(value**BigInt(powers[idx][1])));powers.splice(idx,1)}insert(out,JSON.stringify(powers),z,tick)}return out}
  function findWitness(p,tick){
    const assignment=Object.create(null);let residual=p;
    for(const name of vars(p)){let found=false;const degree=Math.max(0,...[...residual.keys()].map(k=>JSON.parse(k).find(([v])=>v===name)?.[1]||0));
      for(let j=0;j<=degree;j++){const v=specialize(residual,name,BigInt(j),tick);if(v.size){assignment[name]=String(j);residual=v;found=true;break}}
      if(!found)throw new Error("nonzero polynomial specialization invariant failed");
    }
    return {assignment:{...assignment},difference:qs(residual.get(key0))};
  }
  function analyze(source){
    const tick=budget(),ast=parse(source),left=normalize(ast.left,tick);
    if(!ast.right)return {schema:"ame-v1",status:"NORMALIZED",normalForm:serialize(left)};
    const right=normalize(ast.right,tick),diff=add(left,right,tick,-1);
    const result={schema:"ame-v1",status:diff.size?"NON_IDENTITY":"IDENTITY",domain:"Q[variables]",difference:serialize(diff)};
    if(diff.size){try{result.witness=findWitness(diff,tick)}catch(e){if(!(e instanceof LimitError))throw e;result.witness=null}}
    return result;
  }
  // Replay checks the entire result against the bounded trusted kernel, not arbitrary supplied axioms.
  function verify(source,certificate){try{const expected=analyze(source);function equal(a,b){if(a===b)return true;if(!a||!b||typeof a!=="object"||typeof b!=="object"||Array.isArray(a)!==Array.isArray(b)||(Array.isArray(a)&&a.length!==b.length))return false;const ak=Object.keys(a).sort(),bk=Object.keys(b).sort();return ak.length===bk.length&&ak.every((k,i)=>k===bk[i]&&equal(a[k],b[k]))}return equal(expected,certificate)}catch{return false}}
  return Object.freeze({parse,analyze,verify,limits,DomainError,LimitError});
}

export const {parse, analyze, verify, limits, DomainError, LimitError} = createKernel();
