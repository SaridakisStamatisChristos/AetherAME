import {runDiscovery,verifyExperiment,createKnowledgeGraph,restoreKnowledgeGraph} from "./discovery.js";
import {check} from "./checker.js";
import {verifyProof} from "./proof-checker.js";
const key=v=>JSON.stringify(v);
function need(ok,m){if(!ok)throw Error(m)}
export function runDiscoveryCampaign(configurations){
 need(Array.isArray(configurations)&&configurations.length>0&&configurations.length<=8,"campaign experiment budget");
 const experiments=[],observations=new Map(),graph=createKnowledgeGraph();
 for(const configuration of configurations){
  const report=runDiscovery(configuration),id=experiments.length;experiments.push(report);
  for(const record of report.graph.records){
   graph.add(record.left,record.right,record.origin);
   if(!observations.has(record.id))observations.set(record.id,[]);
   observations.get(record.id).push({experiment:id,seed:report.config.seed,origin:record.origin});
  }
 }
 return {schema:"ame-discovery-campaign-v1",experiments,graph:graph.snapshot(),observations:[...observations].map(([claim,observed])=>({claim,observed}))};
}
export function verifyDiscoveryCampaign(report){
 try{need(report?.schema==="ame-discovery-campaign-v1"&&Array.isArray(report.experiments)&&report.experiments.length<=8,"invalid campaign");
  for(const r of report.experiments)need(verifyExperiment(r).status==="VALID","invalid experiment");
  restoreKnowledgeGraph(report.graph);return {status:key(runDiscoveryCampaign(report.experiments.map(r=>r.config)))===key(report)?"VALID":"INVALID"};
 }catch(e){return {status:"INVALID",reason:e.message}}
}
export function findEquivalencePath(snapshot,left,right){
 const graph=restoreKnowledgeGraph(snapshot),edges=graph.snapshot().records.filter(r=>r.status==="PROVED"),neighbors=new Map();
 for(const r of edges)for(const [a,b] of [[r.left,r.right],[r.right,r.left]]){if(!neighbors.has(a))neighbors.set(a,[]);neighbors.get(a).push({to:b,id:r.id})}
 if(left===right&&!neighbors.has(left))return {status:"NOT_FOUND",path:[]};
 const queue=[left],prev=new Map([[left,null]]);for(let i=0;i<queue.length;i++){const a=queue[i];if(a===right){const path=[];let v=right;while(prev.get(v)){const p=prev.get(v);path.push({from:p.from,to:v,claim:p.id});v=p.from}return {status:"FOUND",path:path.reverse()}}for(const e of neighbors.get(a)||[])if(!prev.has(e.to)){prev.set(e.to,{from:a,id:e.id});queue.push(e.to)}}
 return {status:"NOT_FOUND",path:[]};
}
export function verifyEquivalencePath(snapshot,left,right,path){
 try{need(Array.isArray(path)&&path.length<=512,"invalid path");const records=new Map(restoreKnowledgeGraph(snapshot).snapshot().records.map(r=>[r.id,r]));let current=left;
  if(!path.length)need([...records.values()].some(r=>r.status==="PROVED"&&(r.left===left||r.right===left)),"unknown reflexive endpoint");
  for(const edge of path){need(edge.from===current,"disconnected path");const r=records.get(edge.claim);need(r?.status==="PROVED"&&((r.left===edge.from&&r.right===edge.to)||(r.right===edge.from&&r.left===edge.to)),"invalid edge");need(check(r.source,r.certificate).status==="VALID"&&verifyProof([],["eq",r.source],r.proof).status==="VALID","invalid mathematical evidence");current=edge.to}
  need(current===right,"wrong endpoint");return {status:"VALID"};
 }catch(e){return {status:"INVALID",reason:e.message}}
}
