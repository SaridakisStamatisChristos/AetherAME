import * as ame from "./index.js";
const MAX_TEXT=4096,MAX_GRAPH=16*1024*1024,MAX_HISTORY=30;
export const modes=Object.freeze({
 identity:{label:"Polynomial / identity",example:["(x+y)^2=x^2+2*x*y+y^2"],fields:["Expression or equality"]},
 factor:{label:"Factor polynomial",example:["[\"-6\",\"11\",\"-6\",\"1\"]"],fields:["Coefficients (ascending JSON array)"]},
 linear:{label:"Exact linear system",example:["[[\"2\",\"1\"],[\"1\",\"-1\"]]","[\"5\",\"1\"]"],fields:["Matrix JSON","Right-hand side JSON"]},
 rational:{label:"Rational function",example:["(x^2-1)/(x-1)","x"],fields:["Expression","Variable"]},
 inequality:{label:"Inequality",example:["x^2-1","<","x"],fields:["Expression against zero","Relation","Variable"]},
 prove:{label:"Formal proof",example:['[["atom","p"],["imp",["atom","p"],["atom","q"]]]','["atom","q"]'],fields:["Premises JSON","Goal JSON"]},
 geometry:{label:"Geometry transmutation",example:["(x-2)^2+(y+1)^2=9","x","y","t"],fields:["Equation","Horizontal variable","Vertical variable","Parameter"]},
 calculus:{label:"Calculus",example:["x^3+2*x","x","derivative"],fields:["Expression","Variable","derivative or integral"]},
 integral:{label:"Definite integral",example:["x^2","0","3","x"],fields:["Expression","Lower","Upper","Variable"]},
 discover:{label:"Discovery experiment",example:['{"seed":42,"expressions":96,"pairs":40}'],fields:["Configuration JSON"]},
 claim:{label:"Investigate conjecture",example:["(x+y)^2","x^2+2*x*y+y^2"],fields:["Left expression","Right expression"]},
"independent":{"label":"Independent polynomial inspection","example":["(x+y)^2=x^2+2*x*y+y^2"],"fields":["Expression or equality"]},
"factor-full":{"label":"Full bounded univariate factorization","example":["[\"2\",\"0\",\"3\",\"0\",\"1\"]"],"fields":["Coefficients JSON"]},
"multifactor":{"label":"Multivariate factorization","example":["x^2-y^2"],"fields":["Polynomial expression"]},
"multirational":{"label":"Multivariate rational function","example":["(x^2-y^2)/(x-y)"],"fields":["Expression"]},
"roots":{"label":"Real algebraic roots","example":["[\"-2\",\"0\",\"1\"]"],"fields":["Coefficients JSON"]},
"real-inequality":{"label":"Real algebraic inequalities","example":["x^2-2","<=","x"],"fields":["Expression against zero","Relation","Variable"]},
"first-order":{"label":"Quantified first-order proof","example":["[[\"forall\",[\"pred\",\"P\",[\"bound\",0]]]]","[\"pred\",\"P\",[\"const\",\"a\"]]"],"fields":["Premises JSON","Goal JSON"]},
"conic":{"label":"General conic transmutation","example":["x^2+x*y+y^2=2","x","y"],"fields":["Quadratic equation","Horizontal variable","Vertical variable"]},
"rational-integral":{"label":"Exact rational integration","example":["1/(x^2-2)^2","x"],"fields":["Rational expression","Variable"]},
"elementary":{"label":"Elementary-function calculus","example":["[\"sin\",[\"mul\",[\"q\",\"2\"],[\"var\",\"x\"]]]","x","derivative"],"fields":["Analytic AST JSON","Variable","Operation"]},
"campaign":{"label":"Multi-seed discovery campaign","example":["[{\"seed\":42,\"expressions\":48,\"pairs\":16},{\"seed\":7,\"expressions\":48,\"pairs\":16}]"],"fields":["Configurations JSON"]},
"reason":{"label":"First-order proof / countermodel","example":["[[\"pred\",\"P\",[\"const\",\"a\"]]]","[\"forall\",[\"pred\",\"P\",[\"bound\",0]]]"],"fields":["Premises JSON","Goal JSON"]},
"elementary-integral":{"label":"Advanced elementary integration","example":["[\"mul\",[\"var\",\"x\"],[\"exp\",[\"var\",\"x\"]]]","x"],"fields":["Analytic AST JSON","Variable"]},
"rational-claim":{"label":"Rational identity / domain","example":["(x^2-1)/(x-1)","x+1","x"],"fields":["Left expression","Right expression","Variable"]},
"circle-claim":{"label":"Trigonometric polynomial identity","example":["s^2+c^2","1"],"fields":["Left expression (s=sin, c=cos)","Right expression"]},
"rational-discover":{"label":"Rational discovery","example":["{\"seed\":42,\"expressions\":32,\"pairs\":12}"],"fields":["Configuration JSON"]},
"circle-discover":{"label":"Trigonometric discovery","example":["{\"seed\":42,\"expressions\":32,\"pairs\":12}"],"fields":["Configuration JSON"]},
"formal-export":{"label":"Coq proof source export","example":["(x+1)^2=x^2+2*x+1","x"],"fields":["Integer polynomial identity","Variable"]},
"formal-rational-export":{"label":"Coq rational / multivariate proof source","example":["(x+y)^2=x^2+2*x*y+y^2"],"fields":["Rational identity"]},
"formal-fol-export":{"label":"Coq quantified proof source","example":["[[\"forall\",[\"pred\",\"P\",[\"bound\",0]]]]","[\"pred\",\"P\",[\"const\",\"a\"]]"],"fields":["Premises JSON","Goal JSON"]},
"formal-prop-export":{"label":"Coq propositional proof source","example":["[[\"atom\",\"p\"],[\"imp\",[\"atom\",\"p\"],[\"atom\",\"q\"]]]","[\"atom\",\"q\"]"],"fields":["Premises JSON","Goal JSON"]},
"exp-integral":{"label":"Polynomial exponential integration","example":["[\"1\",\"0\",\"2\"]","[\"0\",\"0\",\"1\"]"],"fields":["P coefficients JSON","Q exponent coefficients JSON"]},
"rational-exp-integral":{"label":"Rational exponential integration","example":["1/x-1/x^2","[\"0\",\"1\"]","x"],"fields":["Rational coefficient","Q exponent coefficients JSON","Variable"]},
"finite-law":{"label":"Finite algebra identity","example":["[[0,1],[1,0]]","[\"op\",[\"v\",0],[\"v\",1]]","[\"op\",[\"v\",1],[\"v\",0]]"],"fields":["Operation table JSON","Left term JSON","Right term JSON"]},
"finite-discover":{"label":"Finite algebra discovery","example":["[[0,1,2],[1,2,0],[2,0,1]]","{\"seed\":7,\"terms\":24,\"pairs\":12}"],"fields":["Operation table JSON","Configuration JSON"]},
"decide-universal":{"label":"Decidable relational logic fragment","example":["[[\"forall\",[\"pred\",\"P\",[\"bound\",0]]]]","[\"exists\",[\"pred\",\"P\",[\"bound\",0]]]"],"fields":["Universal premises JSON","Existential or ground goal JSON"]},
"formal-multivariate-export":{"label":"Coq multivariate reference proof","example":["(x+y)^2=x^2+2*x*y+y^2"],"fields":["Integer polynomial identity"]},
"decide-epr":{"label":"Bernays–Schönfinkel relational decision","example":["[[\"exists\",[\"pred\",\"P\",[\"bound\",0]]]]","[\"exists\",[\"pred\",\"P\",[\"bound\",0]]]"],"fields":["Prenex premises JSON","Goal JSON"]}
});
export function validateRequest(request){
 if(!request||typeof request!=="object"||!Object.hasOwn(modes,request.mode)||!Array.isArray(request.args)||request.args.length!==modes[request.mode].fields.length||!Array.from(request.args).every(s=>typeof s==="string"&&s.length<=MAX_TEXT))throw Error("Invalid workstation request");
 return {mode:request.mode,args:[...request.args]};
}
export function execute(request){
 const {mode,args:a}=validateRequest(request);
 switch(mode){
 case "exp-integral":{const p=JSON.parse(a[0]),q=JSON.parse(a[1]),r=ame.solveExponentialIntegral(p,q);return r.schema?{...r,verification:ame.verifyExponentialIntegral(p,q,r)}:r}
 case "rational-exp-integral":return ame.integrateRationalExponential(a[0],JSON.parse(a[1]),a[2]);
 case "finite-law":{const table=JSON.parse(a[0]),r=ame.assessFiniteLaw(table,JSON.parse(a[1]),JSON.parse(a[2]));return r.schema?{...r,table,verification:ame.verifyFiniteLaw(table,r)}:r}
 case "finite-discover":return ame.discoverFiniteLaws(JSON.parse(a[0]),JSON.parse(a[1]));
 case "decide-epr":{const p=JSON.parse(a[0]),g=JSON.parse(a[1]),r=ame.decideEPR(p,g);return ["ENTAILED","REFUTED"].includes(r.status)?{...r,verification:ame.verifyEPR(p,g,r)}:r}
 case "decide-universal":{const p=JSON.parse(a[0]),g=JSON.parse(a[1]),r=ame.decideUniversalFragment(p,g);return r.status==="ENTAILED"?{...r,verification:ame.verifyUniversalDecision(p,g,r)}:r.status==="REFUTED"?{...r,verification:ame.verifyFiniteCountermodel(p,g,r.model)}:r}
 case "formal-multivariate-export":return ame.exportFormalMultivariate(a[0]);
 case "reason":{const p=JSON.parse(a[0]),g=JSON.parse(a[1]),r=ame.reasonFirstOrder(p,g);return r.status==="PROVED"?{...r,verification:ame.verifyFirstOrder(p,g,r.proof)}:r.status==="REFUTED"?{...r,verification:ame.verifyFiniteCountermodel(p,g,r.model)}:r}
 case "elementary-integral":return ame.integrateElementary(JSON.parse(a[0]),a[1]);
 case "rational-claim":{const r=ame.assessRationalIdentity(...a);return ["PROVED","REFUTED"].includes(r.status)?{...r,verification:ame.verifyRationalIdentity(r)}:r}
 case "circle-claim":{const r=ame.assessCircleIdentity(...a);return ["PROVED","REFUTED"].includes(r.status)?{...r,verification:ame.verifyCircleIdentity(r)}:r}
 case "rational-discover":return ame.discoverRational(JSON.parse(a[0]));
 case "circle-discover":return ame.discoverCircle(JSON.parse(a[0]));
 case "formal-rational-export":return ame.exportFormalRationalIdentity(a[0]);
 case "formal-fol-export":return ame.exportFormalFirstOrder(JSON.parse(a[0]),JSON.parse(a[1]));
 case "formal-prop-export":return ame.exportFormalPropositional(JSON.parse(a[0]),JSON.parse(a[1]));
 case "formal-export":return {...ame.exportFormalIdentity(...a),status:"SOURCE_GENERATED_NOT_CHECKED"};
 case "identity":{const certificate=ame.analyze(a[0]);return {certificate,verification:ame.check(a[0],certificate)}}
 case "independent":return ame.inspectPolynomial(a[0]);
 case "factor-full":{const p=JSON.parse(a[0]),result=ame.factorOverQ(p);return {...result,verification:ame.verifyCompleteFactorization(p,result)}}
 case "multifactor":{const result=ame.factorMultivariate(a[0]);return {...result,verification:ame.verifyCompleteMultivariateFactorization(a[0],result)}}
 case "multirational":{const result=ame.rationalMultivariate(a[0]);return {...result,verification:ame.verifyMultivariateRational(a[0],result)}}
 case "roots":{const p=JSON.parse(a[0]),result=ame.isolateRealRoots(p);return {...result,verification:ame.verifyRealRoots(p,result)}}
 case "real-inequality":{const normal=ame.rationalExpression(a[0],a[2]),result=ame.solveRealInequality(...a);return {...result,normal,verification:ame.verifyRealInequality(a[0],a[1],a[2],normal,result)}}
 case "first-order":{const p=JSON.parse(a[0]),g=JSON.parse(a[1]),result=ame.proveFirstOrder(p,g);return result.status==="PROVED"?{...result,verification:ame.verifyFirstOrder(p,g,result.proof)}:result}
 case "conic":{const result=ame.classifyConic(...a);return {...result,verification:ame.verifyConic(a[0],result)}}
 case "rational-integral":{const result=ame.integrateRational(...a);return {...result,verification:ame.verifyRationalIntegral(a[0],result)}}
 case "elementary":{const e=JSON.parse(a[0]),result=ame.elementaryCalculus(e,a[1],a[2]);return result.status==="TRANSFORMED"?{...result,verification:ame.verifyElementaryCalculus(e,a[1],a[2],result)}:result}
 case "campaign":return ame.runDiscoveryCampaign(JSON.parse(a[0]));
 case "factor":{const p=JSON.parse(a[0]),r=ame.factorPolynomial(p);return {...r,verification:ame.verifyFactorization(p,r)}}
 case "linear":{const A=JSON.parse(a[0]),b=JSON.parse(a[1]),r=ame.solveLinear(A,b);return {...r,verification:ame.verifyLinear(A,b,r)}}
 case "rational":{const r=ame.rationalExpression(...a);return {...r,verification:ame.verifyRational(a[0],a[1],r)}}
 case "inequality":return ame.inequality(...a);
 case "prove":return ame.prove(JSON.parse(a[0]),JSON.parse(a[1]));
 case "geometry":return ame.transmuteGeometry(...a);
 case "calculus":{const r=ame.calculus(...a);return {...r,verification:ame.verifyCalculus(a[0],r)}}
 case "integral":{const r=ame.definiteIntegral(...a);return {...r,verification:ame.verifyCalculus(a[0],r)}}
 case "discover":return ame.runDiscovery(JSON.parse(a[0]));
 case "claim":return ame.assessConjecture(...a);
 default:throw Error("Unknown mode");
 }
}
const MAX_FINDINGS=128;
const findingId=r=>JSON.stringify([r.schema,r.left,r.right,r.variable??null,r.table??null]);
function validateFinding(record){
 const r=structuredClone(record);delete r.verification;
 const verify=r.schema==="ame-rational-identity-v1"?ame.verifyRationalIdentity:r.schema==="ame-circle-identity-v1"?ame.verifyCircleIdentity:r.schema==="ame-finite-law-v1"?x=>ame.verifyFiniteLaw(x.table,x):null;
 if(!verify||!["PROVED","REFUTED"].includes(r.status)||verify(r).status!=="VALID")throw Error("Invalid extended finding");
 return r;
}
export function emptySession(){return {schema:"ame-workstation-v1",history:[],graph:{schema:"ame-discovery-graph-v1",records:[]},findings:[]}}
export function validateSession(session){
 if(!session||session.schema!=="ame-workstation-v1"||!Array.isArray(session.history)||session.history.length>MAX_HISTORY)throw Error("Invalid session");
 if(JSON.stringify(session).length>MAX_GRAPH)throw Error("Session size limit");
 const history=session.history.map(validateRequest);
 const graph=ame.restoreKnowledgeGraph(session.graph).snapshot();
 const findings=session.findings??[];if(!Array.isArray(findings)||findings.length>MAX_FINDINGS)throw Error("Extended findings budget");
 const checked=findings.map(validateFinding);const ids=checked.map(r=>findingId(r));if(new Set(ids).size!==ids.length)throw Error("Duplicate extended finding");
 return {schema:"ame-workstation-v1",history,graph,findings:checked};
}
export function appendRequest(session,request,result){
 const r=validateRequest(request);
 const records=["discover","campaign"].includes(r.mode)?result.graph.records:r.mode==="claim"?[result]:[];
 let snapshot=session.graph;if(records.length){const graph=ame.restoreKnowledgeGraph(session.graph);for(const item of records)graph.add(item.left,item.right,item.origin);snapshot=graph.snapshot()}
 const findings=new Map((session.findings??[]).map(r=>[findingId(r),r]));
 const extended=r.mode==="finite-discover"?result.records.map(x=>({...x,table:result.table})):["rational-discover","circle-discover"].includes(r.mode)?result.records:["rational-claim","circle-claim","finite-law"].includes(r.mode)?[result]:[];
 for(const item of extended){if(!["PROVED","REFUTED"].includes(item.status))continue;const checked=validateFinding(item),id=findingId(checked);if(!findings.has(id))findings.set(id,checked)}
 if(findings.size>MAX_FINDINGS)throw Error("Extended findings budget; export session and start a new one");
 const next={schema:"ame-workstation-v1",history:[r,...session.history].slice(0,MAX_HISTORY),graph:snapshot,findings:[...findings.values()]};
 if(JSON.stringify(next).length>MAX_GRAPH)throw Error("Session size limit");return next;
}
export function importGraph(session,graph){
 const verified=ame.restoreKnowledgeGraph(graph);
 return {...session,graph:verified.snapshot()};
}
export function exportText(value){
 const data=JSON.stringify(value,null,2);if(data.length>MAX_GRAPH)throw Error("Export size limit");return data;
}
export function importText(text){
 if(typeof text!=="string"||text.length>MAX_GRAPH)throw Error("Import size limit");
 return JSON.parse(text);
}
function number(s){
 if(typeof s!=="string"||! /^-?\d+(?:\/\d+)?$/.test(s))return NaN;
 const [n,d="1"]=s.split("/");return Number(n)/Number(d);
}
// Numeric samples are explicitly a visualization, never proof evidence.
export function geometryPreview(model,coordinates=["x","y"]){
 if(!model||typeof model!=="object")return null;
 const kind=model.kind;
 if(kind==="CIRCLE"||kind==="POINT"){
  const [x,y]=model.center.map(number),r=Math.sqrt(number(model.radiusSquared));
  if(![x,y,r].every(Number.isFinite)||Math.max(Math.abs(x),Math.abs(y),r)>1e8)return null;
  const span=Math.max(r*1.25,1),points=kind==="POINT"?[[x,y]]:Array.from({length:129},(_,i)=>[x+r*Math.cos(i*Math.PI/64),y+r*Math.sin(i*Math.PI/64)]);
  return {kind,points,bounds:[x-span,x+span,y-span,y+span]};
 }
 if(kind==="LINE"){
  const [a,b,c]=model.coefficients.map(number);
  const x=b?0:-c/a,y=b?-c/b:0,n=Math.hypot(a,b);
  if(![x,y,n].every(Number.isFinite)||n===0||Math.max(Math.abs(x),Math.abs(y))>1e8)return null;
  return {kind,points:[[x-10*b/n,y+10*a/n],[x+10*b/n,y-10*a/n]],bounds:[x-10,x+10,y-10,y+10]};
 }
 if(kind==="PARABOLA"){
  const [c,b,a]=model.coefficients.map(number),[x,y]=model.vertex.map(number);
  if(![a,b,c,x,y].every(Number.isFinite)||a===0||Math.max(Math.abs(x),Math.abs(y),Math.abs(a))>1e8)return null;
  const horizontal=model.axis===coordinates[1];
  const center=horizontal?x:y;
  const points=Array.from({length:81},(_,i)=>{const u=center+(i-40)/8,v=(a*u+b)*u+c;return horizontal?[u,v]:[v,u]});
  if(points.some(p=>p.some(v=>!Number.isFinite(v))))return null;
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),margin=Math.max(1,(Math.max(...xs)-Math.min(...xs))*.05,(Math.max(...ys)-Math.min(...ys))*.05);
  return {kind,points,bounds:[Math.min(...xs)-margin,Math.max(...xs)+margin,Math.min(...ys)-margin,Math.max(...ys)+margin]};
 }
 return null;
}
export function proofPreview(proof){
 if(!proof||!Array.isArray(proof.nodes)||proof.nodes.length>2048)return null;
 const depth=[];const nodes=proof.nodes.map((n,i)=>{if(!Array.isArray(n.parents)||n.parents.some(p=>!Number.isInteger(p)||p<0||p>=i))throw Error("Invalid proof graph");depth[i]=n.parents.length?1+Math.max(...n.parents.map(p=>depth[p])):0;return {id:i,rule:n.rule,formula:n.formula??n.goal,depth:depth[i],parents:n.parents}});
 return {nodes,edges:nodes.flatMap(n=>n.parents.map(p=>[p,n.id]))};
}

