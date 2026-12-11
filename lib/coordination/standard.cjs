'use strict';
const standard=require('../../config/heva-quality-standard.v1.json');
const aiArchitecture=require('../../config/heva-ai-architecture.v1.json');
const AIOrchestrator=require('../ai-orchestrator.cjs');
module.exports=async function handler(req,res){
 require('../../api/_cors.cjs').applyCors(req,res,{methods:'GET,OPTIONS',headers:'Content-Type'});
 if(req.method==='OPTIONS')return res.status(200).end();
 if(req.method!=='GET')return res.status(405).json({error:'Utilice GET.'});
 res.setHeader('Cache-Control','public, max-age=300, stale-while-revalidate=600');
 return res.status(200).json({standard_id:standard.standard_id,version:standard.version,status:standard.status,dimensions:standard.dimensions,states:standard.states,severities:standard.severities,finding_schema:standard.finding_schema,principles:standard.principles,governance:standard.governance,source:'HEVA repository; versioned standard',ai_architecture:aiArchitecture,ai_runtime:AIOrchestrator.publicCapabilities({gemini:{role:'primary',capabilities:'provider_api_only; model_features_must_be_verified'},groq:{role:'fallback',capabilities:'provider_api_only; model_features_must_be_verified'},openai:{role:'optional',enabledByDefault:false,requiresExplicitOptIn:true}})});
};
