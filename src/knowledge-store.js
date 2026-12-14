import {open,readFile,rename,unlink,stat} from "node:fs/promises";
import {dirname,basename,join,resolve} from "node:path";
import {randomUUID,createHash} from "node:crypto";
import {setTimeout as delay} from "node:timers/promises";
import {createKnowledgeGraph,restoreKnowledgeGraph} from "./discovery.js";
const MAX_BYTES=16*1024*1024;
const hash=data=>createHash("sha256").update(data).digest("hex");
export class GraphConflict extends Error{constructor(message){super(message);this.name="GraphConflict"}}
export class GraphLockError extends Error{constructor(message){super(message);this.name="GraphLockError"}}
async function withLock(path,fn,{timeoutMs=5000}={}){
 if(!Number.isInteger(timeoutMs)||timeoutMs<0||timeoutMs>60000)throw Error("invalid lock timeout");
 path=resolve(path);const lock=path+".ame-lock",deadline=Date.now()+timeoutMs;let handle;
 while(!handle){
  try{handle=await open(lock,"wx",0o600)}catch(e){if(e.code!=="EEXIST")throw e;if(Date.now()>=deadline)throw new GraphLockError("Graph is locked. A crashed writer may require manual recovery; never remove a live writer's lock.");await delay(20)}
 }
 try{await handle.writeFile(JSON.stringify({pid:process.pid,nonce:randomUUID()}));await handle.sync();return await fn(path)}
 finally{await handle.close();await unlink(lock)}
}
async function load(path){
 const handle=await open(path,"r");try{
  const info=await handle.stat();if(!info.isFile()||info.size>MAX_BYTES)throw Error("invalid graph file");
  // Read no more than the maximum even if an external process modifies the file.
  const chunks=[];let total=0;while(true){const b=Buffer.alloc(Math.min(65536,MAX_BYTES+1-total));const {bytesRead}=await handle.read(b,0,b.length,null);if(!bytesRead)break;total+=bytesRead;if(total>MAX_BYTES)throw Error("graph file budget");chunks.push(b.subarray(0,bytesRead))}
  const data=Buffer.concat(chunks);return {graph:restoreKnowledgeGraph(JSON.parse(data.toString("utf8"))),digest:hash(data)};
 }finally{await handle.close()}
}
async function current(path){try{return await load(path)}catch(e){if(e.code==="ENOENT")return {graph:createKnowledgeGraph(),digest:null};throw e}}
async function persist(path,graph){
 const snapshot=restoreKnowledgeGraph(graph.snapshot()).snapshot(),data=JSON.stringify(snapshot,null,2)+"\n";
 if(Buffer.byteLength(data)>MAX_BYTES)throw Error("graph file budget");
 const temp=join(dirname(path),"."+basename(path)+"."+randomUUID()+".tmp");let file;
 try{
  file=await open(temp,"wx",0o600);await file.writeFile(data,"utf8");await file.sync();await file.close();file=undefined;await rename(temp,path);
  // POSIX directory sync adds rename durability. Windows does not expose a
  // portable equivalent through Node; report that weaker durability.
  let directorySynced=false;
  if(process.platform!=="win32"){let d;try{d=await open(dirname(path),"r");await d.sync();directorySynced=true}finally{await d?.close()}}
  return {digest:hash(data),directorySynced};
 }finally{if(file)await file.close().catch(()=>{});await unlink(temp).catch(e=>{if(e.code!=="ENOENT")throw e})}
}
export async function saveKnowledgeGraph(path,graph,options={}){
 return withLock(path,async file=>{if(Object.hasOwn(options,"expectedDigest")){const prior=await current(file);if(prior.digest!==options.expectedDigest)throw new GraphConflict("Graph changed since read")}return persist(file,graph)},options);
}
export async function loadKnowledgeGraph(path){return (await load(path)).graph}
export async function loadKnowledgeGraphVersion(path){return load(path)}
// Atomic read-modify-write transaction, merging claims from concurrent writers.
export async function updateKnowledgeGraph(path,claims,options={}){
 if(!Array.isArray(claims)||claims.length>512)throw Error("invalid claim batch");
 return withLock(path,async file=>{
  const {graph}=await current(file),results=[];
  for(const c of claims)results.push(graph.add(c.left,c.right,c.origin??"manual"));
  const state=await persist(file,graph);return {...state,records:results,graph:graph.snapshot()};
 },options);
}
