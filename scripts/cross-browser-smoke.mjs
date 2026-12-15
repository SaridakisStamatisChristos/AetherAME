import assert from "node:assert/strict";
import {once} from "node:events";
import {chromium,firefox,webkit} from "playwright";
import {createWorkstationServer} from "../src/server.js";
import {modes} from "../src/workstation.js";
const engine=process.argv[2];if(!Object.hasOwn({chromium,firefox,webkit},engine))throw Error("Unknown browser engine");
const browser=await ({chromium,firefox,webkit}[engine]).launch({headless:true});
const server=createWorkstationServer();server.listen(0,"127.0.0.1");await once(server,"listening");
const url="http://127.0.0.1:"+server.address().port,context=await browser.newContext(),errors=[];
const STORAGE="aetherame-workstation-v1";
async function openPage(){const p=await context.newPage();p.on("pageerror",e=>errors.push(String(e)));await p.goto(url);await ready(p);return p}
async function ready(p){await p.waitForFunction(()=>document.documentElement.dataset.ameReady==="true"&&document.querySelectorAll("#modes button").length===29&&!document.querySelector("#run").disabled,{},{timeout:30000})}
async function run(p,mode,args){
 await ready(p);await p.locator('[data-mode="'+mode+'"]').click();
 if(args)for(let i=0;i<args.length;i++)await p.locator("#fields textarea").nth(i).fill(args[i]);
 await p.locator("#run").click();await p.waitForFunction(()=>document.querySelector("#status").textContent.startsWith("Execution complete."),{},{timeout:35000});
 const result=JSON.parse(await p.locator("#result").textContent());
 assert.notEqual(result.status,"INCONCLUSIVE",mode);if(result.verification)assert.equal(result.verification.status,"VALID",mode+" "+JSON.stringify(result.verification));return result;
}
try{
 const page=await openPage();
 assert.equal(await page.evaluate(()=>typeof navigator.locks?.request),"function","Web Locks required for persistence qualification");
 // All mathematical modes through the actual browser worker.
 for(const mode of Object.keys(modes))await run(page,mode);
 const initial=JSON.parse(await page.evaluate(key=>localStorage.getItem(key),STORAGE)),graph=initial.graph;assert.ok(initial.findings.length>=2);
 assert.ok(graph.records.length>0);
 const second=await openPage();await run(page,"claim",["x+12345","12345+x"]);
 await run(second,"claim",["y+12346","12346+y"]);
 assert.match(await second.locator("#status").textContent(),/changed in another tab/);
 const stored=JSON.parse(await second.evaluate(key=>localStorage.getItem(key),STORAGE));
 assert.ok(stored.graph.records.some(r=>r.source.includes("12345")));
 assert.ok(!stored.graph.records.some(r=>r.source.includes("12346")));
 second.once("dialog",d=>d.accept());await second.locator("#reload-saved").click();await ready(second);
 await second.waitForFunction(()=>document.querySelector("#status").textContent.startsWith("Session updated."));
 const reloaded=JSON.parse(await second.evaluate(key=>localStorage.getItem(key),STORAGE));assert.deepEqual(reloaded.graph,stored.graph);assert.deepEqual(reloaded.findings,stored.findings);
 // Import the same graph with forged mathematical evidence and require rejection.
 const bad=structuredClone(stored.graph);bad.records[0].status=bad.records[0].status==="PROVED"?"REFUTED":"PROVED";
 await second.locator("#import-file").setInputFiles({name:"forged.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(bad))});
 await second.waitForFunction(()=>document.querySelector("#status").textContent.startsWith("Rejected:"));
 await second.setViewportSize({width:390,height:844});assert.equal(await second.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),true,"mobile horizontal overflow");
 assert.deepEqual(errors,[],"uncaught browser errors");
 console.log(engine+": all 29 worker modes, multi-tab CAS, recovery, tampered import and responsive layout passed.");
}finally{await context.close();await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r))}
