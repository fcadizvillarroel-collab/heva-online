'use strict';

// One Vercel Function serves the coordination endpoints to stay within the
// Hobby plan's 12-function deployment limit. Public paths remain unchanged.
const routes={
 standard:require('../../lib/coordination/standard.cjs'),
 'independent-review':require('../../lib/coordination/independent-review.cjs')
};
module.exports=async function handler(req,res){
 const action=String(req.query?.action||'');
 const target=routes[action];
 if(!target){
  require('../_cors.cjs').applyCors(req,res,{methods:'GET,POST,OPTIONS',headers:'Content-Type, Authorization'});
  if(req.method==='OPTIONS')return res.status(200).end();
  return res.status(404).json({error:'Ruta de coordinación no admitida.'});
 }
 return target(req,res);
};
