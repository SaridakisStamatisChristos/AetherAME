function createChecker(){
  // Deliberately separate from kernel.js: precedence climbing, monomial strings,
  // coefficient pairs as records, repeated multiplication, independent limits.
  const cap={source:4096,tokens:512,depth:64,degree:64,terms:512,bits:4096,work:2000000};
  class Rejected extends Error {}
  class Exhausted extends Error {}
  const need=(condition,message)=>{if(!condition)throw new Rejected(message)};
  const limit=(condition,message)=>{if(!condition)throw new Exhausted(message)};
  const zero={n:0n,d:1n},one={n:1n,d:1n};
  function rational(n,d=1n){
    need(d!==0n,"zero divisor");if(d<0n){n=-n;d=-d}
    let a=n<0n?-n:n,b=d;while(b!==0n){const t=a%b;a=b;b=t}
    n/=a;d/=a;limit((n<0n?-n:n).toString(2).length<=cap.bits&&d.toString(2).length<=cap.bits,"coefficient budget");return {n,d};
  }
  const plus=(a,b)=>rational(a.n*b.d+b.n*a.d,a.d*b.d);
  const times=(a,b)=>rational(a.n*b.n,a.d*b.d);
  const neg=a=>({n:-a.n,d:a.d});
  const fmt=a=>a.d===1n?String(a.n):`${a.n}/${a.d}`;
  const cmp=(a,b)=>a<b?-1:a>b?1:0;
  function scan(s){
    need(typeof s==="string","not text");limit(s.length<=cap.source,"source budget");
    let plain="",sup=false;const digits="⁰¹²³⁴⁵⁶⁷⁸⁹";
    for(const c of s){const digit=digits.indexOf(c);if(digit>=0){plain+=(sup?"":"^")+digit;sup=true}else{plain+=c==="−"?"-":c==="×"?"*":c;sup=false}}
    const ts=[];let i=0;
    while(i<plain.length){
      const c=plain[i];if(/\s/u.test(c)){i++;continue}
      const begin=i;
      if(/[0-9]/.test(c)){while(i<plain.length&&/[0-9]/.test(plain[i]))i++;ts.push({kind:"num",text:plain.slice(begin,i)})}
      else if(/[A-Za-z_]/.test(c)){while(i<plain.length&&/[A-Za-z_0-9]/.test(plain[i]))i++;ts.push({kind:"var",text:plain.slice(begin,i)})}
      else if("+-*/^()=".includes(c)){ts.push({kind:c,text:c});i++}
      else throw new Rejected("invalid character");
      limit(ts.length<=cap.tokens,"token budget");
    }
    ts.push({kind:"end"});return ts;
  }
  function calculate(source){
    let work=0;const tick=()=>limit(++work<=cap.work,"work budget");
    const ts=scan(source);let i=0;
    const pk=()=>ts[i]?.kind, pop=()=>ts[i++];
    // A monomial is the sorted list of variable names, with multiplicity.
    // NUL separators are impossible in the input grammar.
    const empty="";
    const names=k=>k===""?[]:k.split("\0");
    const constant=v=>v.n===0n?new Map():new Map([[empty,v]]);
    function accumulate(out,k,v){tick();const a=plus(out.get(k)||zero,v);if(a.n===0n)out.delete(k);else out.set(k,a);limit(out.size<=cap.terms,"term budget")}
    function combine(a,b,subtract=false){const out=new Map(a);for(const [k,v] of b)accumulate(out,k,subtract?neg(v):v);return out}
    function product(a,b){const out=new Map();for(const [x,u] of a)for(const [y,v] of b){tick();const list=names(x).concat(names(y)).sort(cmp);limit(list.length<=cap.degree,"degree budget");accumulate(out,list.join("\0"),times(u,v))}return out}
    function scale(a,v){const out=new Map();for(const [k,c] of a)accumulate(out,k,times(c,v));return out}
    const precedence={"+":10,"-":10,"*":20,"/":20,"^":40};
    function expr(min=0,depth=0){
      limit(depth<=cap.depth,"depth budget");tick();const t=pop();need(t,"missing operand");let a;
      if(t.kind==="num")a=constant(rational(BigInt(t.text)));
      else if(t.kind==="var")a=new Map([[t.text,one]]);
      else if(t.kind==="("){a=expr(0,depth+1);need(pk()===")","missing )");pop()}
      else if(t.kind==="+"||t.kind==="-"){a=expr(30,depth+1);if(t.kind==="-")a=scale(a,neg(one));return tail(a,min,depth)}
      else throw new Rejected("expected operand");
      return tail(a,min,depth);
    }
    function tail(a,min,depth){
      let powered=false;
      while(Object.hasOwn(precedence,pk())&&precedence[pk()]>=min){
        const op=pop().kind;
        if(op==="^"){
          need(!powered,"chained powers unsupported");powered=true;const e=pop();need(e?.kind==="num","literal exponent required");const n=BigInt(e.text);limit(n<=BigInt(cap.degree),"power budget");
          let p=constant(one);for(let j=0;j<Number(n);j++)p=product(p,a);a=p;continue;
        }
        powered=false;const b=expr(precedence[op]+1,depth);
        if(op==="+")a=combine(a,b);
        else if(op==="-")a=combine(a,b,true);
        else if(op==="*")a=product(a,b);
        else {need(b.size===1&&b.has(empty),"nonconstant or zero divisor");const c=b.get(empty);a=scale(a,rational(c.d,c.n))}
      }
      return a;
    }
    let p=expr();const equality=pk()==="=";if(equality){pop();p=combine(p,expr(),true)}need(pk()==="end","trailing tokens");
    const output=[...p].map(([key,v])=>{const powers=[];for(const name of names(key)){if(powers.at(-1)?.[0]===name)powers.at(-1)[1]++;else powers.push([name,1])}return {powers,coefficient:fmt(v)}}).sort((a,b)=>cmp(JSON.stringify(a.powers),JSON.stringify(b.powers)));
    function witnessValid(w){
      if(w===null)return true; // Nonzero canonical polynomial is sufficient.
      if(!fields(w,["assignment","difference"])||!record(w.assignment)||typeof w.difference!=="string")return false;
      const vars=[...new Set([...p.keys()].flatMap(names))].sort(cmp);
      if(!fields(w.assignment,vars))return false;
      const values=new Map();
      for(const v of vars){const value=w.assignment[v];if(typeof value!=="string"||! /^(0|[1-9][0-9]?)$/.test(value)||BigInt(value)>64n)return false;values.set(v,BigInt(value))}
      let sum=zero;for(const [k,c] of p){let n=1n;for(const v of names(k)){tick();n*=values.get(v)}sum=plus(sum,times(c,rational(n)))}
      return sum.n!==0n&&fmt(sum)===w.difference;
    }
    return {equality,output,witnessValid};
  }
  function record(o){return o!==null&&typeof o==="object"&&!Array.isArray(o)}
  function fields(o,keys){if(!record(o))return false;const a=Object.keys(o).sort(cmp),b=[...keys].sort(cmp);return a.length===b.length&&a.every((v,i)=>v===b[i])}
  function sameTerms(expected,actual){
    if(!Array.isArray(actual)||expected.length!==actual.length)return false;
    return expected.every((t,i)=>{const a=actual[i];return fields(a,["powers","coefficient"])&&a.coefficient===t.coefficient&&Array.isArray(a.powers)&&a.powers.length===t.powers.length&&t.powers.every((v,j)=>Array.isArray(a.powers[j])&&a.powers[j].length===2&&a.powers[j][0]===v[0]&&a.powers[j][1]===v[1])});
  }
  // Accept JSON-compatible certificate data. No invocation of the producer.
  // Three-valued outcome prevents resource exhaustion being reported as falsity.
  function check(source,certificate){
    try{
      const {equality,output,witnessValid}=calculate(source);
      if(!record(certificate)||certificate.schema!=="ame-v1")return {status:"INVALID"};
      let valid;
      if(!equality)valid=fields(certificate,["schema","status","normalForm"])&&certificate.status==="NORMALIZED"&&sameTerms(output,certificate.normalForm);
      else {
        const nonzero=output.length>0;
        const keys=["schema","status","domain","difference",...(nonzero?["witness"]:[])];
        valid=fields(certificate,keys)&&certificate.status===(nonzero?"NON_IDENTITY":"IDENTITY")&&certificate.domain==="Q[variables]"&&sameTerms(output,certificate.difference)&&(!nonzero||witnessValid(certificate.witness));
      }
      return {status:valid?"VALID":"INVALID"};
    }catch(error){if(error instanceof Exhausted)return {status:"INCONCLUSIVE",reason:error.message};if(error instanceof Rejected)return {status:"INVALID",reason:error.message};return {status:"INCONCLUSIVE",reason:"checker failure"}}
  }
  function inspectPolynomial(source){
    try{
      const {equality,output}=calculate(source);
      if(!equality)return {status:"COMPUTED",certificate:{schema:"ame-v1",status:"NORMALIZED",normalForm:output}};
      const nonzero=output.length>0;
      return {status:"COMPUTED",certificate:{schema:"ame-v1",status:nonzero?"NON_IDENTITY":"IDENTITY",domain:"Q[variables]",difference:output,...(nonzero?{witness:null}:{})}};
    }catch(error){return {status:error instanceof Rejected?"INVALID_INPUT":"INCONCLUSIVE",reason:error.message||"checker failure"}}
  }
  return Object.freeze({check,inspectPolynomial});
}

export const {check,inspectPolynomial} = createChecker();
