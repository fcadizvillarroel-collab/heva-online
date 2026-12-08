'use strict';
const standard=require('../../config/heva-quality-standard.v1.json');
module.exports=async function handler(req,res){
 require('../_cors.cjs').applyCors(req,res,{methods:'GET,OPTIONS',headers:'Content-Type'});
 if(req.method==='OPTIONS')return res.status(200).end();
 if(req.method!=='GET')return res.status(405).json({error:'Utilice GET.'});
 res.setHeader('Cache-Control','public, max-age=300, stale-while-revalidate=600');
 return res.status(200).json({standard_id:standard.standard_id,version:standard.version,status:standard.status,dimensions:standard.dimensions,states:standard.states,severities:standard.severities,finding_schema:standard.finding_schema,principles:standard.principles,governance:standard.governance,source:'HEVA repository; versioned standard'});
};
