import {DatabaseSync} from "node:sqlite";
import {open,link,unlink,readFile,stat,rename} from "node:fs/promises";
import {randomUUID} from "node:crypto";
import {setTimeout as delay} from "node:timers/promises";
import {resolve} from "node:path";
const format="ame-sqlite-guarded-json-lock-v1";
// The persistent SQLite guard file is intentional. Never delete or replace it
// while clients may be active. OS locks disappear when the owning process dies.
// The legacy marker also excludes cooperating pre-upgrade JSON writers.
export async function withRecoverableJSONLock(path,fn,{timeoutMs=5000,LockError=Error,recoverLegacy=null}={}){
 if(!Number.isInteger(timeoutMs)||timeoutMs<0||timeoutMs>60000)throw Error("invalid lock timeout");
 path=resolve(path);const marker=path+".ame-lock",guard=path+".ame-lock.sqlite",deadline=Date.now()+timeoutMs;
 const db=new DatabaseSync(guard);let acquired=false,owned=false,temp=null;
 const expired=()=>Date.now()>=deadline;
 async function pause(message){if(expired())throw new LockError(message);await delay(20)}
 try{
  db.exec("PRAGMA busy_timeout=0");
  while(!acquired){
   try{db.exec("BEGIN IMMEDIATE");acquired=true}
   catch(e){if(!/locked|busy/i.test(e.message))throw e;await pause("Graph is locked")}
  }
  // With the guard held, no upgraded writer can own a v2 marker. Legacy
  // markers are never removed: their writer did not participate in this guard.
  while(!owned){
   let old=null,markerExists=false;
   try{const s=await stat(marker);markerExists=true;if(s.size<=4096){try{old=JSON.parse(await readFile(marker,"utf8"))}catch(e){if(e.code==="ENOENT")continue}}}
   catch(e){if(e.code!=="ENOENT")throw e}
   const recoverable=old?.format===format&&old.guard===guard&&typeof old.nonce==="string";
   if(recoverable){
    await unlink(marker);continue;
   }
   if(markerExists&&recoverLegacy!==null&&!recoverable){
    if(recoverLegacy!=="CONFIRMED_ALL_LEGACY_WRITERS_STOPPED")throw new LockError("Legacy recovery requires explicitly quiescent pre-upgrade writers");
    const backup=marker+".recovered-"+randomUUID();
    await rename(marker,backup);continue;
   }
   const nonce=randomUUID();temp=marker+"."+nonce+".tmp";let handle;
   try{handle=await open(temp,"wx",0o600);await handle.writeFile(JSON.stringify({format,guard,nonce,pid:process.pid}));await handle.sync();await handle.close();handle=null;
    try{await link(temp,marker);owned=true}catch(e){if(e.code!=="EEXIST")throw e}
   }finally{if(handle)await handle.close();await unlink(temp).catch(e=>{if(e.code!=="ENOENT")throw e});temp=null}
   if(!owned)await pause("Legacy graph lock is active or requires offline recovery");
  }
  return await fn(path);
 }finally{
  try{if(owned)await unlink(marker);if(temp)await unlink(temp).catch(()=>{})}
  finally{try{if(acquired)db.exec("ROLLBACK")}finally{db.close()}}
 }
}
