'use strict';
const crypto=require('node:crypto');

const VERSION=2;
const LEGACY_VERSION=1;
const DIMENSIONS=[
 'alineacion_curricular','rigor_disciplinar','progresion_cognitiva',
 'pertinencia_epja_andragogia','accesibilidad_dua','estrategia_didactica',
 'evaluacion_validez','transferencia_aprendizaje','retroalimentacion_recuperacion',
 'consistencia_componentes','fuentes_trazabilidad','calidad_documental_exportacion',
 'revision_adversarial'
];
const LEGACY_DIMENSIONS=[
 'alineacion_curricular','rigor_disciplinar','habilidades','andragogia',
 'accesibilidad','estrategia_didactica','evaluacion','fuentes','documento_y_exportacion'
];
const LEGACY_MAP={
 alineacion_curricular:['alineacion_curricular','consistencia_componentes'],
 rigor_disciplinar:['rigor_disciplinar','revision_adversarial'],
 habilidades:['progresion_cognitiva','transferencia_aprendizaje'],
 andragogia:['pertinencia_epja_andragogia'],
 accesibilidad:['accesibilidad_dua'],
 estrategia_didactica:['estrategia_didactica','progresion_cognitiva'],
 evaluacion:['evaluacion_validez','retroalimentacion_recuperacion'],
 fuentes:['fuentes_trazabilidad'],
 documento_y_exportacion:['calidad_documental_exportacion']
};