export function conicPreview(record){
 if(record?.schema!=="ame-conic-v1"||!record.parameterization)return null;
 const m=record.parameterization,origin=record.affine.origin.map(number),basis=record.affine.basis.map(row=>row.map(number)),radicand=number(m.radicand);
 if(![...origin,...basis.flat(),radicand].every(Number.isFinite)||radicand<0)return null;
 const evalPoly=(p,t)=>p.reduceRight((s,c)=>s*t+number(c),0);
 const segments=[];for(const sign of m.radicalSigns){
  let segment=[],previousDen=null;
  function flush(){if(segment.length)segments.push(segment);segment=[]}
  for(let i=0;i<=320;i++){const t=(i-160)/16,den=evalPoly(m.denominator,t);
   if(!Number.isFinite(den)||Math.abs(den)<1e-8){flush();previousDen=null;continue}
   if(previousDen!==null&&Math.sign(previousDen)!==Math.sign(den))flush();previousDen=den;
   const uv=["u","v"].map(v=>(evalPoly(m.canonicalNumerators[v][0],t)+sign*Math.sqrt(radicand)*evalPoly(m.canonicalNumerators[v][1],t))/den);
   if(uv.some(x=>!Number.isFinite(x)||Math.abs(x)>30)){flush();continue}
   const point=origin.map((v,i)=>v+basis[i][0]*uv[0]+basis[i][1]*uv[1]);if(point.some(x=>!Number.isFinite(x)||Math.abs(x)>1e8)){flush();continue}
   segment.push(point)
  }flush();
 }
 const points=segments.flat();if(!points.length)return null;
 const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),loX=Math.min(...xs),hiX=Math.max(...xs),loY=Math.min(...ys),hiY=Math.max(...ys),margin=Math.max(.5,(hiX-loX)*.05,(hiY-loY)*.05);
 return {kind:record.kind,points,segments,bounds:[loX-margin,hiX+margin,loY-margin,hiY+margin]};
}
