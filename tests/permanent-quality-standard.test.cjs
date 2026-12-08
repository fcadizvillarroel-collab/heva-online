const {test}=require('node:test');
const assert=require('node:assert/strict');
const Standard=require('../lib/permanent-quality-standard.cjs');

test('el estándar permanente expone trece dimensiones y nunca aprueba automáticamente',()=>{
 const material={titulo:'Guía',objetivoAprendizaje:'OA literal',auditoriaExperimental:{advertencias:['posible repetición']}};
 const record=Standard.build(material,{fecha:'2026-12-07T00:00:00.000Z'});
 assert.equal(record.version,2);
 assert.equal(record.estado,'revision_docente_pendiente');
 assert.equal(Object.keys(record.dimensiones).length,13);
 assert.deepEqual(Object.keys(record.dimensiones),Standard.DIMENSIONS);
 assert.ok(Object.values(record.dimensiones).every(x=>x.estado==='requiere_revision_docente'));
 assert.equal(record.aprobacionDocente.estado,'pendiente');
 assert.equal(record.advertenciasAutomaticas.length,1);
});

test('la huella permanece estable al adjuntar el propio informe y detecta cambios de contenido',()=>{
 const material={titulo:'Original'};
 const record=Standard.build(material);
 const withRecord={...material,controlCalidadPermanente:record};
 assert.equal(Standard.isCurrent(withRecord),true);
 assert.equal(Standard.isCurrent({...withRecord,titulo:'Editado'}),false);
});

test('una edición invalida la aprobación y conserva el historial de advertencias',()=>{
 const material={titulo:'Original',controlCalidadPermanente:Standard.build({titulo:'Original'})};
 Standard.invalidate(material);
 assert.equal(material.controlCalidadPermanente.estado,'desactualizada_por_edicion');
 assert.equal(material.controlCalidadPermanente.aprobacionDocente.estado,'pendiente');
});

test('los registros históricos de versión 1 siguen siendo reconocidos si la huella coincide',()=>{
 const material={titulo:'Registro antiguo'};
 const legacy={version:1,huella:Standard.fingerprint(material),dimensiones:Object.fromEntries(Standard.LEGACY_DIMENSIONS.map(id=>[id,{estado:'requiere_revision_docente',observacion:'histórica'}]))};
 assert.equal(Standard.isCurrent({...material,controlCalidadPermanente:legacy}),true);
});

test('la migración 9 a 13 conserva estados históricos sin certificar nuevas dimensiones',()=>{
 const legacy={version:1,estado:'revision_docente_pendiente',dimensiones:Object.fromEntries(Standard.LEGACY_DIMENSIONS.map(id=>[id,{estado:'requiere_revision_docente',observacion:'histórica'}]))};
 const migrated=Standard.migrateRecord(legacy);
 assert.equal(migrated.version,2);
 assert.equal(Object.keys(migrated.dimensiones).length,13);
 assert.equal(migrated.dimensiones.progresion_cognitiva.estado,'requiere_revision_docente');
 assert.equal(migrated.dimensiones.transferencia_aprendizaje.estado,'requiere_revision_docente');
 assert.equal(migrated.dimensiones.revision_adversarial.estado,'requiere_revision_docente');
 assert.deepEqual(migrated.aprobacionDocente,{estado:'pendiente',responsable:null,fecha:null});
 assert.equal(migrated.migradoDesdeVersion,1);
});

test('la migración nunca traslada aprobación histórica a dimensiones nuevas',()=>{
 const legacy={version:1,estado:'aprobado',aprobacionDocente:{estado:'aprobado',responsable:'docente',fecha:'2025-01-01'},dimensiones:{
  alineacion_curricular:{estado:'conforme',observacion:'OA revisado'},
  rigor_disciplinar:{estado:'conforme'},
  habilidades:{estado:'conforme'},
  andragogia:{estado:'conforme'},
  accesibilidad:{estado:'conforme'},
  estrategia_didactica:{estado:'conforme'},
  evaluacion:{estado:'conforme'},
  fuentes:{estado:'conforme'},
  documento_y_exportacion:{estado:'conforme'}
 }};
 const migrated=Standard.migrateRecord(legacy);
 assert.equal(migrated.estado,'revision_docente_pendiente');
 assert.deepEqual(migrated.aprobacionDocente,{estado:'pendiente',responsable:null,fecha:null});
 assert.equal(migrated.dimensiones.alineacion_curricular.estado,'conforme');
 assert.equal(migrated.dimensiones.rigor_disciplinar.estado,'conforme');
 assert.equal(migrated.dimensiones.progresion_cognitiva.estado,'requiere_revision_docente');
 assert.equal(migrated.dimensiones.transferencia_aprendizaje.estado,'requiere_revision_docente');
 assert.equal(migrated.dimensiones.consistencia_componentes.estado,'requiere_revision_docente');
 assert.equal(migrated.dimensiones.retroalimentacion_recuperacion.estado,'requiere_revision_docente');
});

