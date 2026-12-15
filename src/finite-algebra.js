function finiteAlgebra(){
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 function validate(table,left,right){
  if(!Array.isArray(table)||table.length<1||table.length>12||!Array.from(table).every(row=>Array.isArray(row)&&row.length===table.length&&Array.from(row).every(v=>Number.isInteger(v)&&v>=0&&v<table.length)))throw Error("invalid finite operation table");
  const vars=new Set();let nodes=0;
  function walk(t,d=0){if(++nodes>128||d>20||!Array.isArray(t))throw Error("term budget or shape");
   if(t[0]==="v"&&t.length===2&&Number.isInteger(t[1])&&t[1]>=0&&t[1]<4){vars.add(t[1]);return}
   if(t[0]==="c"&&t.length===2&&Number.isInteger(t[1])&&t[1]>=0&&t[1]<table.length)return;
   if(t[0]==="op"&&t.length===3){walk(t[1],d+1);walk(t[2],d+1);return}throw Error("invalid term")}
  walk(left);walk(right);return [...vars].sort((a,b)=>a-b);
 }
 function assessFiniteLaw(table,left,right){
  try{const vars=validate(table,left,right),n=table.length,count=n**vars.length,env=Array(4).fill(0);
   function ev(t){return t[0]==="v"?env[t[1]]:t[0]==="c"?t[1]:table[ev(t[1])][ev(t[2])]}
   for(let i=0;i<count;i++){let j=i;for(const v of vars){env[v]=j%n;j=Math.floor(j/n)}
    const a=ev(left),b=ev(right);if(a!==b)return {schema:"ame-finite-law-v1",status:"REFUTED",left,right,variables:vars,assignments:i+1,witness:{values:vars.map(v=>env[v]),left:a,right:b}}}
   return {schema:"ame-finite-law-v1",status:"PROVED",left,right,variables:vars,assignments:count,witness:null};
  }catch(e){return {status:"INCONCLUSIVE",reason:e.message}}
 }
 function verifyFiniteLaw(table,record){
  try{const vars=validate(table,record.left,record.right),n=table.length;
   if(record.schema!=="ame-finite-law-v1"||!same(vars,record.variables))return {status:"INVALID"};
   // A second evaluator compiles expressions to stack instructions and uses
   // recursive enumeration, independent of the producer's radix loop.
   function compile(t){return t[0]==="op"?[...compile(t[1]),...compile(t[2]),["op"]]:[t]}
   const a=compile(record.left),b=compile(record.right),env=new Map();
   function execute(code){const stack=[];for(const [op,v] of code){if(op==="v")stack.push(env.get(v));else if(op==="c")stack.push(v);else{const r=stack.pop(),l=stack.pop();stack.push(table[l][r])}}return stack[0]}
   if(record.status==="REFUTED"){const w=record.witness;if(!Array.isArray(w?.values)||w.values.length!==vars.length||!Array.from(w.values).every(v=>Number.isInteger(v)&&v>=0&&v<n))return {status:"INVALID"};
    let rank=0,factor=1;vars.forEach((v,i)=>{env.set(v,w.values[i]);rank+=w.values[i]*factor;factor*=n});
    const l=execute(a),r=execute(b);if(l===r||l!==w.left||r!==w.right||record.assignments!==rank+1)return {status:"INVALID"};
    // The certificate claims the first failure in the specified enumeration.
    for(let i=0;i<rank;i++){let j=i;for(const v of vars){env.set(v,j%n);j=Math.floor(j/n)}if(execute(a)!==execute(b))return {status:"INVALID",reason:"not the first counterexample"}}
    return {status:"VALID"}}
   if(record.status!=="PROVED"||record.witness!==null||record.assignments!==n**vars.length)return {status:"INVALID"};
   function all(i){if(i===vars.length)return execute(a)===execute(b);for(let v=0;v<n;v++){env.set(vars[i],v);if(!all(i+1))return false}return true}
   return {status:all(0)?"VALID":"INVALID"};
  }catch(e){return {status:"INVALID",reason:e.message}}
 }
 function discoverFiniteLaws(table,{seed=42,terms=48,pairs=24}={}){
  if(!Number.isInteger(seed)||seed<0||seed>0xffffffff||!Number.isInteger(terms)||terms<8||terms>96||!Number.isInteger(pairs)||pairs<4||pairs>48)throw Error("discovery budget");
  const x=["v",0],y=["v",1],z=["v",2],op=(a,b)=>["op",a,b];validate(table,x,y);let state=seed>>>0;
  const rand=n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state*n/4294967296)};
  const pool=[x,y,z,op(x,y),op(y,x),op(x,x),op(op(x,y),z),op(x,op(y,z))],seen=new Set(pool.map(JSON.stringify));
  for(let i=0;i<terms*30&&pool.length<terms;i++){const t=op(pool[rand(pool.length)],pool[rand(pool.length)]),s=JSON.stringify(t);if(s.length<180&&!seen.has(s)){seen.add(s);pool.push(t)}}
  const groups=new Map(),entries=[],n=table.length;
  for(const t of pool){const env=[0,0,0],signature=[];function ev(t){return t[0]==="v"?env[t[1]]:table[ev(t[1])][ev(t[2])]}
   for(let i=0;i<n**3;i++){env[0]=i%n;env[1]=Math.floor(i/n)%n;env[2]=Math.floor(i/(n*n));signature.push(ev(t))}
   const s=signature.join(","),e={t,s};entries.push(e);if(!groups.has(s))groups.set(s,[]);groups.get(s).push(e)}
  const records=[],used=new Set();
  function add(a,b){const id=JSON.stringify([JSON.stringify(a),JSON.stringify(b)].sort());if(same(a,b)||used.has(id)||records.length>=pairs)return;used.add(id);const r=assessFiniteLaw(table,a,b);if(verifyFiniteLaw(table,r).status==="VALID")records.push(r)}
  for(const g of groups.values())for(let i=1;i<g.length&&records.length<Math.floor(pairs/2);i++)add(g[0].t,g[i].t);
  for(let i=0;i<pairs*100&&records.length<pairs;i++){const a=entries[rand(entries.length)],b=entries[rand(entries.length)];if(a.s!==b.s)add(a.t,b.t)}
  return {schema:"ame-finite-discovery-v1",table,config:{seed,terms,pairs},generated:pool.length,records,summary:{PROVED:records.filter(r=>r.status==="PROVED").length,REFUTED:records.filter(r=>r.status==="REFUTED").length,INCONCLUSIVE:0}};
 }
 function verifyFiniteDiscovery(r){try{return {status:r.schema==="ame-finite-discovery-v1"&&r.records.every(x=>verifyFiniteLaw(r.table,x).status==="VALID")&&same(r,discoverFiniteLaws(r.table,r.config))?"VALID":"INVALID"}}catch{return {status:"INVALID"}}}
 return {assessFiniteLaw,verifyFiniteLaw,discoverFiniteLaws,verifyFiniteDiscovery};
}
export const {assessFiniteLaw,verifyFiniteLaw,discoverFiniteLaws,verifyFiniteDiscovery}=finiteAlgebra();
