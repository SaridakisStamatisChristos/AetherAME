import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {fileURLToPath,pathToFileURL} from "node:url";
import {resolve} from "node:path";
const routes=new Map([
 ["/","web/index.html"],["/web/index.html","web/index.html"],["/web/app.js","web/app.js"],["/web/style.css","web/style.css"],["/web/worker.js","web/worker.js"],
 ...["index","kernel","checker","algebra","logic","proof-checker","prover","transmutation","discovery","workstation","exact-tools","algebra-checker","real-algebra","factor-complete","rational-checker","first-order-core","first-order-checker","first-order","conics","calculus-checker","multivariate","rational-integral","elementary-calculus","discovery-campaign","real-checker","elementary-checker","session-store","multivariate-checker","factor-checker","finite-model","first-order-portfolio","rational-discovery","circle-discovery","formal-export","advanced-integration","horn","formal-extended","formal-propositional","exponential-integral","finite-algebra","universal-decision","formal-multivariate","rational-exp-integral","rational-exp-checker","epr"].map(name=>["/src/"+name+".js","src/"+name+".js"])
]);
const types={html:"text/html; charset=utf-8",js:"text/javascript; charset=utf-8",css:"text/css; charset=utf-8"};
const headers={"Content-Security-Policy":"default-src 'none'; script-src 'self'; style-src 'self'; worker-src 'self'; connect-src 'self'; img-src 'self' blob:; base-uri 'none'; frame-ancestors 'none'; form-action 'none'","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","Cache-Control":"no-store"};
export function createWorkstationServer(){
 return createServer(async(req,res)=>{
  const finish=(status,body,type="text/plain; charset=utf-8")=>{res.writeHead(status,{...headers,"Content-Type":type});res.end(req.method==="HEAD"?undefined:body)};
  if(!["GET","HEAD"].includes(req.method))return finish(405,"Method not allowed");
  // Loopback only; prevent DNS rebinding through an arbitrary Host header.
  if(!/^127\.0\.0\.1(?::\d+)?$/.test(req.headers.host||""))return finish(403,"Host not allowed");
  const path=routes.get(req.url?.split("?")[0]);if(!path)return finish(404,"Not found");
  try{const data=await readFile(new URL("../"+path,import.meta.url));finish(200,data,types[path.split(".").at(-1)])}catch{finish(500,"Unable to read application asset")}
 });
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const port=Number(process.env.PORT||8787);if(!Number.isInteger(port)||port<1||port>65535)throw Error("Invalid PORT");
 const server=createWorkstationServer();server.listen(port,"127.0.0.1",()=>console.log("AetherAME: http://127.0.0.1:"+port));
}