function clean(material){
 const copy={...material};
 for(const key of ['controlCalidadPermanente','revisionIA','historialRevisionIA','version','materialId'])delete copy[key];
 return copy;
}
function fingerprint(material){
 return crypto.createHash('sha256').update(JSON.stringify(clean(material))).digest('hex');
}
function flatten(value){
 if(value==null)return '';
 if(typeof value==='string'||typeof value==='number'||typeof value==='boolean')return String(value);
 if(Array.isArray(value))return value.map(flatten).join('\n');
 if(typeof value==='object')return Object.entries(value).map(([k,v])=>k+' '+flatten(v)).join('\n');
 return '';
}
function inspectAssessment(material){
 const source=flatten(material);
 const text=source.toLocaleLowerCase('es');
 const findings=[];
 const oralGoal=/(expres|comunic|interven|particip).{0,90}oral|oral.{0,90}(fluidez|claridad|coherencia)/is.test(source);
 const writtenTasks=(text.match(/\b(redacta|respuesta escrita|responde por escrito|elabora una respuesta escrita|análisis escrito)\b/g)||[]).length;
 const hasOralEvidence=/(pauta|rúbrica|rubrica|criterios observables).{0,100}(oral|fluidez|entonación|entonacion|volumen|pronunciación|pronunciacion)/is.test(source);
 if(oralGoal&&writtenTasks>=3&&!hasOralEvidence)findings.push({code:'OBJETIVO_ORAL_EVIDENCIA_ESCRITA',severity:'alta',detail:'El objetivo declara desempeño oral, pero predominan consignas escritas y no se identifica una pauta observable suficiente para evaluar la oralidad. Revisar alineación objetivo-evidencia.'});
 const prescriptiveInformal=/(por qué|porque|explique|explica).{0,160}(corresponde|constituye|es).{0,50}(un )?registro informal/is.test(source);
 const institutionalContext=/(asamblea|junta de vecinos|reunión institucional|comité|directiva|locatario|autoridad)/i.test(source);
 if(prescriptiveInformal&&institutionalContext)findings.push({code:'CLASIFICACION_REGISTRO_REVISAR_CONTEXTO',severity:'media',detail:'Hay consignas que presuponen que una intervención en contexto comunitario o institucional es informal. Verificar cada caso según interlocutores, propósito, relación y grado de formalidad; no imponer la etiqueta en la pregunta.'});
 const caseBlocks=source.split(/(?=\bcaso\s+\d+\b)/i).filter(x=>/^\s*caso\s+\d+/i.test(x));
 const tokens=s=>new Set((s.toLocaleLowerCase('es').match(/[a-záéíóúñ]{4,}/g)||[]).filter(w=>!['caso','situación','situacion','analice','analiza','respuesta','comunicación','comunicacion','registro','informal','formal','contexto'].includes(w)));
 for(let i=0;i<caseBlocks.length;i++)for(let j=i+1;j<caseBlocks.length;j++){
  const a=tokens(caseBlocks[i]),b=tokens(caseBlocks[j]);if(!a.size||!b.size)continue;
  const overlap=[...a].filter(w=>b.has(w)).length/Math.max(1,new Set([...a,...b]).size);
  if(overlap>=0.58)findings.push({code:'CASOS_POTENCIALMENTE_REDUNDANTES',severity:'media',detail:'Los casos '+(i+1)+' y '+(j+1)+' comparten vocabulario y estructura. Confirmar que evalúan decisiones distintas y no repiten el mismo aprendizaje.'});
 }
 const pointLabels=(source.match(/\b\d+(?:[.,]\d+)?\s*puntos?\b/gi)||[]);
 if(pointLabels.some(x=>/\b1\s+puntos\b/i.test(x)))findings.push({code:'CONCORDANCIA_PUNTAJE',severity:'baja',detail:'Se detectó una etiqueta de puntaje con discordancia de número («1 puntos»). Revisar consistencia editorial.'});
 return findings;
}
function migrateRecord(record){
 if(!record||record.version!==LEGACY_VERSION||!record.dimensiones)return null;
 const dimensions=Object.fromEntries(DIMENSIONS.map(id=>[id,{
  estado:'requiere_revision_docente',
  automatizacion:'no_certifica',
  observacion:'Dimensión ampliada mediante migración compatible; requiere evidencia y revisión docente.'
 }]));
 // Solo se conserva el estado de dimensiones con identidad semántica directa.
 // Las antiguas dimensiones que se dividieron en varias no certifican sus nuevas derivadas.
 for(const id of ['alineacion_curricular','rigor_disciplinar','estrategia_didactica']){
  const old=record.dimensiones[id];
  if(old&&['conforme','corregido','requiere_revision_docente','pendiente_verificacion','no_verificable','desactualizada_por_edicion'].includes(old.estado)){
   dimensions[id]={...dimensions[id],estado:old.estado,observacion:old.observacion||'Estado histórico conservado en dimensión equivalente.',migradoDesde:id};
  }
 }
 const oldEvaluation=record.dimensiones.evaluacion;
 if(oldEvaluation&&['conforme','corregido','requiere_revision_docente','pendiente_verificacion','no_verificable','desactualizada_por_edicion'].includes(oldEvaluation.estado)){
  dimensions.evaluacion_validez={...dimensions.evaluacion_validez,estado:oldEvaluation.estado,observacion:oldEvaluation.observacion||'Estado histórico conservado para validez evaluativa.',migradoDesde:'evaluacion'};
 }
 for(const [legacyId,targetIds] of Object.entries(LEGACY_MAP)){
  const old=record.dimensiones[legacyId];
  if(!old)continue;
  for(const id of targetIds){
   if(dimensions[id].migradoDesde)continue;
   dimensions[id]={...dimensions[id],observacion:old.observacion||dimensions[id].observacion,migradoDesde:legacyId};
  }
 }
 return {
  ...record,
  version:VERSION,
  estado:'revision_docente_pendiente',
  dimensiones:dimensions,
  aprobacionDocente:{estado:'pendiente',responsable:null,fecha:null},
  migradoDesdeVersion:LEGACY_VERSION,
  fechaMigracion:new Date().toISOString(),
  regla:'Registro histórico migrado sin aprobación automática. Solo se conserva el estado en dimensiones semánticamente equivalentes; las dimensiones nuevas requieren evidencia y revisión.'
 };
}

