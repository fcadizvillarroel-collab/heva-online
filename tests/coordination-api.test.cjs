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
