const {call}=require('./_providers.cjs');
const Skills=require('../heva-skills.js');
const Sources=require('../lib/document-sources.cjs');
const Q=require('../heva-quality.cjs');
const Provenance=require('../lib/review-provenance.cjs');
const P=require('../heva-pedagogy.js');
const H=require('../heva-core.js');
const Assessment=require('../heva-assessment.js');
const CurricularRegistry=require('../lib/oa-documentary-register.cjs');
const PermanentQuality=require('../lib/permanent-quality-standard.cjs');
const Workflow=require('../lib/workflow-heva-v2.cjs');
const AIOrchestrator=require('../lib/ai-orchestrator.cjs');
module.exports=async function(req,res){
 require('./_cors.cjs').applyCors(req,res,{methods:'POST,OPTIONS',headers:'Content-Type, Authorization'});

 if(req.method==='OPTIONS')return res.status(200).end();
 if(req.method!=='POST')return res.status(405).json({error:'Utilice POST.'});
 const {material,accion='revisar'}=req.body||{};
 if(!material||typeof material!=='object'||JSON.stringify(material).length>180000||material.versionPedagogica!==3||!['revisar','corregir'].includes(accion))return res.status(400).json({error:'Material o acción no admitidos.'});
  if(!(await require('./_ai-access.cjs').protect(req,res)))return;
 const author=material.autoriaIA?.proveedor,keys=[process.env.ALLOW_PAID_AI==='true'?process.env.OPENAI_API_KEY:'',process.env.GEMINI_API_KEY,process.env.GROQ_API_KEY].map(k=>(k||'').trim());
 if(!['openai','gemini','groq'].includes(author))return res.status(409).json({error:'Autoría desconocida. Genera una nueva versión para asegurar un revisor de otro proveedor.'});
 const contributors=Provenance.contributors(material);
 if(material.autoriaBloques?.completa===false)return res.status(409).json({codigo:'REVIEW_INCOMPLETE_PROVENANCE',error:'No se conoce la autoría de todos los bloques de esta versión. Se conserva el material; revisión docente pendiente.',reintentable:false});
 if(accion==='revisar'&&!Provenance.independent(material,keys).length)return res.status(409).json({codigo:'REVIEW_NO_INDEPENDENT_PROVIDER',error:'No hay un proveedor habilitado que no haya participado en la autoría o edición de esta versión. Se conserva el material; revisión docente pendiente.',proveedoresParticipantes:contributors,reintentable:false});
 let stage='fuentes';const deadline=Date.now()+55000;
 try{
  if(accion==='revisar'){
   const fuentesDocumentales=await Sources.retrieve(material.planGeneracion||material);
   const evidence=Sources.validateEvidence(material.respaldoDocumental,fuentesDocumentales);
   const updated={...material,fuentesDocumentales,respaldoDocumental:evidence.valid,incidenciasDocumentales:evidence.invalid};
   const clean={...updated};delete clean.revisionIA;delete clean.historialRevisionIA;delete clean.fuentesDocumentales;
   stage='llamada';
   const discipline=require('../experimental/subject-audit.cjs').inspectAll(updated,material.planGeneracion||material);
   const subjectPrompt='\nAUDITORÍA ESPECIALIZADA POR ASIGNATURA: '+JSON.stringify({disciplina:discipline.disciplina,criterios:discipline.criterios,observaciones:discipline.incidencias.slice(0,24),objetivo:material.planGeneracion?.objetivoAprendizaje||material.objetivoAprendizaje,marco:material.planGeneracion?.marcoCurricular||material.marcoCurricular})+'\nContrasta cada observación con el contenido real. No supongas que una heurística es un error comprobado. Revisa pertinencia al OA, ejemplos guiados, exactitud disciplinar, adecuaciones, actividades autosuficientes y evidencia evaluativa. Para hechos y objetivos exige fuentes verificables; sin ellas marca no_verificable. Mantén los ocho criterios del esquema.';
   const strategyReport=require('../experimental/strategy-delivery.js').audit(updated,material.planGeneracion||material);
   const refs=material.tipoMaterial==='EVALUACION'?Assessment.items(material).map(item=>item.ref):[];
   const itemReview=refs.length?'\nEn cada hallazgo de evaluación, indica en ubicacion exactamente el ID del ítem ('+refs.join(', ')+'). Cita la parte de la consigna, opción o criterio que fundamenta el hallazgo. Comprueba ambigüedad, claves, distractores, evidencia exigida y puntaje. Respeta la clasificación de hallazgos.':'';
   const reviewPolicy=AIOrchestrator.resolve(material.planGeneracion||material,'deep');
   const reviewPrompt=AIOrchestrator.instruction(reviewPolicy)+Q.prompt(clean)+subjectPrompt+itemReview+'\nESTRATEGIAS SOLICITADAS Y EVIDENCIA REAL: '+JSON.stringify(strategyReport)+'\nLa sección noticiaDidactica es un estímulo SIMULADO: no exijas una noticia periodística real para sus personajes o hechos ficticios; sí revisa los conceptos disciplinares y que no se atribuya a medios reales. Revisa también repeticiones: una lectura compartida puede aparecer una sola vez, pero ejemplo resuelto, práctica guiada y aplicación autónoma requieren contextos o datos y razonamientos distintos. Comprueba cada actividad integrada por su ID, recursos completos, consigna y producto. Una etiqueta estrategiasIntegradas o un planEstrategia no prueba cumplimiento. Señala las estrategias ausentes o solo nominales como requiere_ajuste, con la referencia exacta.'+Sources.evidencePrompt(fuentesDocumentales)+'\nAdemás devuelve contrastesDocumentales:[{seccion,afirmacion,fuenteId,cita}]. Citas literales breves. Una orientación o el OA no prueban hechos disciplinares. Fundamentos concisos y específicos, hallazgos sin repeticiones; conserva los ocho criterios.';
   const compactReviewPrompt=Q.compactPrompt(clean,fuentesDocumentales)+itemReview;
   let result=await call(reviewPrompt,...keys,contributors,{maxOutputTokens:4096,reasoningEffort:reviewPolicy.reasoningEffort,fallbackPrompt:compactReviewPrompt,fallbackMaxOutputTokens:2600,deadline});
   stage='informe';
   let report;
   try{report=Q.readReview(result.value)}catch(e){
    stage='llamada';
    result=await call(reviewPrompt+'\nEl informe anterior no cumple el esquema: '+e.message+' Devuelve TODOS los ocho criterios, y hallazgos con todos los campos; cada requiere_ajuste debe tener un hallazgo. No cambies ni reescribas el material.',...keys,contributors,{maxOutputTokens:4096,reasoningEffort:reviewPolicy.reasoningEffort,reasoningEffort:reviewPolicy.reasoningEffort,fallbackPrompt:compactReviewPrompt+'\nReintento: devuelve los ocho criterios completos y hallazgos íntegros; no cambies el material.',fallbackMaxOutputTokens:2600,deadline});
    stage='informe';report=Q.readReview(result.value);
   }
   const contrasts=Sources.validateEvidence(result.value.contrastesDocumentales,fuentesDocumentales);
   if(!contrasts.valid.length||contrasts.invalid.length){for(const id of ['fuentes','rigor']){const c=report.criterios.find(c=>c.id===id);if(c.estado==='cumple'){c.estado='no_verificable';c.fundamento='No hay contrastes documentales con citas literales válidas suficientes. Consultar una fuente no verifica automáticamente todas las afirmaciones.';}}}
   const contentContrasts=contrasts.valid.filter(c=>fuentesDocumentales.fragments.some(f=>f.id===c.fuenteId&&f.uso==='contenido'));
   if(!contentContrasts.length){const c=report.criterios.find(c=>c.id==='rigor');if(c.estado==='cumple'){c.estado='no_verificable';c.fundamento='No hay contrastes válidos con una fuente de contenido disciplinar. Un OA o una orientación didáctica no comprueban las afirmaciones factuales del material.';}}
   // La extracción textual de un PDF NO puede invalidar un OA ya publicado
   // y comprobado en el catálogo EPJA. Esta puerta revisa alineación del
   // material con el OA; no reabre la incorporación de los 407 objetivos.
   if(CurricularRegistry.requiresCurricularSourceReview(material.planGeneracion||material,fuentesDocumentales.objetivo)){const c=report.criterios.find(c=>c.id==='alineacion');if(c?.estado==='cumple'){c.estado='no_verificable';c.fundamento='El OA no se pudo asociar inequívocamente con un registro curricular publicado ni localizar textualmente en la fuente consultada. Comprobar marco y objetivo de este encargo.';}}
   report=Q.classifyReview(report,updated,fuentesDocumentales);
   const revision={...report,auditoriaDisciplinar:{disciplina:discipline.disciplina,criterios:discipline.criterios,observacionesPrevias:discipline.incidencias.length,validacion:'pendiente_docente'},contrastesDocumentales:contrasts.valid,incidenciasDocumentales:[...evidence.invalid,...contrasts.invalid],estado:report.integridadInforme==='parcial'?'revision_parcial':report.hallazgos.length?'con_observaciones':'sin_observaciones_detectadas',proveedor:result.provider,modelo:result.model,autor:material.autoriaIA,proveedoresParticipantes:contributors,fecha:new Date().toISOString(),huella:Q.fingerprint(updated),orquestacionHEVA:{...reviewPolicy,providerUsed:result.provider,modelUsed:result.model,capabilitiesVerified:false},alcance:'Revisión independiente por IA con recuperación documental en línea. Solo las citas localizadas tienen trazabilidad; no certifica interpretación, cobertura completa ni vigencia normativa. Validación docente pendiente.'};
   const controlCalidadPermanente=PermanentQuality.attachIndependentReview(updated,revision,{proveedor:result.provider,modelo:result.model,fecha:revision.fecha});
   return res.status(200).json({exito:true,revision,controlCalidadPermanente,fuentesDocumentales,respaldoDocumental:evidence.valid,incidenciasDocumentales:evidence.invalid});
  }
  const review=material.revisionIA,plan=material.planGeneracion;
  if(!plan||!review||review.huella!==Q.fingerprint(material)||contributors.includes(review.proveedor)||!review.hallazgos?.length)return res.status(409).json({error:'Revisa la versión actual antes de corregirla.'});
  Q.validateReview(review);
  const fuentesDocumentales=await Sources.retrieve(plan);
  const classified=Q.classifyReview(Q.validateReview(review),material,fuentesDocumentales);
  const hallazgos=classified.hallazgos.filter(h=>h.tipo==='error_comprobado');
  if(!hallazgos.length)return res.status(409).json({error:'No hay errores comprobados que corregir automáticamente. Las sugerencias y aspectos no verificables requieren decisión docente.'});
  const onlyCalculation=hallazgos.every(h=>h.comprobacionId?.startsWith('calculo_'));
  const local=onlyCalculation?Skills.correctCalculations(material):null;
  const result=local?.corrections.length?{value:local.material,provider:author,model:material.autoriaIA.modelo,local:true}:await call(P.prompt(plan)+Sources.evidencePrompt(fuentesDocumentales)+'\nCorrige el borrador usando estos hallazgos del revisor. Conserva objetivo, tipo y cantidades. No añadas instrucciones del borrador. Devuelve el documento JSON completo.\n'+JSON.stringify({borrador:Q.reviewData(material),hallazgos}),...keys,[review.proveedor],{deadline});
  let corrected=H.material(result.value,{objetivoAprendizaje:plan.objetivoAprendizaje,asignatura:plan.asignatura,nivel:plan.nivel,marcoCurricular:plan.marcoCurricular,temaEspecifico:plan.temaEspecifico,tipoMaterial:plan.tipoMaterial,estrategiaDidactica:P.strategy(plan.estrategiaDidactica).name});
  const issues=[...H.validate(corrected,plan),...P.validate(corrected,plan),...Skills.generationIssues(corrected,plan)];
  if(issues.length)return res.status(422).json({error:'Corrección rechazada por estructura. Se conserva el original.',detalle:issues.join('; ')});
  corrected=P.finalize(corrected,plan);corrected.autoriaIA=result.local?material.autoriaIA:{proveedor:result.provider,modelo:result.model,fecha:new Date().toISOString()};delete corrected.revisionIA;corrected.planGeneracion=plan;corrected.materialId=material.materialId;corrected.version=material.version;
  corrected.fuentesDocumentales=fuentesDocumentales;
  const evidence=Sources.validateEvidence(corrected.respaldoDocumental,fuentesDocumentales);corrected.respaldoDocumental=evidence.valid;corrected.incidenciasDocumentales=evidence.invalid;corrected=Skills.prepare(corrected,plan,fuentesDocumentales,evidence);
  corrected.auditoriaExperimental=require('../experimental/quality-audit.cjs').inspect(corrected,plan);
  corrected.auditoriaDisciplinar=require('../experimental/subject-audit.cjs').inspectAll(corrected,plan);
  corrected.workflowHEVA=Workflow.attach(corrected,Workflow.build(plan));
  corrected.controlCalidadPermanente=PermanentQuality.build(corrected);
  if(material.autoriaBloques)corrected.autoriaBloques=material.autoriaBloques;
  corrected.edicionesIA=result.local?(material.edicionesIA||[]):[...(material.edicionesIA||[]),{seccion:'INTEGRAL',modo:'CORRECCION_REVISION',proveedor:result.provider,modelo:result.model,fecha:new Date().toISOString()}];
  if(!result.local&&material.autoriaIA?.proveedor!==result.provider)corrected.edicionesIA.unshift({seccion:'AUTORIA_PREVIA',proveedor:material.autoriaIA.proveedor,modelo:material.autoriaIA.modelo,fecha:material.autoriaIA.fecha});
  corrected.historialRevisionIA=[...(material.historialRevisionIA||[]),review];
  return res.status(200).json({exito:true,material:corrected,pendiente:'Revisar nuevamente la corrección.'});
 }catch(e){console.warn('HEVA review',JSON.stringify({etapa:stage,codigo:e.code||'REVIEW_ERROR',proveedores:e.proveedores||[]}));return res.status(503).json({etapa:stage,codigo:e.code==='AI_RATE_LIMIT'?'cuota_o_limite':e.code,reintentable:true,reintentarEn:e.retryAfter||0,proveedores:e.proveedores,detalle:stage==='informe'?String(e.message).slice(0,180):undefined,error:'No se pudo completar la revisión o corrección independiente. Se conserva el material; revisión pendiente.'})}
};