const FINDING_DIMENSIONS=new Set(DIMENSIONS);
const FINDING_SEVERITIES=new Set(['critico','alto','medio','bajo']);
const FINDING_STATES=new Set(['pendiente_verificacion','requiere_revision_docente','corroborado','descartado']);
function normalizeFinding(input={}){
 const severityMap={alta:'alto',media:'medio',baja:'bajo'};
 const rawSeverity=String(input.severity||input.severidad||'medio').toLowerCase();
 const severity=severityMap[rawSeverity]||rawSeverity;
 const dimension=FINDING_DIMENSIONS.has(input.dimension)?input.dimension:'revision_adversarial';
 const str=(...values)=>String(values.find(v=>v!=null&&String(v).trim())||'').trim();
 const finding={
  id:str(input.id,input.code,'hallazgo_sin_id'),
  dimension,
  location:str(input.location,input.ubicacion,'material completo'),
  evidence:str(input.evidence,input.evidencia,input.detail,input.detalle),
  description:str(input.description,input.descripcion,input.detail,input.detalle),
  consequence:str(input.consequence,input.consecuencia,'Puede afectar la calidad o validez del material si se confirma.'),
  severity:FINDING_SEVERITIES.has(severity)?severity:'medio',
  suggested_correction:str(input.suggested_correction,input.correccion,'Revisar el punto señalado y ajustar solo si la evidencia confirma el problema.'),
  state:FINDING_STATES.has(input.state)?input.state:'requiere_revision_docente',
  recheck_required:input.recheck_required!==false,
  origin:input.origin==='corroborated'?'corroborated':'heuristic'
 };
 return finding;
}
function validateFinding(input){
 const errors=[];
 const required=['id','dimension','location','evidence','description','consequence','severity','suggested_correction','state','origin','recheck_required'];
 for(const key of required){
  if(input?.[key]===undefined||input?.[key]===null||typeof input[key]==='string'&&!input[key].trim())errors.push(key+'_obligatorio');
 }
 if(input?.dimension&&!FINDING_DIMENSIONS.has(input.dimension))errors.push('dimension_no_admitida');
 if(input?.severity&&!FINDING_SEVERITIES.has(({alta:'alto',media:'medio',baja:'bajo'})[String(input.severity).toLowerCase()]||String(input.severity)))errors.push('severity_no_admitida');
 if(input?.state&&!FINDING_STATES.has(input.state))errors.push('state_no_admitido');
 if(input?.origin&&!['heuristic','corroborated'].includes(input.origin))errors.push('origin_no_admitido');
 if(input?.recheck_required!==undefined&&typeof input.recheck_required!=='boolean')errors.push('recheck_required_booleano');
 return {valid:errors.length===0,errors,finding:normalizeFinding(input)};
}

function inspectAssessmentConsistency(material){
 const source=flatten(material),findings=[];
 const totalMatch=source.match(/(?:puntaje|puntuaci[oó]n)\s+total\s*[:=]?\s*(\d+)\s*puntos?/i);
 if(!totalMatch)return findings;
 const total=Number(totalMatch[1]);
 const lines=source.split(/\n+/);
 const allocations=[];
 for(const line of lines){
  if(!/criterio|indicador|dimensi[oó]n/i.test(line))continue;
  const match=line.match(/(?:criterio|indicador|dimensi[oó]n)[^\n]{0,180}?(\d+)\s*puntos?/i);
  if(match)allocations.push(Number(match[1]));
 }
 if(allocations.length>=2){
  const sum=allocations.reduce((a,b)=>a+b,0);
  if(sum!==total)findings.push({
   code:'PUNTAJE_RUBRICA_NO_COINCIDE',
   dimension:'evaluacion_validez',
   severity:'alta',
   location:'rúbrica o pauta de evaluación',
   evidence:'El puntaje total declarado es '+total+' puntos, pero los puntajes explícitos de '+allocations.length+' criterios suman '+sum+' puntos.',
   detail:'La suma de los criterios no coincide con el puntaje total declarado.',
   consequence:'Puede producir una calificación incorrecta o criterios de evaluación ambiguos.',
   suggested_correction:'Recalcular el total o corregir las asignaciones de puntaje de los criterios.',
   origin:'heuristic'
  });
 }
 return findings;
}

