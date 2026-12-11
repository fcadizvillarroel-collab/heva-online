'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {call}=require('../api/_providers.cjs');

function jsonResponse(status,payload,headers={}){
 return new Response(JSON.stringify(payload),{status,headers:{'content-type':'application/json',...headers}});
}
async function withFetch(mock,fn){
 const original=global.fetch;
 global.fetch=mock;
 try{return await fn();}finally{global.fetch=original;}
}

test('el proveedor Gemini recibe el prompt íntegro y devuelve autoría verificable',async()=>{
 await withFetch(async(url,init)=>{
  assert.match(String(url),/generativelanguage\.googleapis\.com/);
  assert.equal(init.method,'POST');
  assert.equal(init.headers['x-goog-api-key'],'gemini-test-key');
  const body=JSON.parse(init.body);
  assert.match(body.contents[0].parts[0].text,/OA literal y límites de la tarea/);
  assert.equal(body.generationConfig.responseMimeType,'application/json');
  return jsonResponse(200,{candidates:[{finishReason:'STOP',content:{parts:[{text:'{"titulo":"Guía EPJA"}'}]}}]});
 },async()=>{
  const result=await call('OA literal y límites de la tarea','','gemini-test-key','');
  assert.deepEqual(result.value,{titulo:'Guía EPJA'});
  assert.equal(result.provider,'gemini');
  assert.equal(result.model,'gemini-3.5-flash-lite');
 });
});

test('si Gemini no está disponible, Groq recibe el esfuerzo de razonamiento solicitado',async()=>{
 const requests=[];
 await withFetch(async(url,init)=>{
  requests.push({url:String(url),body:JSON.parse(init.body)});
  if(String(url).includes('generativelanguage'))return jsonResponse(503,{error:{message:'temporarily unavailable'}});
  return jsonResponse(200,{choices:[{finish_reason:'stop',message:{content:'{"titulo":"Respaldo Groq"}'}}]});
 },async()=>{
  const result=await call('Prompt completo','','gemini-test-key','groq-test-key',[],{reasoningEffort:'high'});
  assert.deepEqual(result.value,{titulo:'Respaldo Groq'});
  assert.equal(result.provider,'groq');
  const groq=requests.find(x=>x.url.includes('api.groq.com'));
  assert.ok(groq);
  assert.equal(groq.body.reasoning_effort,'high');
  assert.equal(groq.body.model,'openai/gpt-oss-120b');
  assert.equal(groq.body.messages[1].content,'Prompt completo');
 });
});

test('si ambos proveedores agotan cuota, el error conserva el código de rate limit',async()=>{
 await withFetch(async(url)=>{
  if(String(url).includes('generativelanguage'))return jsonResponse(429,{error:{message:'quota exceeded'}},{'retry-after':'30'});
  return jsonResponse(429,{error:{message:'rate limited'}},{'retry-after':'45'});
 },async()=>{
  await assert.rejects(
   call('Prompt','','gemini-test-key','groq-test-key'),
   error=>error.code==='AI_RATE_LIMIT'&&error.retryAfter===45
  );
 });
});

test('Groq recorre modelos vigentes y aplica reasoning_effort también a Qwen',async()=>{
 const attempted=[];
 await withFetch(async(url,init)=>{
  const body=JSON.parse(init.body);
  attempted.push(body.model);
  if(body.model!=='qwen/qwen3.8-27b')return jsonResponse(404,{error:{message:'model unavailable'}});
  assert.equal(body.reasoning_effort,'high');
  return jsonResponse(200,{choices:[{finish_reason:'stop',message:{content:'{"titulo":"Qwen de respaldo"}'}}]});
 },async()=>{
  const result=await call('Prompt de respaldo','','','groq-test-key',[],{reasoningEffort:'high'});
  assert.equal(result.provider,'groq');
  assert.equal(result.model,'qwen/qwen3.8-27b');
  assert.deepEqual(result.value,{titulo:'Qwen de respaldo'});
  assert.deepEqual(attempted,['openai/gpt-oss-120b','openai/gpt-oss-20b','qwen/qwen3.8-27b']);
  assert(!attempted.includes('llama-3.1-8b-instant'),'No debe invocarse el modelo retirado del fallback.');
 });
});
