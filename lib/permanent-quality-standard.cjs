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
  observacion:'Dimensión ampliada mediante migración compatible; revisar con evidencia antes de cambiar su estado.'
 }]));
 for(const [legacyId,targetIds] of Object.entries(LEGACY_MAP)){
  const old=record.dimensiones[legacyId];
  if(!old)continue;
  for(const id of targetIds){
   dimensions[id]={...dimensions[id],estado:old.estado||'requiere_revision_docente',observacion:old.observacion||dimensions[id].observacion,migradoDesde:legacyId};
  }
 }
 return {
  ...record,
  version:VERSION,
  dimensiones,
  migradoDesdeVersion:LEGACY_VERSION,
  fechaMigracion:new Date().toISOString(),
  regla:'Registro histórico migrado sin aprobación automática. La migración no certifica las nuevas dimensiones; requieren evidencia y revisión.'
 };
}
function build(material,options={}){
 const hash=fingerprint(material);
 const audit=material.auditoriaExperimental||{};
 const subject=material.auditoriaDisciplinar||{};
 const findings=inspectAssessment(material);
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
  aprobacionDocente:{estado:'pendiente',responsable:null,fecha:null},
  regla:'La aprobación solo puede registrarse por una acción docente explícita. Cualquier cambio de contenido invalida esta revisión.'
 };
}
function isCurrent(material,record=material?.controlCalidadPermanente){
 return !!record&&[LEGACY_VERSION,VERSION].includes(record.version)&&record.huella===fingerprint(material);
}
function invalidate(material){
 if(!material?.controlCalidadPermanente)return material;
 material.controlCalidadPermanente={...material.controlCalidadPermanente,estado:'desactualizada_por_edicion',aprobacionDocente:{estado:'pendiente',responsable:null,fecha:null}};
 return material;
}
module.exports={VERSION,LEGACY_VERSION,DIMENSIONS,LEGACY_DIMENSIONS,LEGACY_MAP,build,fingerprint,isCurrent,invalidate,migrateRecord,inspectAssessment};
