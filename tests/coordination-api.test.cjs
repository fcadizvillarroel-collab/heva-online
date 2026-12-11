'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
function response(){
 return {statusCode:200,headers:{},body:null,setHeader(k,v){this.headers[k]=v;},status(n){this.statusCode=n;return this;},json(v){this.body=v;return this;},end(){return this;}};
}
test('coordination standard endpoint exposes versioned public manifest',async()=>{
 const handler=require('../api/coordination/standard.js'),res=response();
 await handler({method:'GET',headers:{}},res);
 assert.equal(res.statusCode,200);
 assert.equal(res.body.standard_id,'HEVA_MASTER_STANDARD');
 assert.equal(res.body.dimensions.length,13);
 assert.equal(res.body.version,'1.0.0');
});
test('coordination review endpoint rejects missing token',async()=>{
 const handler=require('../api/coordination/independent-review.js'),res=response();
 const previous=process.env.HEVA_CHATGPT_ACTION_TOKEN;delete process.env.HEVA_CHATGPT_ACTION_TOKEN;
 try{await handler({method:'POST',headers:{},body:{}},res);assert.equal(res.statusCode,401);assert.equal(res.body.codigo,'COORDINATION_AUTH_REQUIRED');}
 finally{if(previous!==undefined)process.env.HEVA_CHATGPT_ACTION_TOKEN=previous;}
});
test('coordination review endpoint rejects unsupported method',async()=>{
 const handler=require('../api/coordination/independent-review.js'),res=response();
 await handler({method:'GET',headers:{}},res);
 assert.equal(res.statusCode,405);
});

test('coordination review endpoint attaches a valid independent ChatGPT review without approving',async()=>{
 const handler=require('../api/coordination/independent-review.js'),res=response();
 const previous=process.env.HEVA_CHATGPT_ACTION_TOKEN;process.env.HEVA_CHATGPT_ACTION_TOKEN='test-token-with-at-least-thirty-two-characters';
 const material={versionPedagogica:3,titulo:'Guía EPJA',objetivoAprendizaje:'OA literal',autoriaIA:{proveedor:'gemini',modelo:'modelo-prueba'}};
 const ids=['alineacion','rigor','habilidades','andragogia','accesibilidad','estrategia','evaluacion','fuentes'];
 const review={integridadInforme:'completa',criterios:ids.map(id=>({id,estado:'cumple',fundamento:'Comprobación documentada para '+id})),hallazgos:[]};
 try{
  await handler({method:'POST',headers:{authorization:'Bearer test-token-with-at-least-thirty-two-characters'},body:{material,review}},res);
  assert.equal(res.statusCode,200);
  assert.equal(res.body.exito,true);
  assert.equal(res.body.material.controlCalidadPermanente.revisionIndependiente.proveedor,'chatgpt_external');
  assert.equal(res.body.material.controlCalidadPermanente.aprobacionDocente.estado,'pendiente');
  assert.deepEqual(res.body.material.controlCalidadPermanente.revisionIndependiente.hallazgosEstructurados,[]);
  assert.equal(res.body.requiereImportacionEnHEVA,true);
 }finally{if(previous===undefined)delete process.env.HEVA_CHATGPT_ACTION_TOKEN;else process.env.HEVA_CHATGPT_ACTION_TOKEN=previous;}
});
test('coordination review endpoint rejects a ChatGPT-authored material as non-independent',async()=>{
 const handler=require('../api/coordination/independent-review.js'),res=response();
 const previous=process.env.HEVA_CHATGPT_ACTION_TOKEN;process.env.HEVA_CHATGPT_ACTION_TOKEN='test-token-with-at-least-thirty-two-characters';
 const material={versionPedagogica:3,autoriaIA:{proveedor:'openai'}};
 try{
  await handler({method:'POST',headers:{authorization:'Bearer test-token-with-at-least-thirty-two-characters'},body:{material,review:{}}},res);
  assert.equal(res.statusCode,409);
  assert.equal(res.body.codigo,'REVIEW_NOT_INDEPENDENT');
 }finally{if(previous===undefined)delete process.env.HEVA_CHATGPT_ACTION_TOKEN;else process.env.HEVA_CHATGPT_ACTION_TOKEN=previous;}
});

test('HEVA loads the explicit external-review bridge after its local review studio',()=>{
 const fs=require('node:fs');
 const html=fs.readFileSync(require('node:path').join(__dirname,'..','index.html'),'utf8');
 const studio=html.indexOf('/heva-review-studio.js');
 const bridge=html.indexOf('/heva-external-review-bridge.js');
 assert.ok(studio>=0&&bridge>studio,'external bridge must load after review studio');
 const script=fs.readFileSync(require('node:path').join(__dirname,'..','heva-external-review-bridge.js'),'utf8');
 for(const contract of ['HEVA_CHATGPT_REVIEW_REQUEST_v1','revisionExternaHEVA','controlCalidadPermanente','aprobacionDocente','HEVAReviewBridge.applyMaterial'])assert.ok(script.includes(contract));
});

test('coordination review endpoint rejects incomplete or mixed-provider block provenance',async()=>{
 const handler=require('../api/coordination/independent-review.js');
 const previous=process.env.HEVA_CHATGPT_ACTION_TOKEN;process.env.HEVA_CHATGPT_ACTION_TOKEN='test-token-with-at-least-thirty-two-characters';
 const review={criterios:[],hallazgos:[]};
 try{
  for(const autoriaBloques of [{completa:false,proveedores:['gemini']},{completa:true,proveedores:['gemini','openai']} ]){
   const res=response();
   await handler({method:'POST',headers:{authorization:'Bearer test-token-with-at-least-thirty-two-characters'},body:{material:{versionPedagogica:3,autoriaIA:{proveedor:'gemini'},autoriaBloques},review}},res);
   assert.equal(res.statusCode,409);
   assert.equal(res.body.codigo,'REVIEW_NOT_INDEPENDENT');
  }
 }finally{if(previous===undefined)delete process.env.HEVA_CHATGPT_ACTION_TOKEN;else process.env.HEVA_CHATGPT_ACTION_TOKEN=previous;}
});

test('HEVA AI architecture endpoint exposes capability limits without claiming unverified features',async()=>{
 const handler=require('../api/coordination/ai-architecture.js'),res=response();
 await handler({method:'GET',headers:{}},res);
 assert.equal(res.statusCode,200);
 assert.equal(res.body.architecture.architecture_id,'heva_ai_orchestration');
 assert.equal(res.body.architecture.current_runtime.paid_provider.enabled_by_default,false);
 assert.equal(res.body.runtime.capabilityPolicy.includes('No inferir arquitectura'),true);
 assert.equal(res.body.architecture.advanced_inference.latent_moe.status,'not_implemented_in_HEVA');
});
