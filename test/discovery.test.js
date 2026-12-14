import test from "node:test";
import assert from "node:assert/strict";
import * as api from "../src/discovery.js";
import {check} from "../src/checker.js";
import {verifyProof} from "../src/proof-checker.js";
import {saveKnowledgeGraph,loadKnowledgeGraph} from "../src/knowledge-store.js";
import {mkdtemp,readFile,writeFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
function generatorTests(api,assert){
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 for(const seed of [0,1,7,42,0xffffffff,0xA37E2026]){
  const opts={seed,expressions:96,depth:3,pairs:40,samples:5},a=api.generateExpressions(opts),b=api.generateExpressions(opts);
  assert(same(a,b),"deterministic generation "+seed);assert(a.expressions.length===96,"expression budget");assert(new Set(a.expressions.map(e=>e.text)).size===96,"unique expressions");
  assert(new Set(a.points.map(JSON.stringify)).size===5,"unique sample points");
  assert(a.expressions.every(e=>e.depth<=3&&e.signature.length===5&&e.signature.every(s=>/^-?\d+$/.test(s))),"bounded signatures");
  const candidates=api.nominateConjectures(a),map=new Map(a.expressions.map(e=>[e.text,JSON.stringify(e.signature)]));
  assert(candidates.length===40,"pair budget");assert(new Set(candidates.map(p=>JSON.stringify([p.left,p.right].sort()))).size===40,"unique pairs");
  assert(candidates.some(p=>p.origin==="collision"),"collision nominations");assert(candidates.some(p=>p.origin==="challenge"),"negative controls");
  for(const p of candidates)assert((map.get(p.left)===map.get(p.right))===(p.origin==="collision"),"sample consistency");
 }
 const a=api.generateExpressions({seed:0,expressions:384,depth:4,pairs:192,samples:12});assert(a.expressions.length===384,"maximum pool");
 for(const bad of [{seed:-1},{depth:5},{expressions:385},{pairs:0},{samples:13},{unexpected:1}]){let caught=false;try{api.generateExpressions(bad)}catch(e){caught=e instanceof api.DiscoveryError}assert(caught,"config rejection")}
}
test("bounded seeded expression enumeration and candidate selection",()=>generatorTests(api,(ok,m)=>assert.ok(ok,m)));
test("exact conjectures, counterexamples and tamper rejection",()=>{
 const a=api.assessConjecture("(x+y)^2","x^2+2*x*y+y^2");
 assert.equal(a.status,"PROVED");assert.equal(check(a.source,a.certificate).status,"VALID");assert.equal(verifyProof([],["eq",a.source],a.proof).status,"VALID");
 // This false equality agrees on all three base sample points.
 const b=api.assessConjecture("x*(x-1)*(x+1)","0","collision");
 assert.equal(b.status,"REFUTED");assert.ok(b.certificate.witness);assert.notEqual(b.certificate.witness.difference,"0");assert.equal(check(b.source,b.certificate).status,"VALID");
 assert.equal(api.assessConjecture("x/x","1").status,"INCONCLUSIVE");
 const graph=api.createKnowledgeGraph();graph.add(a.left,a.right);graph.add(a.right,a.left);graph.add(b.left,b.right,"collision");
 assert.equal(graph.snapshot().records.length,2);assert.equal(graph.view().edges.length,2);assert.equal(graph.neighbors(a.left).length,1);
 const snap=graph.snapshot();assert.deepEqual(api.restoreKnowledgeGraph(snap).snapshot(),snap);
 const forged=structuredClone(snap);forged.records[1].status="PROVED";assert.throws(()=>api.restoreKnowledgeGraph(forged));
 const duplicate=structuredClone(snap);duplicate.records.push(duplicate.records[0]);assert.throws(()=>api.restoreKnowledgeGraph(duplicate));
 const witness=structuredClone(snap);witness.records[1].certificate.witness.difference="0";assert.throws(()=>api.restoreKnowledgeGraph(witness));
 const escaped=graph.snapshot();escaped.records[0].status="REFUTED";assert.equal(graph.snapshot().records[0].status,"PROVED");
});
test("reproducible discovery experiments verify every retained finding",()=>{
 for(const seed of [0,42,0xA37E2026]){
  const r=api.runDiscovery({seed,expressions:96,pairs:40,depth:3,samples:3});
  assert.equal(r.summary.nominated,40);assert.ok(r.summary.PROVED>0);assert.ok(r.summary.REFUTED>0);
  assert.equal(r.summary.PROVED+r.summary.REFUTED+r.summary.INCONCLUSIVE,40);
  for(const c of r.graph.records){if(c.status!=="INCONCLUSIVE")assert.equal(check(c.source,c.certificate).status,"VALID");if(c.status==="PROVED")assert.equal(verifyProof([],["eq",c.source],c.proof).status,"VALID")}
  assert.equal(api.verifyExperiment(r).status,"VALID");
  const forged=structuredClone(r);forged.summary.PROVED++;assert.equal(api.verifyExperiment(forged).status,"INVALID");
 }
});
test("persistent graph round trip, atomic replacement and corruption rejection",async()=>{
 const dir=await mkdtemp(join(tmpdir(),"ame-graph-"));try{
  const path=join(dir,"graph.json"),g=api.createKnowledgeGraph();g.add("x+x","2*x");await saveKnowledgeGraph(path,g);
  const loaded=await loadKnowledgeGraph(path);assert.deepEqual(loaded.snapshot(),g.snapshot());
  loaded.add("x","0");await saveKnowledgeGraph(path,loaded);assert.equal((await loadKnowledgeGraph(path)).snapshot().records.length,2);
  const payload=JSON.parse(await readFile(path,"utf8"));payload.records[0].source="0=1";await writeFile(path,JSON.stringify(payload));await assert.rejects(loadKnowledgeGraph(path));
 }finally{await rm(dir,{recursive:true,force:true})}
});
