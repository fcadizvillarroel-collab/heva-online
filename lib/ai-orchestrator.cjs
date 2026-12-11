'use strict';

// HEVA Reasoning Engine: orchestration policy, not a model implementation.
// It routes work by educational task and records only capabilities verified
// by the selected inference provider. It does not claim to implement Mamba,
// MoE, LatentMoE, MTP, NVFP4, SFT, RL or MOPD itself.
const VERSION='1.0.0';
const BUDGETS=Object.freeze({
  basic:{label:'Básico',maxOutputTokens:1800,depth:'resolver la tarea con comprobaciones esenciales'},
  standard:{label:'Estándar',maxOutputTokens:3600,depth:'analizar objetivo, secuencia, evidencias y coherencia'},
  high:{label:'Alto',maxOutputTokens:5200,depth:'contrastar alternativas, validez, accesibilidad y transferencia'},
  deep:{label:'Profundo',maxOutputTokens:6000,depth:'auditar adversarialmente supuestos, fuentes, errores y consistencia'}
});
const EXPERTS=Object.freeze({
  curricular:'Verifica literalidad del OA, marco y correspondencia objetivo-actividad-evidencia; no inventes códigos.',
  disciplinary:'Contrasta conceptos, procedimientos, hechos y vocabulario propios de la asignatura; declara límites de fuentes.',
  pedagogical:'Diseña progresión, modelamiento, práctica guiada, autonomía y pertinencia andragógica EPJA.',
  accessibility:'Propone apoyos DUA graduados sin infantilizar ni reducir el aprendizaje esperado.',
  assessment:'Comprueba validez, consignas, distractores, claves, puntajes, rúbricas y retroalimentación.',
  adversarial:'Busca ambigüedades, contradicciones, redundancias, supuestos y casos límite.'
});
const MATERIAL_EXPERTS=Object.freeze({
  GUIA:['curricular','disciplinary','pedagogical','accessibility','assessment'],
  EVALUACION:['curricular','disciplinary','assessment','accessibility','adversarial'],
  PRESENTACION:['curricular','disciplinary','pedagogical','accessibility'],
  PLANIFICACION:['curricular','pedagogical','accessibility','assessment'],
  TALLER:['curricular','disciplinary','pedagogical','accessibility','assessment'],
  ACCESIBLE:['curricular','disciplinary','pedagogical','accessibility','assessment']
});
function complexityScore(plan={}){
  let score=0;
  const type=String(plan.tipoMaterial||'GUIA').toUpperCase();
  if(type==='EVALUACION')score+=2;
  if(type==='PRESENTACION'||type==='PLANIFICACION')score+=2;
  if(plan.planIntegrado)score+=2;
  if(plan.disenoPedagogico)score+=1;
  if(plan.textoReferencia)score+=1;
  if(plan.adecuacionesPIE?.length||plan.apoyosInclusivos?.length)score+=1;
  if(plan.documentosBase?.length)score+=1;
  if((plan.cantAlternativas||0)+(plan.cantDesarrollo||0)+(plan.cantCasos||0)>=12)score+=1;
  return score;
}
function suggestedBudget(plan={}){
  const score=complexityScore(plan);
  return score>=6?'deep':score>=4?'high':score>=2?'standard':'basic';
}
function resolve(plan={},requested='auto'){
  const budget=Object.hasOwn(BUDGETS,requested)?requested:requested==='auto'?suggestedBudget(plan):'standard';
  const type=String(plan.tipoMaterial||'GUIA').toUpperCase();
  const experts=[...(MATERIAL_EXPERTS[type]||MATERIAL_EXPERTS.GUIA)];
  if(budget==='deep'&&!experts.includes('adversarial'))experts.push('adversarial');
  return {
    version:VERSION,
    policy:'heva_task_specialist_orchestration',
    budget,
    budgetLabel:BUDGETS[budget].label,
    reasoningEffort:budget==='basic'?'low':budget==='standard'?'medium':'high',
    complexityScore:complexityScore(plan),
    experts:experts.map(id=>({id,role:EXPERTS[id]})),
    providerPolicy:{primary:'gemini',fallback:'groq',paidProvider:'disabled_unless_explicit_opt_in',selection:'existing_provider_adapter'},
    advancedInference:{mambaAttention:'provider_capability_required',moe:'provider_capability_required',latentMoe:'provider_capability_required',mtp:'provider_capability_required',nvfp4:'hardware_and_model_compatibility_required'},
    training:{sft:'dataset_and_evaluation_required',rl:'verified_reward_model_or_rubric_required',mopd:'multiple_teacher_outputs_and_distillation_pipeline_required'},
    approval:'teacher_required'
  };
}
function instruction(policy){
  const roles=policy.experts.map(x=>'- '+x.id+': '+x.role).join('\n');
  const depth=BUDGETS[policy.budget].depth;
  return '\n\nORQUESTACIÓN HEVA REASONING ENGINE v'+VERSION+
    '\nPresupuesto de razonamiento: '+policy.budgetLabel+'. Profundidad: '+depth+'.'+
    '\nEspecialistas que deben coordinarse dentro de esta respuesta (no afirmes que son modelos separados):\n'+roles+
    '\nReglas de coordinación: primero fija el OA y sus límites; después desarrolla el contenido disciplinar; diseña la secuencia didáctica y los apoyos; valida la evidencia y el instrumento; finalmente busca contradicciones y errores. Distingue hechos comprobados, inferencias y propuestas. Si falta fuente, marca no verificable; nunca inventes citas, OA, datos ni referencias. Corrige solo errores sustentados y conserva las restricciones docentes. La aprobación final siempre corresponde al docente.';
}
function publicCapabilities(providerManifest={}){
  return {
    engineVersion:VERSION,
    budgets:Object.keys(BUDGETS),
    experts:Object.keys(EXPERTS),
    providerManifest,
    capabilityPolicy:'No inferir arquitectura ni cuantización a partir del nombre del proveedor o modelo; exigir metadatos documentados por el proveedor.'
  };
}
module.exports={VERSION,BUDGETS,EXPERTS,MATERIAL_EXPERTS,complexityScore,suggestedBudget,resolve,instruction,publicCapabilities};
