import {fol} from "./first-order-core.js";
import {verifyFirstOrder} from "./first-order-checker.js";
function firstOrderSearch(C,verifyFirstOrder){
 const {key,same,F,need,cap,validate,context,extend,instantiate,constants,candidates,replaceClosed,has,Invalid}=C;
 return function proveFirstOrder(premises,goal,options={}){
  try{
   const c=context(premises);validate(goal);const depth=options.depth??14,budget=options.budget??20000;need(Number.isInteger(depth)&&depth>=1&&depth<=32&&Number.isInteger(budget)&&budget>=1&&budget<=100000,"invalid search budget");
   let expanded=0;const path=new Set(),memo=new Map();
   function search(c,g,d,used=new Set()){
    cap(++expanded<=budget,"search work budget");if(d<0)return null;
    const id=key([c,g,[...used].sort()]);if(path.has(id))return null;if((memo.get(id)??-1)>=d)return null;
    path.add(id);const node=(rule,children=[],extra={})=>({context:c,goal:g,rule,children,...extra});
    const rec=(cc,gg,u=used)=>search(cc,gg,d-1,u);
    function fresh(){const names=constants([...c,g]);let i=0;while(names.has("e"+i))i++;return ["const","e"+i]}
    function unary(rule,cc,gg,extra,u=used){const p=rec(cc,gg,u);return p?node(rule,[p],extra):null}
    function binary(rule,c1,g1,c2,g2,extra){const a=rec(c1,g1);if(!a)return null;const b=rec(c2,g2);return b?node(rule,[a,b],extra):null}
    try{
     if(has(c,g))return node("assume");if(g[0]==="true")return node("truth");if(has(c,F))return node("false_left");if(g[0]==="eq"&&same(g[1],g[2]))return node("eq_refl");
     if(!d)return null;
     let r;
     if(g[0]==="and"&&(r=binary("and_right",c,g[1],c,g[2])))return r;
     if(g[0]==="imp"&&(r=unary("imp_right",extend(c,g[1]),g[2])))return r;
     if(g[0]==="forall"){const t=fresh();if((r=unary("forall_right",c,instantiate(g,t),{term:t})))return r}
     for(const a of c)if(a[0]==="and"&&(!has(c,a[1])||!has(c,a[2]))){if((r=unary("and_left",extend(extend(c,a[1]),a[2]),g,{principal:a})))return r}
     for(const a of c)if(a[0]==="exists"&&!used.has(key(a))){const t=fresh(),u=new Set(used);u.add(key(a));if((r=unary("exists_left",extend(c,instantiate(a,t)),g,{principal:a,term:t},u)))return r}
     for(const a of c)if(a[0]==="imp"&&has(c,a[1])&&!has(c,a[2])){if((r=binary("imp_left",c,a[1],extend(c,a[2]),g,{principal:a})))return r}
     for(const a of c)if(a[0]==="forall")for(const t of candidates([g,...c])){const f=instantiate(a,t);if(!has(c,f)&&(r=unary("forall_left",extend(c,f),g,{principal:a,term:t})))return r}
     if(g[0]==="exists")for(const t of candidates([...c,g]))if((r=unary("exists_right",c,instantiate(g,t),{term:t})))return r;
     if(g[0]==="or")for(const side of [1,2])if((r=unary("or_right",c,g[side],{side})))return r;
     for(const a of c)if(a[0]==="or"&&!has(c,a[1])&&!has(c,a[2]))if((r=binary("or_left",extend(c,a[1]),g,extend(c,a[2]),g,{principal:a})))return r;
     for(const a of c)if(a[0]==="eq")for(const target of c)for(const side of [1,2]){const f=replaceClosed(target,a[side],a[3-side]);if(!has(c,f)&&(r=unary("eq_left",extend(c,f),g,{principal:a,target,side})))return r}
     for(const a of c)if(a[0]==="imp"&&!has(c,a[2]))if((r=binary("imp_left",c,a[1],extend(c,a[2]),g,{principal:a})))return r;
     if(g[0]!=="false"&&!has(c,["imp",g,F])&&(r=unary("classical",extend(c,["imp",g,F]),F)))return r;
     memo.set(id,Math.max(d,memo.get(id)??0));return null;
    }finally{path.delete(id)}
   }
   const root=search(c,goal,depth);if(!root)return {status:"INCONCLUSIVE",reason:"bounded search exhausted",expanded};
   const nodes=[],seen=new Map();function emit(n){const {children,...rest}=n,parents=children.map(emit),record={...rest,parents},id=key(record);if(seen.has(id))return seen.get(id);cap(nodes.length<2048,"proof node limit");nodes.push(record);seen.set(id,nodes.length-1);return nodes.length-1}
   const rootId=emit(root),proof={schema:"ame-fol-v1",nodes,root:rootId};const verdict=verifyFirstOrder(premises,goal,proof);
   return verdict.status==="VALID"?{status:"PROVED",proof,expanded}:{status:"INCONCLUSIVE",reason:"verification "+verdict.reason,expanded};
  }catch(e){return {status:e instanceof Invalid?"INVALID_INPUT":"INCONCLUSIVE",reason:e.message}}
 };
}
export const proveFirstOrder=firstOrderSearch(fol,verifyFirstOrder);
