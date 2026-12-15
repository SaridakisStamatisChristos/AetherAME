import {exactToolkit} from "./exact-tools.js";
import {check} from "./checker.js";
function independentCalculus(make,check){
 function verifyCalculus(source,record){
  try{
   const k=make(),{need,read,mul,add,sub,q,pow,eq,Z}=k;
   if(record?.schema==="ame-definite-v1"){
    need(record.status==="TRANSFORMED"&&record.primitive?.operation==="integral"&&record.primitive.variable===record.variable,"invalid primitive");
    const verdict=verifyCalculus(source,record.primitive);if(verdict.status!=="VALID")return verdict;
    const terms=record.primitive.resultCertificate.normalForm,lo=read(record.lower),hi=read(record.upper);
    let value=Z;for(const t of terms){need(t.powers.every(([v])=>v===record.variable),"not univariate");const n=t.powers[0]?.[1]||0;value=add(value,mul(read(t.coefficient),sub(pow(hi,n),pow(lo,n))))}
    need(eq(value,read(record.value)),"wrong endpoint evaluation");
    const certificate=check(record.certificate.source,record.certificate.certificate);need(certificate.status==="VALID"&&record.certificate.certificate.status==="IDENTITY","wrong endpoint certificate");
    return {status:"VALID"};
   }
   need(record?.schema==="ame-calculus-v1"&&record.status==="TRANSFORMED"&&["derivative","integral"].includes(record.operation),"invalid calculus record");
   const variable=record.variable;need(typeof variable==="string"&&/^[A-Za-z_][A-Za-z_0-9]{0,31}$/.test(variable),"bad variable");
   for(const [text,cert] of [[source,record.sourceCertificate],[record.expression,record.resultCertificate]]){const verdict=check(text,cert);if(verdict.status!=="VALID")return verdict;need(cert.status==="NORMALIZED","not expression")}
   const integral=record.operation==="integral",from=(integral?record.resultCertificate:record.sourceCertificate).normalForm,to=(integral?record.sourceCertificate:record.resultCertificate).normalForm;
   const expected=new Map();
   for(const t of from){const exponent=t.powers.find(([v])=>v===variable)?.[1]||0;if(!exponent){need(!integral,"primitive must omit arbitrary integration constant");continue}
    const powers=t.powers.map(([v,e])=>[v,e-(v===variable?1:0)]).filter(([,e])=>e>0);expected.set(JSON.stringify(powers),mul(read(t.coefficient),q(BigInt(exponent))))}
   need(expected.size===to.length&&to.every(t=>{const c=expected.get(JSON.stringify(t.powers));return c&&eq(c,read(t.coefficient))}),"wrong derivative");
   need(record.constantOfIntegration===(integral?"ARBITRARY_FUNCTION_INDEPENDENT_OF_VARIABLE":null),"incorrect integration constant");
   if(integral){const v=check(record.inverse.source,record.inverse.certificate);need(v.status==="VALID"&&record.inverse.certificate.status==="IDENTITY","bad inverse certificate")}else need(record.inverse===null,"unexpected inverse");
   return {status:"VALID"};
  }catch(e){return {status:e.name==="BudgetError"?"INCONCLUSIVE":"INVALID",reason:e.message}}
 }
 return verifyCalculus;
}
export const verifyCalculus=independentCalculus(exactToolkit,check);