test('la migración rechaza registros desconocidos o incompletos',()=>{
 assert.equal(Standard.migrateRecord({version:3,dimensiones:{}}),null);
 assert.equal(Standard.migrateRecord({version:1}),null);
});

test('detecta desalineación entre objetivo oral y evidencia predominantemente escrita',()=>{
 const material={objetivo:'Expresarse oralmente con fluidez, claridad y coherencia',actividades:['Redacta un análisis escrito','Elabora una respuesta escrita','Redacta una intervención','Responde por escrito']};
 const findings=Standard.inspectAssessment(material);
 assert.ok(findings.some(x=>x.code==='OBJETIVO_ORAL_EVIDENCIA_ESCRITA'));
});

test('alerta sobre clasificación impuesta del registro en situaciones institucionales',()=>{
 const material={consigna:'Explique por qué la intervención en la junta de vecinos corresponde a un registro informal'};
 assert.ok(Standard.inspectAssessment(material).some(x=>x.code==='CLASIFICACION_REGISTRO_REVISAR_CONTEXTO'));
});

test('detecta redundancia potencial entre casos sin bloquear automáticamente',()=>{
 const material={casos:['Caso 3: dos estudiantes solicitan herramientas en el taller y deben organizar la entrega de herramientas','Caso 4: dos estudiantes solicitan herramientas en el taller y deben organizar la entrega de herramientas']};
 const findings=Standard.inspectAssessment(material);
 assert.ok(findings.some(x=>x.code==='CASOS_POTENCIALMENTE_REDUNDANTES'));
 const record=Standard.build(material);
 assert.deepEqual(record.bloqueosAutomaticos,[]);
});


test('normaliza hallazgos con esquema común y conserva que una heurística no es un error confirmado',()=>{
 const finding=Standard.normalizeFinding({code:'TEST',dimension:'progresion_cognitiva',severity:'media',detail:'Falta una señal textual'});
 assert.equal(finding.id,'TEST');
 assert.equal(finding.severity,'medio');
 assert.equal(finding.origin,'heuristic');
 assert.equal(finding.state,'requiere_revision_docente');
 assert.equal(finding.recheck_required,true);
 assert.equal(Standard.validateFinding({...finding,dimension:'progresion_cognitiva',severity:'medio'}).valid,true);
});

test('el validador no rellena silenciosamente campos obligatorios ausentes',()=>{
 const result=Standard.validateFinding({dimension:'evaluacion_validez',evidence:'fragmento',description:'hallazgo',severity:'medio',state:'requiere_revision_docente',origin:'heuristic',recheck_required:true});
 for(const key of ['id','location','consequence','suggested_correction'])assert.ok(result.errors.includes(key+'_obligatorio'));
 assert.equal(result.valid,false);
});
test('el validador exige estado, origen y bandera de revalidación explícitos',()=>{
 const base={id:'F1',dimension:'evaluacion_validez',location:'rúbrica',evidence:'texto',description:'hallazgo',consequence:'impacto',severity:'medio',suggested_correction:'revisar'};
 const result=Standard.validateFinding(base);
 assert.equal(result.valid,false);
 assert.ok(result.errors.includes('state_obligatorio'));
 assert.ok(result.errors.includes('origin_obligatorio'));
 assert.ok(result.errors.includes('recheck_required_obligatorio'));
 const invalidType=Standard.validateFinding({id:'F2',dimension:'evaluacion_validez',location:'rúbrica',evidence:'texto',description:'hallazgo',consequence:'impacto',severity:'medio',suggested_correction:'revisar',state:'requiere_revision_docente',origin:'heuristic',recheck_required:'sí'});
 assert.ok(invalidType.errors.includes('recheck_required_booleano'));
});

test('rechaza dimensiones y estados fuera del contrato de hallazgos',()=>{
 const result=Standard.validateFinding({id:'X',dimension:'inventada',location:'página 1',evidence:'texto',description:'descripción',consequence:'consecuencia',severity:'urgente',suggested_correction:'revisar',state:'aprobado'});
 assert.equal(result.valid,false);
 assert.ok(result.errors.includes('dimension_no_admitida'));
 assert.ok(result.errors.includes('severity_no_admitida'));
 assert.ok(result.errors.includes('state_no_admitido'));
});

