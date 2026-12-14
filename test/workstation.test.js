import test from "node:test";
import assert from "node:assert/strict";
import {modes,execute,validateRequest,emptySession,validateSession,appendRequest,importGraph,geometryPreview,proofPreview,exportText,importText} from "../src/workstation.js";
import {createWorkstationServer} from "../src/server.js";
import {once} from "node:events";
test("all eleven workstation engines execute their examples",()=>{
 for(const [mode,definition] of Object.entries(modes)){const result=execute({mode,args:definition.example});assert.ok(result,mode);assert.notEqual(result.status,"INCONCLUSIVE",mode)}
 assert.equal(execute({mode:"identity",args:["2+2=5"]}).certificate.status,"NON_IDENTITY");
 assert.equal(execute({mode:"integral",args:["x^2","0","3","x"]}).value,"9");
 assert.throws(()=>validateRequest({mode:"__proto__",args:[]}));
 assert.throws(()=>execute({mode:"identity",args:["a".repeat(4097)]}));
});
test("session and graph interoperability, forged data rejected",()=>{
 let s=emptySession();const request={mode:"claim",args:["x+x","2*x"]};s=appendRequest(s,request,execute(request));
 assert.equal(s.graph.records[0].status,"PROVED");assert.deepEqual(validateSession(importText(exportText(s))),s);
 const g=importGraph(emptySession(),s.graph);assert.deepEqual(g.graph,s.graph);
 const bad=structuredClone(s);bad.graph.records[0].status="REFUTED";assert.throws(()=>validateSession(bad));
 for(let i=0;i<35;i++)s=appendRequest(s,{mode:"identity",args:["x=x"]},null);
 assert.equal(s.history.length,30);
});
test("geometry and proof views are bounded and preserve coordinate ordering",()=>{
 const circle=execute({mode:"geometry",args:modes.geometry.example});const preview=geometryPreview(circle.model,circle.coordinates);assert.equal(preview.points.length,129);assert.deepEqual(preview.points[0],[5,-1]);
 const p=execute({mode:"geometry",args:["v=u^2","u","v","t"]});const graph=geometryPreview(p.model,p.coordinates);assert.deepEqual(graph.points[40],[0,0]);assert.deepEqual(graph.points[48],[1,1]);
 const proof=execute({mode:"prove",args:modes.prove.example});const dag=proofPreview(proof.proof);assert.equal(dag.nodes.at(-1).depth,1);assert.equal(dag.edges.length,2);
 assert.throws(()=>proofPreview({nodes:[{parents:[0]}]}));
});
test("loopback server serves only application assets with CSP",async()=>{
 const server=createWorkstationServer();server.listen(0,"127.0.0.1");await once(server,"listening");
 const base="http://127.0.0.1:"+server.address().port;
 try{
  for(const path of ["/","/web/app.js","/web/worker.js","/web/style.css","/src/workstation.js","/src/kernel.js"]){const r=await fetch(base+path);assert.equal(r.status,200,path);assert.match(r.headers.get("content-security-policy"),/frame-ancestors 'none'/);await r.arrayBuffer()}
  for(const path of ["/archive/Axiomatic%20Mathematical%20Engine.html","/package.json","/src/server.js","/web/../README.md"]){assert.equal((await fetch(base+path)).status,404,path)}
  assert.equal((await fetch(base+"/",{method:"POST"})).status,405);
  assert.equal((await fetch(base+"/",{method:"HEAD"})).status,200);
 }finally{server.closeAllConnections();await new Promise(r=>server.close(r))}
});
