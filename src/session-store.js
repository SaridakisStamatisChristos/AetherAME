// Browser storage compare-and-swap. Web Locks serialize cooperating tabs.
export async function saveSessionVersion(storage,locks,key,expected,value){
 if(typeof value!=="string"||!(expected===null||typeof expected==="string"))throw Error("invalid storage value");
 if(!locks||typeof locks.request!=="function")return {status:"NO_LOCK"};
 return locks.request("aetherame-session:"+key,{mode:"exclusive"},()=>{
  if(storage.getItem(key)!==expected)return {status:"CONFLICT"};
  storage.setItem(key,value);return {status:"SAVED",version:value};
 });
}