function inspectPedagogicalStructure(material){
 const source=flatten(material),text=source.toLocaleLowerCase('es'),findings=[];
 const hasObjective=!!(material.objetivoAprendizaje||material.objetivo||material.planGeneracion?.objetivoAprendizaje)||/(objetivo de aprendizaje|objetivo:|oa:)/i.test(source);
 const activityCount=(text.match(/\b(actividad|consigna|ejercicio|tarea|desaf[ií]o)\b/g)||[]).length;
 const hasLessonStructure=/(inicio|desarrollo|cierre|secuencia did[aá]ctica|momentos de la clase)/i.test(source);
 if(hasObjective&&activityCount>=3&&hasLessonStructure){
  const hasApplication=/(aplicaci[oó]n|aplicar|resuelve|produce|elabora|desempeñ[oa])/i.test(source);
  const hasActivation=/(activaci[oó]n|conocimientos previos|experiencias previas|recuperaci[oó]n de saberes)/i.test(source);
  if(!hasActivation||!hasApplication)findings.push({code:'PROGRESION_COGNITIVA_INCOMPLETA',dimension:'progresion_cognitiva',severity:'media',location:'secuencia didáctica',evidence:'Se identifican objetivo, actividades y estructura de clase, pero no aparecen señales textuales claras de '+(!hasActivation?'activación de conocimientos previos':'aplicación del aprendizaje')+'.',detail:'La progresión cognitiva podría estar incompleta; comprobar la secuencia real antes de modificarla.'});
 }
 const goal=(material.objetivoAprendizaje||material.objetivo||material.planGeneracion?.objetivoAprendizaje||'').toLocaleLowerCase('es');
 if(/\b(aplicar|transferir|utilizar en|resolver situaciones)\b/.test(goal)&&!/(situaci[oó]n nueva|contexto nuevo|contexto distinto|caso diferente|vida cotidiana|entorno laboral|situaci[oó]n real)/i.test(source)){
  findings.push({code:'TRANSFERENCIA_SIN_CONTEXTO_NUEVO',dimension:'transferencia_aprendizaje',severity:'media',location:'objetivo y actividad de aplicación',evidence:'El objetivo incluye aplicación o transferencia, pero no se reconoce una referencia textual clara a un contexto nuevo o distinto.',detail:'Verificar si el material permite transferir el aprendizaje a una situación diferente; la ausencia de estas palabras no demuestra por sí sola una falla.'});
 }
 const hasAssessment=/(evaluaci[oó]n|rúbrica|rubrica|pauta de cotejo|puntaje|criterios de logro)/i.test(source);
 const hasFeedback=/(retroalimentaci[oó]n|devoluci[oó]n|revisi[oó]n del error|oportunidad de mejorar|reintento|recuperaci[oó]n|corregir y volver|segunda oportunidad)/i.test(source);
 if(hasAssessment&&!hasFeedback){
  findings.push({code:'RETROALIMENTACION_NO_IDENTIFICADA',dimension:'retroalimentacion_recuperacion',severity:'baja',location:'sección de evaluación',evidence:'Se identifica evaluación o instrumento, pero no una instancia textual explícita de retroalimentación o recuperación.',detail:'Comprobar si el diseño ofrece orientación accionable y oportunidad de mejorar; no todos los instrumentos requieren recuperación formal.'});
 }
 return findings;
}

