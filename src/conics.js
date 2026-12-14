import {exactToolkit} from "./exact-tools.js";
import {analyze} from "./kernel.js";
import {check} from "./checker.js";
function conicSystem(make,analyze,check){
 function input(k,terms,x,y){const {need,read,Z}=k;need(typeof x==="string"&&typeof y==="string"&&/^[A-Za-z_][A-Za-z_0-9]{0,31}$/.test(x)&&/^[A-Za-z_][A-Za-z_0-9]{0,31}$/.test(y)&&x!==y,"invalid coordinates");const c=[Z,Z,Z,Z,Z,Z],indices=new Map([["2,0",0],["1,1",1],["0,2",2],["1,0",3],["0,1",4],["0,0",5]]);
  for(const term of terms){let i=0,j=0;for(const [v,e] of term.powers){need(v===x||v===y,"unexpected variable");if(v===x)i=e;else j=e}const index=indices.get(i+","+j);need(index!==undefined,"not a quadratic conic");c[index]=read(term.coefficient)}return c;}
 function transform(k,p,o,M){
  const {Z,T,add,mul}=k,[a,b,c,d,e,f]=p,[h,l]=o,[[u,v],[w,z]]=M;
  const sum=(...v)=>v.reduce(add,Z),prod=(...v)=>v.reduce(mul,k.O),sq=x=>mul(x,x);
  return [
   sum(prod(a,sq(u)),prod(b,u,w),prod(c,sq(w))),
   sum(prod(T,a,u,v),prod(b,u,z),prod(b,v,w),prod(T,c,w,z)),
   sum(prod(a,sq(v)),prod(b,v,z),prod(c,sq(z))),
   sum(prod(T,a,h,u),prod(b,h,w),prod(b,l,u),prod(T,c,l,w),prod(d,u),prod(e,w)),
   sum(prod(T,a,h,v),prod(b,h,z),prod(b,l,v),prod(T,c,l,z),prod(d,v),prod(e,z)),
   sum(prod(a,sq(h)),prod(b,h,l),prod(c,sq(l)),prod(d,h),prod(e,l),f)
  ];
 }
 function canonicalize(k,p){
  const {Z,O,T,neg,add,mul,div}=k;let o=[Z,Z],M=[[O,Z],[Z,O]],c=p;
  function step(shift,B){
   o=o.map((v,i)=>add(v,add(mul(M[i][0],shift[0]),mul(M[i][1],shift[1]))));
   M=M.map(row=>B[0].map((_,j)=>add(mul(row[0],B[0][j]),mul(row[1],B[1][j]))));
   c=transform(k,p,o,M);
  }
  const I=[[O,Z],[Z,O]];
  if(!c[0][0]&&c[2][0])step([Z,Z],[[Z,O],[O,Z]]);
  if(!c[0][0]&&c[1][0])step([Z,Z],[[O,O],[O,neg(O)]]);
  if(c[0][0]){
   if(c[1][0])step([Z,Z],[[O,div(neg(c[1]),mul(T,c[0]))],[Z,O]]);
   if(c[3][0])step([div(neg(c[3]),mul(T,c[0])),Z],I);
   if(c[2][0]&&c[4][0])step([Z,div(neg(c[4]),mul(T,c[2]))],I);
   else if(!c[2][0]&&c[4][0]&&c[5][0])step([Z,div(neg(c[5]),c[4])],I);
  }else if(c[3][0]||c[4][0]){
   if(!c[4][0])step([Z,Z],[[Z,O],[O,Z]]);
   if(c[3][0])step([Z,Z],[[O,Z],[div(neg(c[3]),c[4]),O]]);
   if(c[5][0])step([Z,div(neg(c[5]),c[4])],I);
  }
  return {o,M,c};
 }
 function classifyCanonical(k,c){
  const [a,b,d,l,e,f]=c,{need,sign}=k;need(!b[0]&&!l[0]&&(!d[0]||!e[0]),"not diagonal canonical form");
  const sa=sign(a),sd=sign(d),sf=sign(f);
  if(!sa&&!sd)return e[0]?"LINE":sf?"EMPTY":"PLANE";
  need(sa,"missing first pivot");
  if(sd){if(sa!==sd)return sf?"HYPERBOLA":"INTERSECTING_LINES";return !sf?"POINT":sa!==sf?"ELLIPSE":"EMPTY";}
  if(e[0])return "PARABOLA";return !sf?"DOUBLE_LINE":sa!==sf?"PARALLEL_LINES":"EMPTY";
 }
 // Independent direct discriminant/rank classification of the original equation.
 function classifyOriginal(k,p){
  const {Z,T,sign,add,sub,mul,div}=k,[a,b,c,d,e,f]=p;
  if(!a[0]&&!b[0]&&!c[0])return d[0]||e[0]?"LINE":f[0]?"EMPTY":"PLANE";
  const delta=sub(mul(mul(k.q(4n),a),c),mul(b,b));
  // 4*determinant of the homogeneous symmetric 3x3 form.
  const det=add(sub(sub(mul(delta,f),mul(a,mul(e,e))),mul(c,mul(d,d))),mul(b,mul(d,e)));
  if(sign(delta)<0)return det[0]?"HYPERBOLA":"INTERSECTING_LINES";
  if(sign(delta)>0)return !det[0]?"POINT":sign(det)!==sign(a)?"ELLIPSE":"EMPTY";
  if(det[0])return "PARABOLA";
  // rank one: one nonzero diagonal pivot necessarily exists.
  const A=a[0]?a:c,D=a[0]?d:e,discriminant=sub(mul(D,D),mul(k.q(4n),mul(A,f)));
  return sign(discriminant)>0?"PARALLEL_LINES":sign(discriminant)<0?"EMPTY":"DOUBLE_LINE";
 }
 function mapSpec(k,c,kind){
  const {Z,O,T,neg,div,fmt,sign}=k,[a,,b,,e,f]=c;
  const p=(...v)=>{while(v.length&&!v.at(-1)[0])v.pop();return v.map(fmt)};
  const map=(radicand,den,u,v,coverage,excluded=[],signs=[1])=>({radicand:fmt(radicand),denominator:den,canonicalNumerators:{u,v},radicalSigns:signs,coverage,excluded});
  const one=p(O),t=p(Z,O),z=[];
  if(kind==="LINE"||kind==="DOUBLE_LINE")return kind==="LINE"?map(Z,one,[t,z],[z,z],"ALL_REAL_POINTS"):map(Z,one,[z,z],[t,z],"ALL_REAL_POINTS");
  if(kind==="POINT")return map(Z,one,[z,z],[z,z],"ALL_REAL_POINTS");
  if(kind==="PARABOLA")return map(Z,one,[t,z],[p(div(neg(f),e),Z,div(neg(a),e)),z],"ALL_REAL_POINTS");
  if(kind==="PARALLEL_LINES")return map(div(neg(f),a),one,[z,one],[t,z],"ALL_REAL_POINTS",[],[1,-1]);
  if(kind==="INTERSECTING_LINES")return map(div(neg(b),a),one,[z,t],[t,z],"ALL_REAL_POINTS",[],[1,-1]);
  if(kind==="ELLIPSE"||kind==="HYPERBOLA"){
   const swap=sign(div(neg(f),a))<=0,A=swap?b:a,B=swap?a:b,r=div(neg(f),A),den=p(A,Z,B);
   const u=[z,p(neg(A),Z,B)],v=[z,p(Z,k.mul(neg(T),A))];
   return map(r,den,swap?v:u,swap?u:v,"ALL_REAL_POINTS_EXCEPT_BASE_POINT",[{u:swap?"0":"sqrt(radicand)",v:swap?"sqrt(radicand)":"0"}]);
  }
  return null;
 }
 function verifyMap(k,c,kind,s){
  if(kind==="EMPTY"||kind==="PLANE")return s===null;
  const {need,read,poly,pMul,pAdd,pScale,pSub,pEq,Z,O,q,eq}=k;
  need(s&&Array.isArray(s.radicalSigns)&&s.radicalSigns.length<=2,"map shape");const r=read(s.radicand);need(r[0]>=0n,"negative radicand");
  const den=poly(s.denominator);need(den.length>0,"zero denominator");const U=s.canonicalNumerators.u.map(poly),V=s.canonicalNumerators.v.map(poly);need(U.length===2&&V.length===2,"invalid radical numerators");
  // Work in Q[t][rho]/(rho^2-r). Check both coefficients of cleared equation.
  const add=(a,b)=>[pAdd(a[0],b[0]),pAdd(a[1],b[1])];
  const mul=(a,b)=>[pAdd(pMul(a[0],b[0]),pScale(pMul(a[1],b[1]),r)),pAdd(pMul(a[0],b[1]),pMul(a[1],b[0]))];
  const scale=(a,c)=>a.map(p=>pScale(p,c)),D=[den,[]];
  const sum=[scale(mul(U,U),c[0]),scale(mul(U,V),c[1]),scale(mul(V,V),c[2]),scale(mul(U,D),c[3]),scale(mul(V,D),c[4]),scale(mul(D,D),c[5])].reduce(add,[[],[]]);
  need(!sum[0].length&&!sum[1].length,"parameter substitution invalid");
  // Coverage is checked by matching canonical family-specific normal form.
  // This is a separate structural check, not just membership of sampled points.
  const expected=mapSpec(k,c,kind);
  return JSON.stringify(s)===JSON.stringify(expected);
 }
 function classifyConic(source,x="x",y="y"){
  const k=make(),cert=analyze(source);k.need(["IDENTITY","NON_IDENTITY"].includes(cert.status)&&check(source,cert).status==="VALID","verified equation required");
  const p=input(k,cert.difference,x,y),{o,M,c}=canonicalize(k,p),kind=classifyCanonical(k,c);
  k.need(kind===classifyOriginal(k,p),"classification invariant");
  return {schema:"ame-conic-v1",coordinates:[x,y],sourceCertificate:cert,kind,canonical:k.out(c),affine:{origin:k.out(o),basis:M.map(k.out)},parameterization:mapSpec(k,c,kind)};
 }
 function verifyConic(source,record){
  try{
   const k=make(),{need,read,eq,mul,sub,pEq}=k;need(record?.schema==="ame-conic-v1"&&Array.isArray(record.coordinates)&&record.coordinates.length===2,"invalid record");
   const v=check(source,record.sourceCertificate);if(v.status!=="VALID")return v;
   need(["IDENTITY","NON_IDENTITY"].includes(record.sourceCertificate.status),"not an equation");
   const p=input(k,record.sourceCertificate.difference,...record.coordinates);
   const o=record.affine.origin.map(read),M=record.affine.basis.map(row=>row.map(read));need(o.length===2&&M.length===2&&M.every(r=>r.length===2),"affine shape");
   need(sub(mul(M[0][0],M[1][1]),mul(M[0][1],M[1][0]))[0]!==0n,"singular coordinate change");
   const c=record.canonical.map(read);need(c.length===6&&pEq(c,transform(k,p,o,M)),"wrong canonical coefficients");
   need(record.kind===classifyOriginal(k,p)&&record.kind===classifyCanonical(k,c),"wrong conic classification");
   need(verifyMap(k,c,record.kind,record.parameterization),"wrong parameter coverage");
   return {status:"VALID"};
  }catch(e){return {status:e.name==="BudgetError"?"INCONCLUSIVE":"INVALID",reason:e.message}}
 }
 return {classifyConic,verifyConic,canonicalize,classifyOriginal,classifyCanonical,mapSpec,verifyMap};
}
export const {classifyConic,verifyConic}=conicSystem(exactToolkit,analyze,check);
