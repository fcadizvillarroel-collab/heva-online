'use strict';
const {timingSafeEqual}=require('node:crypto');
const Quality=require('../../lib/permanent-quality-standard.cjs');
const Provenance=require('../../lib/review-provenance.cjs');
function authorized(req){
 const expected=String(process.env.HEVA_CHATGPT_ACTION_TOKEN||'');
 const supplied=/^Bearer (.+)$/i.exec(String(req.headers?.authorization||''))?.[1]||'';
 if(expected.length<32||!supplied||expected.length!==supplied.length)return false;
 return timingSafeEqual(Buffer.from(expected),Buffer.from(supplied));
}
const criterionIds=new Set(['alineacion','rigor','habilidades','andragogia','accesibilidad','estrategia','evaluacion','fuentes']);
module.exports=async function handler(req,res){
 require('../_cors.cjs').applyCors(req,res,{methods:'POST,OPTIONS',headers:'Content-Type, Authorization'});
 if(req.method==='OPTIONS')return res.status(200).end();
 if(req.method!=='POST')return res.status(405).json({error:'Utilice POST.'});
 if(!authorized(req))return res.status(401).json({codigo:'COORDINATION_AUTH_REQUIRED',error:'Credencial de integración inválida o no configurada.'});
 const body=req.body||{},material=body.material,review=body.review;
 if(!material||typeof material!=='object'||Array.isArray(material)||JSON.stringify(material).length>180000||material.versionPedagogica!==3)return res.status(400).json({error:'Material HEVA inválido, versión no admitida o demasiado extenso.'});
 const authors=Provenance.contributors(material);
 if(material.autoriaBloques?.completa===false||!authors.length||authors.some(provider=>!['gemini','groq'].includes(provider)))return res.status(409).json({codigo:'REVIEW_NOT_INDEPENDENT',error:'La revisión ChatGPT solo se admite como externa cuando la autoría y las ediciones registradas proceden de Gemini o Groq.'});
 if(!review||typeof review!=='object'||!Array.isArray(review.criterios)||!Array.isArray(review.hallazgos)||review.criterios.length!==8)return res.status(400).json({error:'La revisión debe contener los ocho criterios del contrato HEVA.'});
 const ids=review.criterios.map(x=>x?.id);
 if(ids.some(id=>!criterionIds.has(id))||new Set(ids).size!==8)return res.status(400).json({error:'Los identificadores de los ocho criterios no cumplen el contrato.'});
 for(const c of review.criterios){if(!['cumple','requiere_ajuste','no_verificable'].includes(c.estado)||typeof c.fundamento!=='string'||!c.fundamento.trim())return res.status(400).json({error:'Cada criterio requiere estado y fundamento.'});}
 if(review.hallazgos.length>80)return res.status(400).json({error:'La revisión supera el máximo de 80 hallazgos.'});
 for(const f of review.hallazgos){const checked=Quality.validateFinding(f);if(!checked.valid)return res.status(400).json({error:'Hallazgo inválido.',detalle:checked.errors});}
 const normalized={...review,integridadInforme:review.integridadInforme==='parcial'?'parcial':'completa',fecha:new Date().toISOString(),proveedor:'chatgpt_external',alcance:'Revisión externa recibida por integración autenticada. No constituye aprobación docente.'};
 const controlCalidadPermanente=Quality.attachIndependentReview(material,normalized,{proveedor:'chatgpt_external',modelo:String(review.modelo||'ChatGPT Action'),fecha:normalized.fecha});
 controlCalidadPermanente.revisionIndependiente.hallazgosEstructurados=review.hallazgos;
 const result={...material,controlCalidadPermanente,revisionExternaHEVA:normalized};
 return res.status(200).json({exito:true,material:result,controlCalidadPermanente,requiereImportacionEnHEVA:true,persistenciaRemota:'no_realizada',aprobacionDocente:'pendiente'});
};
