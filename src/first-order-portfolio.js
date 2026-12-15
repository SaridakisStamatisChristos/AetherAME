import {proveHorn} from "./horn.js";
import {proveFirstOrder} from "./first-order.js";
import {findFiniteCountermodel,verifyFiniteCountermodel} from "./finite-model.js";
// Iterative depth and bounded model exploration; neither exhaustion implies truth.
export function reasonFirstOrder(premises,goal,{depth=24,budget=60000,maxDomain=3,maxModels=20000}={}){
 if(!Number.isInteger(depth)||depth<1||depth>32||!Number.isInteger(budget)||budget<1||budget>100000)return {status:"INVALID_INPUT"};
 const horn=proveHorn(premises,goal,{maxWork:Math.min(100000,budget)});if(horn.status==="PROVED")return horn;
 const quick=findFiniteCountermodel(premises,goal,{maxDomain:Math.min(maxDomain,2),maxModels:Math.min(maxModels,1024),maxWork:100000});
 if(quick.status==="REFUTED")return quick;
 const attempts=[],depths=[...new Set([Math.min(depth,6),Math.min(depth,12),depth])];
 for(let i=0;i<depths.length;i++){const r=proveFirstOrder(premises,goal,{depth:depths[i],budget:Math.max(1,Math.floor(budget/depths.length))});attempts.push({depth:depths[i],status:r.status,expanded:r.expanded??null});if(r.status==="PROVED"||r.status==="INVALID_INPUT")return {...r,attempts}}
 const model=findFiniteCountermodel(premises,goal,{maxDomain,maxModels});return model.status==="REFUTED"?{...model,attempts}:{status:"INCONCLUSIVE",attempts,modelSearch:model};
}
