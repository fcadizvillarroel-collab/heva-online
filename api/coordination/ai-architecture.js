'use strict';
const architecture=require('../../config/heva-ai-architecture.v1.json');
const Engine=require('../../lib/ai-orchestrator.cjs');
module.exports=async function handler(req,res){
 require('../_cors.cjs').applyCors(req,res,{methods:'GET,OPTIONS',headers:'Content-Type'});
 if(req.method==='OPTIONS')return res.status(200).end();
 if(req.method!=='GET')return res.status(405).json({error:'Utilice GET.'});
 res.setHeader('Cache-Control','public, max-age=300, stale-while-revalidate=600');
 return res.status(200).json({
  architecture,
  runtime:Engine.publicCapabilities({
   gemini:{role:'primary',capabilities:'provider_api_only; model_features_must_be_verified'},
   groq:{role:'fallback',capabilities:'provider_api_only; model_features_must_be_verified'},
   openai:{role:'optional',enabledByDefault:false,requiresExplicitOptIn:true}
  })
 });
};
