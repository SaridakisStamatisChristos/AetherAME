import {open,readFile,rename,unlink,stat} from "node:fs/promises";
import {dirname,basename,join} from "node:path";
import {randomUUID} from "node:crypto";
import {restoreKnowledgeGraph} from "./discovery.js";
const MAX_BYTES=16*1024*1024;
// Single-writer local snapshot storage. Atomic replacement, not a concurrent DB.
export async function saveKnowledgeGraph(path,graph){
 const snapshot=graph.snapshot(),data=JSON.stringify(snapshot,null,2)+"\n";
 if(Buffer.byteLength(data)>MAX_BYTES)throw Error("graph file budget");
 const temp=join(dirname(path),"."+basename(path)+"."+randomUUID()+".tmp");let file;
 try{file=await open(temp,"wx",0o600);await file.writeFile(data,"utf8");await file.sync();await file.close();file=undefined;await rename(temp,path)}
 finally{if(file)await file.close().catch(()=>{});await unlink(temp).catch(e=>{if(e.code!=="ENOENT")throw e})}
}
export async function loadKnowledgeGraph(path){
 const info=await stat(path);if(!info.isFile()||info.size>MAX_BYTES)throw Error("invalid graph file");
 const data=await readFile(path);if(data.length>MAX_BYTES)throw Error("graph file budget");
 return restoreKnowledgeGraph(JSON.parse(data.toString("utf8")));
}
