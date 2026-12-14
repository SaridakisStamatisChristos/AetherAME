function createLogic(){
 const LIMIT=Object.freeze({depth:32,formulaNodes:256,atoms:10,assumptions:64,proofNodes:2048,source:4096,work:2000000});
 class LogicError extends Error{constructor(message){super(message);this.name="LogicError"}}
 class LogicLimit extends Error{constructor(message){super(message);this.name="LogicLimit"}}
 const require=(ok,m)=>{if(!ok)throw new LogicError(m)};
 const cap=(ok,m)=>{if(!ok)throw new LogicLimit(m)};
 const key=f=>JSON.stringify(f);
 function validate(f){
  let count=0;
  function walk(x,d){
   cap(++count<=LIMIT.formulaNodes&&d<=LIMIT.depth,"formula budget");
   require(Array.isArray(x)&&typeof x[0]==="string","invalid proposition");
   const tag=x[0];
   if(tag==="atom"){require(x.length===2&&typeof x[1]==="string"&&/^[A-Za-z_][A-Za-z_0-9]{0,63}$/.test(x[1]),"invalid atom");return}
   if(tag==="eq"){require(x.length===2&&typeof x[1]==="string"&&x[1].length>0&&x[1].length<=LIMIT.source,"invalid polynomial proposition");return}
   if(tag==="true"||tag==="false"){require(x.length===1,"invalid constant");return}
   if(tag==="not"){require(x.length===2,"invalid negation");walk(x[1],d+1);return}
   require(["and","or","imp"].includes(tag)&&x.length===3,"invalid connective");walk(x[1],d+1);walk(x[2],d+1);
  }
  walk(f,0);return f;
 }
 function sequent(premises,goal){
  require(Array.isArray(premises),"invalid premises");cap(premises.length<=LIMIT.assumptions,"assumption budget");
  premises.forEach(validate);validate(goal);
 }
 function atomKeys(fs){
  const found=new Set();
  function visit(f){if(f[0]==="atom"||f[0]==="eq"){found.add(key(f));cap(found.size<=LIMIT.atoms,"atom budget");return}if(f[0]==="not")visit(f[1]);else if(f.length===3){visit(f[1]);visit(f[2])}}
  fs.forEach(visit);return [...found].sort();
 }
 function tickBudget(){let work=0;return ()=>cap(++work<=LIMIT.work,"logic work budget")}
 const same=(a,b)=>key(a)===key(b);
 return {LIMIT,LogicError,LogicLimit,require,cap,key,same,validate,sequent,atomKeys,tickBudget};
}
export const logic=createLogic();
