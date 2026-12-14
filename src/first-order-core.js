function firstOrderCore(){
 const key=x=>JSON.stringify(x),same=(a,b)=>key(a)===key(b),F=["false"];
 const name=x=>typeof x==="string"&&/^[A-Za-z_][A-Za-z_0-9]{0,63}$/.test(x);
 class Invalid extends Error{} class Exhausted extends Error{}
 const need=(x,m)=>{if(!x)throw new Invalid(m)},cap=(x,m)=>{if(!x)throw new Exhausted(m)};
 function validate(f){
  let count=0;function budget(d){cap(++count<=512&&d<=40,"formula budget")}
  function term(t,b,d){budget(d);need(Array.isArray(t),"invalid term");
   if(t[0]==="bound"){need(t.length===2&&Number.isInteger(t[1])&&t[1]>=0&&t[1]<b,"unbound variable");return}
   if(t[0]==="const"){need(t.length===2&&name(t[1]),"bad constant");return}
   need(t[0]==="fn"&&name(t[1])&&t.length>=3&&t.length<=10,"bad function");Array.from(t.slice(2)).forEach(x=>term(x,b,d+1));
  }
  function walk(x,b,d){budget(d);need(Array.isArray(x),"invalid formula");const tag=x[0];
   if(tag==="true"||tag==="false"){need(x.length===1,"bad constant formula");return}
   if(tag==="pred"){need(name(x[1])&&x.length>=2&&x.length<=10,"bad predicate");Array.from(x.slice(2)).forEach(t=>term(t,b,d+1));return}
   if(tag==="eq"){need(x.length===3,"bad equality");term(x[1],b,d+1);term(x[2],b,d+1);return}
   if(tag==="forall"||tag==="exists"){need(x.length===2,"bad quantifier");walk(x[1],b+1,d+1);return}
   need(["and","or","imp"].includes(tag)&&x.length===3,"bad connective");walk(x[1],b,d+1);walk(x[2],b,d+1);
  }walk(f,0,0);return f;
 }
 function closedTerm(t){validate(["eq",t,t]);return t}
 function context(c){need(Array.isArray(c),"bad context");cap(c.length<=96,"context budget");Array.from(c).forEach(validate);return [...new Map(c.map(f=>[key(f),f])).values()].sort((a,b)=>key(a)<key(b)?-1:key(a)>key(b)?1:0)}
 const extend=(c,f)=>context([...c,f]),has=(c,f)=>c.some(x=>same(x,f));
 function instantiate(q,t){
  closedTerm(t);need(["forall","exists"].includes(q[0]),"not quantified");
  function term(x,d){if(x[0]==="bound")return x[1]===d?t:x[1]>d?["bound",x[1]-1]:x;if(x[0]==="fn")return [x[0],x[1],...x.slice(2).map(a=>term(a,d))];return x}
  function go(x,d){if(x[0]==="pred")return [x[0],x[1],...x.slice(2).map(a=>term(a,d))];if(x[0]==="eq")return ["eq",term(x[1],d),term(x[2],d)];if(x[0]==="forall"||x[0]==="exists")return [x[0],go(x[1],d+1)];if(x.length===3)return [x[0],go(x[1],d),go(x[2],d)];return x}
  return validate(go(q[1],0));
 }
 function constants(fs){const s=new Set();function visit(x){if(!Array.isArray(x))return;if(x[0]==="const")s.add(x[1]);for(const a of x)if(Array.isArray(a))visit(a)}fs.forEach(visit);return s}
 function candidates(fs){
  const found=new Map();function visit(x){if(!Array.isArray(x))return;if(x[0]==="const"||x[0]==="fn"){try{closedTerm(x);found.set(key(x),x)}catch(e){if(!(e instanceof Invalid))throw e}}for(const a of x)if(Array.isArray(a))visit(a)}
  fs.forEach(visit);const a=["const","w0"];if(!found.size)found.set(key(a),a);
  // Generate ground function terms from signatures present in quantified formulas.
  const sig=new Map();function scan(x){if(!Array.isArray(x))return;if(x[0]==="fn")sig.set(key([x[1],x.length-2]),[x[1],x.length-2]);for(const y of x)if(Array.isArray(y))scan(y)}fs.forEach(scan);
  const base=[...found.values()].slice(0,8);
  for(const [name,arity] of sig.values()){if(arity>3)continue;
   function generate(args){if(found.size>=24)return;if(args.length===arity){const t=["fn",name,...args];found.set(key(t),t);return}for(const t of base){generate([...args,t]);if(found.size>=24)break}}
   generate([]);
  }
  return [...found.values()].slice(0,24);
 }
 function replaceClosed(f,from,to){
  closedTerm(from);closedTerm(to);
  function term(x){if(same(x,from))return to;if(x[0]==="fn")return [x[0],x[1],...x.slice(2).map(term)];return x}
  function go(x){if(x[0]==="pred")return [x[0],x[1],...x.slice(2).map(term)];if(x[0]==="eq")return ["eq",term(x[1]),term(x[2])];if(x[0]==="forall"||x[0]==="exists")return [x[0],go(x[1])];if(x.length===3)return [x[0],go(x[1]),go(x[2])];return x}
  return validate(go(f));
 }
 return {key,same,F,Invalid,Exhausted,need,cap,validate,closedTerm,context,extend,instantiate,constants,candidates,replaceClosed,has};
}
export const fol=firstOrderCore();
