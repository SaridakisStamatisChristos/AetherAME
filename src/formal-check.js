import {spawnSync} from "node:child_process";
import {mkdtempSync,writeFileSync,copyFileSync,rmSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {fileURLToPath} from "node:url";
import {exportFormalMultivariate} from "./formal-multivariate.js";
import {exportFormalIdentity} from "./formal-export.js";
import {exportFormalRationalIdentity,exportFormalFirstOrder} from "./formal-extended.js";
import {exportFormalPropositional} from "./formal-propositional.js";
// No arbitrary source, shell, or user-specified executable. The parser and
// fixed constructors generate the entire Coq source. Coq is optional.
export function checkFormalStatement(kind,input,options={}){
 const timeout=options.timeoutMs??30000;
 if(!Number.isInteger(timeout)||timeout<1000||timeout>120000)throw Error("formal timeout budget");
 let generated,dependency=null;
 try{
  if(kind==="integer"){generated=exportFormalIdentity(input.source,input.variable);dependency="Polynomial"}
  else if(kind==="multivariate"){generated=exportFormalMultivariate(input.source);dependency="Multivariate"}
  else if(kind==="rational")generated=exportFormalRationalIdentity(input.source);
  else if(kind==="fol")generated=exportFormalFirstOrder(input.premises,input.goal);
  else if(kind==="prop"){generated=exportFormalPropositional(input.premises,input.goal);dependency="Propositional"}
  else throw Error("unknown formal statement kind");
 }catch(e){return {status:"INVALID_INPUT",reason:e.message}}
 const version=spawnSync("coqc",["--version"],{encoding:"utf8",timeout:5000,windowsHide:true,maxBuffer:1024*1024});
 if(version.error?.code==="ENOENT")return {status:"UNAVAILABLE",reason:"Coq is not installed or coqc is not on PATH",source:generated.coq};
 if(version.error||version.status!==0)return {status:"INCONCLUSIVE",reason:"Unable to query Coq version",source:generated.coq};
 const dir=mkdtempSync(join(tmpdir(),"ame-coq-"));
 const run=name=>spawnSync("coqc",["-q",name+".v"],{cwd:dir,encoding:"utf8",timeout,windowsHide:true,maxBuffer:4*1024*1024});
 const base={kind,coqVersion:version.stdout.trim(),source:generated.coq};
 try{
  if(dependency){copyFileSync(fileURLToPath(new URL("../formal/"+dependency+".v",import.meta.url)),join(dir,dependency+".v"));const r=run(dependency);if(r.error||r.status!==0)return {...base,status:"INCONCLUSIVE",reason:"Trusted reference module could not be compiled",diagnostic:(r.stderr||r.error?.message||"").slice(-4000)}}
  writeFileSync(join(dir,"Generated.v"),generated.coq,"utf8");
  const r=run("Generated");
  if(r.error)return {...base,status:"INCONCLUSIVE",reason:r.error.message};
  if(r.status!==0)return {...base,status:"NOT_PROVED",diagnostic:(r.stderr||r.stdout||"").slice(-4000)};
  return {...base,status:"VERIFIED_BY_COQC",assumptions:r.stdout.trim().slice(-8000)};
 }finally{rmSync(dir,{recursive:true,force:true})}
}