test('los controles de progresión, transferencia y recuperación son alertas consultivas',()=>{
 const material={
  objetivoAprendizaje:'Aplicar estrategias de comunicación en situaciones diversas.',
  estructura:'Inicio, desarrollo y cierre.',
  actividad1:'Actividad de análisis del ejemplo.',
  actividad2:'Responde la consigna sobre el caso.',
  actividad3:'Ejercicio de comparación.',
  evaluacion:'Rúbrica de evaluación con puntaje total.'
 };
 const findings=Standard.inspectPedagogicalStructure(material);
 assert.ok(findings.some(x=>x.code==='PROGRESION_COGNITIVA_INCOMPLETA'));
 assert.ok(findings.some(x=>x.code==='TRANSFERENCIA_SIN_CONTEXTO_NUEVO'));
 assert.ok(findings.some(x=>x.code==='RETROALIMENTACION_NO_IDENTIFICADA'));
 const record=Standard.build(material);
 assert.deepEqual(record.bloqueosAutomaticos,[]);
 assert.ok(record.hallazgosEstructurados.length>=3);
 assert.ok(record.hallazgosEstructurados.every(x=>x.origin==='heuristic'&&x.state==='requiere_revision_docente'));
});

test('no exige una secuencia rígida cuando el material no declara una clase estructurada',()=>{
 const material={objetivoAprendizaje:'Reconocer señales de seguridad.',actividad:'Identifica las señales del taller.'};
 assert.deepEqual(Standard.inspectPedagogicalStructure(material),[]);
});


test('detecta discrepancia entre puntaje total y suma explícita de criterios',()=>{
 const material={rubrica:'Puntaje total: 12 puntos\nCriterio 1: claridad, 4 puntos\nCriterio 2: adecuación, 4 puntos\nCriterio 3: fluidez, 2 puntos'};
 const finding=Standard.inspectAssessmentConsistency(material).find(x=>x.code==='PUNTAJE_RUBRICA_NO_COINCIDE');
 assert.ok(finding);
 assert.equal(finding.dimension,'evaluacion_validez');
 assert.match(finding.evidence,/12 puntos.*10 puntos/);
 assert.equal(finding.origin,'heuristic');
});

test('no inventa discrepancias si no hay puntaje total o asignaciones suficientes',()=>{
 assert.deepEqual(Standard.inspectAssessmentConsistency({rubrica:'Criterio 1: claridad, 4 puntos'}),[]);
 assert.deepEqual(Standard.inspectAssessmentConsistency({rubrica:'Criterio 1: claridad, 4 puntos\nCriterio 2: adecuación, 4 puntos'}),[]);
 assert.deepEqual(Standard.inspectAssessmentConsistency({rubrica:'Puntaje total: 8 puntos\nCriterio 1: claridad, 4 puntos\nCriterio 2: adecuación, 4 puntos'}),[]);
});

test('la revisión independiente queda vinculada al expediente sin aprobar dimensiones automáticamente',()=>{
 const material={titulo:'Guía',objetivoAprendizaje:'OA literal'};
 material.controlCalidadPermanente=Standard.build(material);
 const report={integridadInforme:'completo',criterios:[
  {id:'alineacion',estado:'cumple',fundamento:'El OA y la evidencia corresponden.'},
  {id:'rigor',estado:'no_verificable',fundamento:'No hay fuente disciplinar suficiente.'},
  {id:'evaluacion',estado:'requiere_ajuste',fundamento:'La rúbrica requiere revisión.'}
 ],hallazgos:[{tipo:'sugerencia'}]};
 const record=Standard.attachIndependentReview(material,report,{proveedor:'gemini',modelo:'modelo-prueba',fecha:'2026-12-08T00:00:00.000Z'});
 assert.equal(record.revisionIndependiente.estado,'completa');
 assert.equal(record.revisionIndependiente.proveedor,'gemini');
 assert.deepEqual(record.revisionIndependiente.conteo,{cumple:1,requiere_ajuste:1,no_verificable:1});
 assert.equal(record.revisionIndependiente.aprobacionDocente,'pendiente');
 assert.ok(Object.values(record.dimensiones).every(x=>x.estado==='requiere_revision_docente'));
 assert.equal(record.aprobacionDocente.estado,'pendiente');
});
test('un informe parcial queda registrado como parcial y no altera la huella del material',()=>{
 const material={titulo:'Guía'};
 const record=Standard.attachIndependentReview(material,{integridadInforme:'parcial',criterios:[],hallazgos:[]},{proveedor:'groq'});
 assert.equal(record.revisionIndependiente.estado,'parcial');
 assert.equal(record.huella,Standard.fingerprint(material));
 assert.equal(record.aprobacionDocente.estado,'pendiente');
});
