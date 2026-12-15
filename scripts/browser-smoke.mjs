import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {mkdtemp,readFile,writeFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {once} from "node:events";
import {setTimeout as delay} from "node:timers/promises";
import {createWorkstationServer} from "../src/server.js";

const dir=await mkdtemp(join(tmpdir(),"ame-chrome-"));
const server=createWorkstationServer();
let chrome,ws,requestId=0;
const pending=new Map(),errors=[];
async function until(fn,label,ms=20000){
 const deadline=Date.now()+ms;let last;
 while(Date.now()<deadline){
  try{const r=await fn();if(r)return r}catch(e){last=e}
  await delay(100);
 }
 throw Error("Timeout: "+label+(last?": "+last.message:""));
}
function command(method,params={},sessionId){
 const id=++requestId;
 return new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>{pending.delete(id);reject(Error("CDP timeout: "+method))},15000);
  pending.set(id,{resolve,reject,timer});
  ws.send(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})}));
 });
}
try{
 server.listen(0,"127.0.0.1");await once(server,"listening");
 const url="http://127.0.0.1:"+server.address().port;
 chrome=spawn(process.env.CHROME_BIN||"google-chrome",["--headless=new","--no-sandbox","--disable-dev-shm-usage","--disable-gpu","--remote-debugging-port=0","--user-data-dir="+dir,"about:blank"],{stdio:"ignore"});
 chrome.on("error",e=>errors.push(String(e)));
 const debug=await until(async()=>{
  if(chrome.exitCode!==null)throw Error("Chrome exited "+chrome.exitCode);
  if(errors.length)throw Error(errors.join("; "));
  const [port,path]=(await readFile(join(dir,"DevToolsActivePort"),"utf8")).trim().split("\n");
  return "ws://127.0.0.1:"+port+path;
 },"Chrome debugging socket");
 ws=new WebSocket(debug);await new Promise((resolve,reject)=>{ws.addEventListener("open",resolve,{once:true});ws.addEventListener("error",reject,{once:true})});
 ws.addEventListener("message",e=>{
  const m=JSON.parse(e.data);
  if(m.id){const p=pending.get(m.id);if(!p)return;pending.delete(m.id);clearTimeout(p.timer);if(m.error)p.reject(Error(m.error.message));else p.resolve(m.result)}
  else if(m.method==="Runtime.exceptionThrown")errors.push(m.params.exceptionDetails.text+" "+(m.params.exceptionDetails.exception?.description||""));
 });
 const {targetId}=await command("Target.createTarget",{url:"about:blank"});
 const {sessionId}=await command("Target.attachToTarget",{targetId,flatten:true});
 const c=(m,p)=>command(m,p,sessionId);
 await c("Runtime.enable");await c("Page.enable");
 async function evaluate(expression){
  const r=await c("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});
  if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);
  return r.result.value;
 }
 const status=()=>evaluate("document.querySelector('#status')?.textContent");
 const ready=()=>until(()=>evaluate("document.documentElement.dataset.ameReady==='true' && document.querySelectorAll('#modes button').length===32 && document.querySelector('#run')?.disabled===false"),"workstation ready");
 const click=id=>evaluate("document.getElementById("+JSON.stringify(id)+").click()");
 async function run(mode,args){
  await ready();
  await evaluate("document.querySelector('[data-mode="+mode+"]').click()");
  if(args)await evaluate("("+JSON.stringify(args)+").forEach((v,i)=>document.querySelectorAll('#fields textarea')[i].value=v)");
  await click("run");
  await until(async()=>{const s=await status();if(s?.startsWith("Rejected:"))throw Error(s);return s?.startsWith("Execution complete.")},"engine "+mode);
  return JSON.parse(await evaluate("document.getElementById('result').textContent"));
 }
 await c("Page.navigate",{url});await ready();
 let r=await run("identity");assert.equal(r.certificate.status,"IDENTITY");assert.equal(r.verification.status,"VALID");
 r=await run("identity",["2+2=5"]);assert.equal(r.certificate.status,"NON_IDENTITY");
 r=await run("geometry");assert.equal(r.model.kind,"CIRCLE");assert.equal(await evaluate("document.querySelectorAll('#visual svg polyline').length"),1);
 r=await run("prove");assert.equal(r.status,"PROVED");assert.ok(await evaluate("document.querySelectorAll('.proof-row').length")>=3);
 r=await run("integral");assert.equal(r.value,"9");
 r=await run("real-inequality");assert.equal(r.verification.status,"VALID");
 r=await run("first-order");assert.equal(r.status,"PROVED");assert.equal(r.verification.status,"VALID");
 r=await run("conic");assert.equal(r.kind,"ELLIPSE");assert.equal(r.verification.status,"VALID");assert.ok(await evaluate("document.querySelectorAll('#visual svg polyline').length")>0);
 r=await run("rational-integral");assert.equal(r.verification.status,"VALID");
 r=await run("elementary");assert.equal(r.verification.status,"VALID");
 r=await run("claim");assert.equal(r.status,"PROVED");
 assert.match(await evaluate("document.getElementById('graph-summary').textContent"),/1 proved/);
 const saved=JSON.parse(await evaluate("localStorage.getItem('aetherame-workstation-v1')"));assert.equal(saved.graph.records.length,1);
 const previousOrigin=await evaluate("performance.timeOrigin");await c("Page.reload");await until(async()=>(await evaluate("performance.timeOrigin"))!==previousOrigin,"new page after reload");await ready();assert.match(await evaluate("document.getElementById('graph-summary').textContent"),/1 proved/);
 // Cancellation restores the last successful persisted session.
 await evaluate("document.querySelector('[data-mode=discover]').click(); document.getElementById('run').click(); document.getElementById('cancel').click()");
 await ready();assert.match(await evaluate("document.getElementById('graph-summary').textContent"),/1 proved/);
 // Real file-input import and revalidation.
 const input=join(dir,"graph.json");await writeFile(input,JSON.stringify(saved.graph));
 const {root}=await c("DOM.getDocument");const {nodeId}=await c("DOM.querySelector",{nodeId:root.nodeId,selector:"#import-file"});
 await c("DOM.setFileInputFiles",{nodeId,files:[input]});
 await until(async()=>(await status())==="Session updated.","graph import");await ready();
 const forged=structuredClone(saved.graph);forged.records[0].status="REFUTED";const bad=join(dir,"forged.json");await writeFile(bad,JSON.stringify(forged));
 await c("DOM.setFileInputFiles",{nodeId,files:[bad]});await until(async()=>(await status())?.startsWith("Rejected:"),"forged graph rejection");
 assert.match(await evaluate("document.getElementById('graph-summary').textContent"),/1 proved/);
 // Untrusted expression stays text and is rejected rather than evaluated as HTML.
 await evaluate("document.querySelector('[data-mode=identity]').click(); document.querySelector('#fields textarea').value='<img src=x onerror=alert(1)>'; document.getElementById('run').click()");
 await until(async()=>(await status())?.startsWith("Rejected:"),"unsafe expression rejection");
 assert.equal(await evaluate("document.querySelectorAll('#result img,#visual img').length"),0);
 assert.deepEqual(errors,[],"uncaught browser errors");
 console.log("Browser smoke passed: 11 engine executions, SVG, proof DAG, storage reload, cancellation, graph import/tamper rejection, safe text rendering.");
}finally{
 for(const p of pending.values()){clearTimeout(p.timer);p.reject(Error("Browser shutdown"))}pending.clear();
 if(ws)ws.close();
 if(chrome&&chrome.exitCode===null){chrome.kill("SIGTERM");await Promise.race([once(chrome,"exit"),delay(3000)]);if(chrome.exitCode===null)chrome.kill("SIGKILL")}
 server.closeAllConnections();if(server.listening)await new Promise(r=>server.close(r));
 await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
