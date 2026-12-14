import {execute,validateSession,appendRequest,importGraph,emptySession} from "../src/workstation.js";
let session=emptySession();
self.onmessage=({data})=>{
 try{
  let result=null;
  switch(data.action){
   case "restore":session=validateSession(data.session);break;
   case "graph":session=importGraph(session,data.graph);break;
   case "clear":session=emptySession();break;
   case "run":result=execute(data.request);session=appendRequest(session,data.request,result);break;
   default:throw Error("Unknown worker action");
  }
  self.postMessage({id:data.id,ok:true,result,session});
 }catch(error){self.postMessage({id:data.id,ok:false,error:String(error.message||error)})}
};
