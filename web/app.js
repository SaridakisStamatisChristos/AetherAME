import {modes,emptySession,geometryPreview,conicPreview,proofPreview,exportText,importText} from "../src/workstation.js";
import {saveSessionVersion} from "../src/session-store.js";
const $=id=>document.getElementById(id);
const STORAGE="aetherame-workstation-v1";
let mode="identity",session=emptySession(),last=null,worker=null,active=null,sequence=0,ready=false,storedVersion=null,storageConflict=false;
const make=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e};
function notice(text){$("status").textContent=text}
function busy(value){$("run").disabled=value||!ready;$("cancel").disabled=!value;for(const id of ["clear","import-file"])$(id).disabled=value||!ready}
async function save(){
 try{const data=exportText(session),result=await saveSessionVersion(localStorage,navigator.locks,STORAGE,storedVersion,data);
  if(result.status==="SAVED"){storedVersion=result.version;storageConflict=false;return ""}
  storageConflict=true;return result.status==="CONFLICT"?" Saved session changed in another tab; your work is in memory. Export or reload saved session.":" Safe automatic storage unavailable; export your session."
 }catch(e){return " Automatic storage failed; export your session."}
}
function start(){
 worker=new Worker("/web/worker.js",{type:"module"});
 worker.onmessage=async({data})=>{
  if(!active||data.id!==active.id)return;
  const op=active.action;clearTimeout(active.timer);active=null;ready=false;busy(false);
  if(!data.ok){ready=true;busy(false);document.documentElement.dataset.ameReady="true";notice("Rejected: "+data.error);return}
  session=data.session;const message=op==="run"?"Execution complete. Inspect the exact evidence.":"Session updated.";
  if(op==="run"){last=data.result;$("result").textContent=exportText(last);$("export-result").disabled=false;renderVisual(last)}
  if(op==="clear"){last=null;$("result").textContent="No result yet.";$("export-result").disabled=true;$("visual").replaceChildren()}
  renderSession();const warning=await save();ready=true;busy(false);document.documentElement.dataset.ameReady="true";notice(message+warning);
 };
 worker.onerror=()=>{if(active)clearTimeout(active.timer);active=null;ready=false;delete document.documentElement.dataset.ameReady;busy(false);notice("Worker failed. Reload the page or cancel/restart.");$("cancel").disabled=false};
}
function submit(action,extra={}){
 if(active||!ready&&action!=="restore")return;const id=++sequence;
 active={id,action,timer:setTimeout(()=>restart("Execution time limit reached; last saved session retained."),30000)};
 busy(true);notice("Working locally…");worker.postMessage({id,action,...extra});
}
function restart(message){
 if(active)clearTimeout(active.timer);active=null;worker?.terminate();ready=false;delete document.documentElement.dataset.ameReady;start();submit("restore",{session});notice(message);
}
function select(name,args){
 if(!Object.hasOwn(modes,name))return;mode=name;$("mode-title").textContent=modes[name].label;
 for(const b of $("modes").children)b.setAttribute("aria-current",String(b.dataset.mode===name));
 $("fields").replaceChildren();
 modes[name].fields.forEach((text,i)=>{const label=make("label",text,"field"),field=make("textarea");field.rows=2;field.maxLength=4096;field.required=true;field.value=(args||modes[name].example)[i]||"";label.append(field);$("fields").append(label)});
}
for(const [id,m] of Object.entries(modes)){const button=make("button",m.label);button.dataset.mode=id;button.addEventListener("click",()=>select(id));$("modes").append(button)}
function renderSession(){
 $("history").replaceChildren();for(const r of session.history){const button=make("button",modes[r.mode].label+" · "+r.args[0].slice(0,48));button.addEventListener("click",()=>select(r.mode,r.args));$("history").append(button)}
 const records=session.graph.records;$("graph-summary").textContent=records.length+" findings · "+records.filter(r=>r.status==="PROVED").length+" proved · "+records.filter(r=>r.status==="REFUTED").length+" refuted";
 $("graph").replaceChildren();for(const r of records){const row=make("div",undefined,"record");row.append(make("strong",r.status),make("div",r.source));const b=make("button","Inspect claim");b.addEventListener("click",()=>{select("claim",[r.left,r.right]);last=r;$("result").textContent=exportText(r);$("export-result").disabled=false;renderVisual(r)});row.append(b);$("graph").append(row)}
 const findings=session.findings??[];
 if(findings.length)$("graph").append(make("h2","Rational, trigonometric & finite-algebra findings · "+findings.length));
 for(const r of findings){const row=make("div",undefined,"record");row.append(make("strong",r.status),make("div",(Array.isArray(r.left)?JSON.stringify(r.left):r.left)+" = "+(Array.isArray(r.right)?JSON.stringify(r.right):r.right)));const b=make("button","Inspect extended finding");b.addEventListener("click",()=>{const rational=r.schema==="ame-rational-identity-v1";if(r.schema==="ame-finite-law-v1")select("finite-law",[JSON.stringify(r.table),JSON.stringify(r.left),JSON.stringify(r.right)]);else select(rational?"rational-claim":"circle-claim",rational?[r.left,r.right,r.variable]:[r.left,r.right]);last=r;$("result").textContent=exportText(r);$("export-result").disabled=false;renderVisual(r)});row.append(b);$("graph").append(row)}
}
const NS="http://www.w3.org/2000/svg";
function element(tag,attributes){const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attributes))e.setAttribute(k,String(v));return e}
function renderVisual(r){
 const root=$("visual");root.replaceChildren();
 const model=r.schema==="ame-conic-v1"?conicPreview(r):r.model?geometryPreview(r.model,r.coordinates):null;
 if(model){
  root.append(make("h2","Geometric preview (approximate)"));const svg=element("svg",{viewBox:"0 0 500 320",role:"img","aria-label":model.kind+" plot"});
  const [xmin,xmax,ymin,ymax]=model.bounds,scale=Math.min(450/(xmax-xmin),270/(ymax-ymin)),cx=(xmin+xmax)/2,cy=(ymin+ymax)/2;
  const X=x=>250+(x-cx)*scale,Y=y=>160-(y-cy)*scale;
  if(xmin<=0&&xmax>=0)svg.append(element("line",{x1:X(0),x2:X(0),y1:15,y2:305,stroke:"#64748b"}));
  if(ymin<=0&&ymax>=0)svg.append(element("line",{x1:15,x2:485,y1:Y(0),y2:Y(0),stroke:"#64748b"}));
  if(model.points.length===1){const [x,y]=model.points[0];svg.append(element("circle",{cx:X(x),cy:Y(y),r:5,fill:"#65b8f4"}))}
  else for(const segment of model.segments||[model.points])svg.append(element("polyline",{points:segment.map(([x,y])=>X(x)+","+Y(y)).join(" "),fill:"none",stroke:"#65b8f4","stroke-width":2}));
  root.append(svg);
 }else if((r.model&&r.model.schema!=="ame-finite-model-v1")||r.schema==="ame-conic-v1")root.append(make("p","No supported numeric plot for "+(r.model?.kind||r.kind)));
 const proof=proofPreview(r.proof);
 if(proof){root.append(make("h2","Proof DAG · "+proof.nodes.length+" nodes"));for(const n of proof.nodes){const row=make("div",undefined,"proof-row");row.append(make("strong","#"+n.id+" · "+n.rule),make("div",JSON.stringify(n.formula)),make("div",n.parents.length?"← "+n.parents.map(p=>"#"+p).join(", "):"No dependencies"));root.append(row)}}
 if(r.status==="REFUTED"&&r.model?.schema==="ame-finite-model-v1")root.append(make("h2","Verified finite countermodel · domain size "+r.model.size));
 if(r.coq)root.append(make("p","Coq source generated. Run coqc against the formal kernel to obtain machine-checked proof evidence."));
 if(r.summary)root.append(make("h2","Experiment: "+r.summary.PROVED+" proved / "+r.summary.REFUTED+" refuted / "+r.summary.INCONCLUSIVE+" inconclusive"));
}
function download(name,value){
 try{const url=URL.createObjectURL(new Blob([exportText(value)],{type:"application/json"})),a=make("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}catch(e){notice(e.message)}
}
$("request").addEventListener("submit",e=>{e.preventDefault();submit("run",{request:{mode,args:[...$("fields").querySelectorAll("textarea")].map(x=>x.value)}})});
$("cancel").addEventListener("click",()=>restart("Cancelled; prior session retained."));
$("example").addEventListener("click",()=>select(mode));
$("export-session").addEventListener("click",()=>download("aetherame-session.json",session));
$("export-graph").addEventListener("click",()=>download("aetherame-graph.json",session.graph));
$("export-result").addEventListener("click",()=>{if(last!==null){if(last.coq){const url=URL.createObjectURL(new Blob([last.coq],{type:"text/plain"})),a=make("a");a.href=url;a.download="GeneratedIdentity.v";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}else download("aetherame-result.json",last)}});
$("clear").addEventListener("click",()=>{if(confirm("Clear this local session and graph?"))submit("clear")});
$("import-file").addEventListener("change",async e=>{const f=e.target.files[0];try{if(!f)return;if(f.size>16*1024*1024)throw Error("Import size limit");const data=importText(await f.text());if(data.schema==="ame-discovery-graph-v1")submit("graph",{graph:data});else submit("restore",{session:data})}catch(err){notice("Import rejected: "+err.message)}finally{e.target.value=""}});
$("reload-saved").addEventListener("click",()=>{if(!ready||active)return;try{const raw=localStorage.getItem(STORAGE),next=raw?importText(raw):emptySession();if(!confirm("Replace in-memory research with the saved session? Export first if needed."))return;storedVersion=raw;submit("restore",{session:next})}catch(e){notice("Saved session could not be read: "+e.message)}});
window.addEventListener("storage",e=>{if(e.key===STORAGE&&e.newValue!==storedVersion){storageConflict=true;if(!active&&ready)notice("Saved session changed in another tab. Export or reload before replacing it.")}});
select(mode);busy(false);start();let saved;try{const raw=localStorage.getItem(STORAGE);storedVersion=raw;if(raw)saved=importText(raw)}catch(e){notice("Saved session could not be read: "+e.message)}
submit("restore",{session:saved||session});
