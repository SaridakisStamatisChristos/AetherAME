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
 claim:{label:"Investigate conjecture",example:["(x+y)^2","x^2+2*x*y+y^2"],fields:["Left expression","Right expression"]}
});
export function validateRequest(request){
 if(!request||typeof request!=="object"||!Object.hasOwn(modes,request.mode)||!Array.isArray(request.args)||request.args.length!==modes[request.mode].fields.length||!request.args.every(s=>typeof s==="string"&&s.length<=MAX_TEXT))throw Error("Invalid workstation request");
 return {mode:request.mode,args:[...request.args]};
}
export function execute(request){
 const {mode,args:a}=validateRequest(request);
 switch(mode){
 case "identity":{const certificate=ame.analyze(a[0]);return {certificate,verification:ame.check(a[0],certificate)}}
 case "factor":return ame.factorPolynomial(JSON.parse(a[0]));
 case "linear":return ame.solveLinear(JSON.parse(a[0]),JSON.parse(a[1]));
 case "rational":return ame.rationalExpression(...a);
 case "inequality":return ame.inequality(...a);
 case "prove":return ame.prove(JSON.parse(a[0]),JSON.parse(a[1]));
 case "geometry":return ame.transmuteGeometry(...a);
 case "calculus":return ame.calculus(...a);
 case "integral":return ame.definiteIntegral(...a);
 case "discover":return ame.runDiscovery(JSON.parse(a[0]));
 case "claim":return ame.assessConjecture(...a);
 default:throw Error("Unknown mode");
 }
}
export function emptySession(){return {schema:"ame-workstation-v1",history:[],graph:{schema:"ame-discovery-graph-v1",records:[]}}}
export function validateSession(session){
 if(!session||session.schema!=="ame-workstation-v1"||!Array.isArray(session.history)||session.history.length>MAX_HISTORY)throw Error("Invalid session");
 if(JSON.stringify(session).length>MAX_GRAPH)throw Error("Session size limit");
 const history=session.history.map(validateRequest);
 const graph=ame.restoreKnowledgeGraph(session.graph).snapshot();
 return {schema:"ame-workstation-v1",history,graph};
}
export function appendRequest(session,request,result){
 const r=validateRequest(request);
 const graph=ame.restoreKnowledgeGraph(session.graph);
 const records=r.mode==="discover"?result.graph.records:r.mode==="claim"?[result]:[];
 for(const item of records)graph.add(item.left,item.right,item.origin);
 return {schema:"ame-workstation-v1",history:[r,...session.history].slice(0,MAX_HISTORY),graph:graph.snapshot()};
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
 const depth=[];const nodes=proof.nodes.map((n,i)=>{if(!Array.isArray(n.parents)||n.parents.some(p=>!Number.isInteger(p)||p<0||p>=i))throw Error("Invalid proof graph");depth[i]=n.parents.length?1+Math.max(...n.parents.map(p=>depth[p])):0;return {id:i,rule:n.rule,formula:n.formula,depth:depth[i],parents:n.parents}});
 return {nodes,edges:nodes.flatMap(n=>n.parents.map(p=>[p,n.id]))};
}