function build(material,options={}){
 const hash=fingerprint(material);
 const audit=material.auditoriaExperimental||{};
 const subject=material.auditoriaDisciplinar||{};
 const findings=[...inspectAssessment(material),...inspectPedagogicalStructure(material),...inspectAssessmentConsistency(material)];
 const warnings=[...(audit.advertencias||[]),...(subject.incidencias||[]),...findings].slice(0,80).map(x=>typeof x==='string'?x:(x.detalle||x.problema||x.code||JSON.stringify(x)));
 const dimensions=Object.fromEntries(DIMENSIONS.map(id=>[id,{estado:'requiere_revision_docente',automatizacion:'no_certifica',observacion:'La comprobación automática no sustituye la revisión docente.'}]));
 dimensions.alineacion_curricular.observacion='Comprobar que el material desarrolla el OA literal seleccionado; el registro curricular no se reimporta ni se modifica.';
 dimensions.rigor_disciplinar.observacion='La IA y las heurísticas no certifican exactitud disciplinar; contrastar afirmaciones y fuentes.';
 dimensions.progresion_cognitiva.observacion='Comprobar la progresión desde conocimientos previos hasta aplicación y autonomía.';
 dimensions.transferencia_aprendizaje.observacion='Comprobar aplicación en un contexto nuevo cuando el objetivo lo requiera.';
 dimensions.retroalimentacion_recuperacion.observacion='Comprobar que exista retroalimentación accionable y oportunidad de recuperación cuando corresponda.';
 dimensions.calidad_documental_exportacion.observacion='La generación del archivo no acredita por sí sola legibilidad, paginación, imágenes ni accesibilidad del DOCX/PPTX.';
 dimensions.revision_adversarial.observacion='Las heurísticas generan alertas; los errores deben corroborarse antes de corregirse automáticamente.';
 return {
  version:VERSION,
  estado:'revision_docente_pendiente',
  huella:hash,
  fecha:options.fecha||new Date().toISOString(),
  dimensiones:dimensions,
  advertenciasAutomaticas:warnings,
  bloqueosAutomaticos:[],
  hallazgosEvaluacion:findings,
  hallazgosEstructurados:findings.map(f=>normalizeFinding({...f,dimension:f.dimension||'revision_adversarial',evidence:f.evidence||f.detail,description:f.detail,consequence:'Si se confirma, puede afectar la alineación o la experiencia de aprendizaje.',suggested_correction:'Revisar la evidencia señalada y ajustar el material solo si corresponde.',origin:'heuristic'})),
  aprobacionDocente:{estado:'pendiente',responsable:null,fecha:null},
  regla:'La aprobación solo puede registrarse por una acción docente explícita. Cualquier cambio de contenido invalida esta revisión.'
 };
}
function attachIndependentReview(material,report,meta={}) {
 const record=isCurrent(material)?{...material.controlCalidadPermanente}:build(material);
 const criteria=Array.isArray(report?.criterios)?report.criterios:[];
 const counts={
  cumple:criteria.filter(x=>x.estado==='cumple').length,
  requiere_ajuste:criteria.filter(x=>x.estado==='requiere_ajuste').length,
  no_verificable:criteria.filter(x=>x.estado==='no_verificable').length
 };
 record.revisionIndependiente={
  estado:report?.integridadInforme==='parcial'?'parcial':criteria.length?'completa':'pendiente',
  fecha:meta.fecha||new Date().toISOString(),
  proveedor:meta.proveedor||null,
  modelo:meta.modelo||null,
  criterios:criteria.map(x=>({id:x.id,estado:x.estado,fundamento:x.fundamento})),
  hallazgos:report?.hallazgos?.length||0,
  conteo:counts,
  aprobacionDocente:'pendiente',
  alcance:'Revisión asistida por IA. Sus resultados no aprueban dimensiones ni sustituyen la validación docente.'
 };
 return record;
}
function isCurrent(material,record=material?.controlCalidadPermanente){
 return !!record&&[LEGACY_VERSION,VERSION].includes(record.version)&&record.huella===fingerprint(material);
}
function invalidate(material){
 if(!material?.controlCalidadPermanente)return material;
 material.controlCalidadPermanente={...material.controlCalidadPermanente,estado:'desactualizada_por_edicion',aprobacionDocente:{estado:'pendiente',responsable:null,fecha:null}};
 return material;
}
module.exports={VERSION,LEGACY_VERSION,DIMENSIONS,LEGACY_DIMENSIONS,LEGACY_MAP,FINDING_SEVERITIES,FINDING_STATES,build,attachIndependentReview,fingerprint,isCurrent,invalidate,migrateRecord,inspectAssessment,inspectPedagogicalStructure,inspectAssessmentConsistency,normalizeFinding,validateFinding};
