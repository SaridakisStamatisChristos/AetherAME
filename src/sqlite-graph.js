import {DatabaseSync} from "node:sqlite";
import {createHash} from "node:crypto";
import {createKnowledgeGraph,restoreKnowledgeGraph} from "./discovery.js";
import {GraphConflict} from "./knowledge-store.js";
const limit=16*1024*1024,hash=s=>createHash("sha256").update(s).digest("hex");
function withDB(path,fn){
 const db=new DatabaseSync(path);try{
  db.exec("PRAGMA busy_timeout=10000; PRAGMA journal_mode=DELETE; PRAGMA synchronous=EXTRA; CREATE TABLE IF NOT EXISTS ame_graph (id INTEGER PRIMARY KEY CHECK(id=1), body TEXT NOT NULL, digest TEXT NOT NULL)");
  return fn(db);
 }finally{db.close()}
}
function read(db){const r=db.prepare("SELECT body,digest FROM ame_graph WHERE id=1 AND length(CAST(body AS BLOB)) <= ?").get(limit);if(!r){if(db.prepare("SELECT id FROM ame_graph WHERE id=1").get())throw Error("graph file budget");return {graph:createKnowledgeGraph(),digest:null}}
 if(hash(r.body)!==r.digest)throw Error("graph digest mismatch");return {graph:restoreKnowledgeGraph(JSON.parse(r.body)),digest:r.digest}}
function persist(db,graph){const snapshot=restoreKnowledgeGraph(graph.snapshot()).snapshot(),body=JSON.stringify(snapshot);if(Buffer.byteLength(body)>limit)throw Error("graph file budget");const digest=hash(body);db.prepare("INSERT INTO ame_graph(id,body,digest) VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET body=excluded.body,digest=excluded.digest").run(body,digest);return {digest,graph:snapshot}}
function transaction(db,fn){db.exec("BEGIN IMMEDIATE");try{const result=fn();db.exec("COMMIT");return result}catch(e){try{db.exec("ROLLBACK")}catch{}throw e}}
export function loadSQLiteGraph(path){return withDB(path,read)}
export function saveSQLiteGraph(path,graph,options={}){return withDB(path,db=>transaction(db,()=>{if(Object.hasOwn(options,"expectedDigest")&&read(db).digest!==options.expectedDigest)throw new GraphConflict("Graph changed since read");return persist(db,graph)}))}
export function updateSQLiteGraph(path,claims){if(!Array.isArray(claims)||claims.length>512)throw Error("invalid batch");return withDB(path,db=>transaction(db,()=>{const {graph}=read(db),records=claims.map(c=>graph.add(c.left,c.right,c.origin??"manual"));return {...persist(db,graph),records}}))}
export function importSQLiteGraph(path,snapshot,options={}){return saveSQLiteGraph(path,restoreKnowledgeGraph(snapshot),options)}
