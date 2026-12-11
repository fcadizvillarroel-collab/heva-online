'use strict';
/* HEVA regression checks: no external API calls, no secrets. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const walk=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(x=>{
 const rel=path.relative(root,path.join(dir,x.name));
 if(x.isDirectory())return ['node_modules','.git','.vercel'].includes(x.name)?[]:walk(path.join(dir,x.name));
 return x.isFile()&&/\.(js|cjs)$/.test(x.name)?[rel]:[];
});
let checked=0;
for(const file of walk(root)){const source=fs.readFileSync(path.join(root,file),'utf8');new vm.Script(source,{filename:file});checked++;}
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const studio=fs.readFileSync(path.join(root,'heva-studio-ui.js'),'utf8');
assert(!studio.includes('Taller de materiales · editar, adaptar y comparar'),'Legacy duplicate panel must be removed');
assert(!studio.includes('id="studio-material-theme"'),'Visual template selector should not be duplicated');
assert(studio.includes('function mountHistoryCompare()'),'Version comparison should live with history');
assert(studio.includes('function backupDocuments()'),'Reference backups must remain available');
assert(!html.includes('Material de ejemplo opcional'),'The duplicate reference section must not return');
assert(!html.includes('id="modo-referencia"'),'Reference controls must have one owner');
for(const id of ['modo-referencia','texto-referencia','studio-reference-slot','studio-theme','studio-doc-list']){
 assert(studio.includes('id="'+id+'"'),'Missing reference control: '+id);
}
assert(html.includes('heva-studio-ui.js'),'Studio UI must be loaded');
assert(html.includes('heva-recovery-ui.js'),'Recovery must be loaded');
assert(!html.includes('heva-ai-diagrams.js'),'Removed AI organizer must not be loaded');
const design=require('../heva-design.js');
const pedagogy=require('../heva-pedagogy.js');
const studioModule=require('../heva-studio.js');
assert.equal(typeof design.validate,'function');
assert.equal(typeof pedagogy.prompt,'function');
assert.equal(typeof studioModule.validateExtras,'function');
assert.deepEqual(studioModule.validateExtras({documentosBase:[],plantillaVisual:'calida'}),[]);
assert(studioModule.validateExtras({plantillaVisual:'invalid'}).length>0);
const core=require('../heva-core.js');
const choice=core.material({preguntasAlternativas:[{enunciado:'¿Cuál?',alternativas:{A:'Uno',B:'Dos',C:'Tres',D:'Cuatro'},respuestaCorrecta:'opción C'}]});
assert.deepEqual(choice.preguntasAlternativas[0].alternativas.map(a=>a.letra),['A','B','C','D']);
assert.equal(choice.preguntasAlternativas[0].claveCorrecta,'C');
assert(!core.validate(choice,{cantAlternativas:1}).some(x=>x.includes('clave inválidas')));
const aliases=core.material({preguntasAlternativas:[{enunciado:'¿Cuál?',opciones:['A) Uno','B) Dos','C) Tres','D) Cuatro'],correctAnswer:'Letra D'}]});
assert.deepEqual(aliases.preguntasAlternativas[0].alternativas.map(x=>x.texto),['Uno','Dos','Tres','Cuatro']);
assert.equal(aliases.preguntasAlternativas[0].claveCorrecta,'D');
assert(!core.validate(aliases,{cantAlternativas:1}).some(x=>x.includes('clave inválidas')));
const bad=core.material({preguntasAlternativas:[{enunciado:'¿Cuál?',alternativas:['Uno','Dos','Tres','Cuatro']}]});
assert(core.validate(bad,{cantAlternativas:1}).some(x=>x.includes('clave inválidas')),'Never guess a missing answer key');
const ordered=pedagogy.blocks({tipoMaterial:'GUIA',titulo:'Guía',objetivoAprendizaje:'Comprender',introduccionLectura:'Lectura',glosario:[{termino:'Concepto',definicion:'Definición'}],cierreReflexivo:'Reflexión',ticketSalida:{pregunta:'Salida'}},false);
const glossaryIndex=ordered.findIndex(x=>x.title.startsWith('Vocabulario'));
assert(glossaryIndex<ordered.findIndex(x=>x.title==='Ticket de salida'),'Vocabulary should precede the closing ticket');
const teacherOrdered=pedagogy.blocks({tipoMaterial:'GUIA',titulo:'Guía',objetivoAprendizaje:'Comprender',glosario:[{termino:'Concepto',definicion:'Definición'}]},true);
assert(teacherOrdered.findIndex(x=>x.title.startsWith('Vocabulario'))<teacherOrdered.findIndex(x=>x.title.startsWith('PAUTA DOCENTE')),'Vocabulary should precede teacher-only key');
const recovery=require('../lib/recovery.cjs');
const p={asignatura:'Estudios Sociales',nivel:'III NIVEL BÁSICO',marcoCurricular:'Decreto Supremo N° 257/2009 EPJA',objetivoAprendizaje:'Explicar procesos históricos',temaEspecifico:'Guerra Fría',tipoMaterial:'GUIA',estrategiaDidactica:'Análisis de contenido disciplinar formativo',modoReferencia:'NINGUNA',cantAlternativas:4,cantDesarrollo:2,cantCasos:1};
assert.equal(recovery.planOf(p).objetivoAprendizaje,p.objetivoAprendizaje);
assert(recovery.batches(p).length>0);
assert.throws(()=>recovery.planOf({...p,objetivoAprendizaje:''}));
assert.throws(()=>recovery.planOf({...p,documentosBase:Array.from({length:5},(_,i)=>({id:String(i),titulo:'Fuente',texto:'Contenido'}))}));
assert.throws(()=>recovery.planOf({...p,disenoPedagogico:{objetivoAprendizaje:'Otro OA'}}));
// Matriz: 6 estrategias × 6 materiales × perfiles de asignaturas EPJA.
const didactics=require('../heva-didactics.js');
const subjects=['Lenguaje y Comunicación','Matemática','Estudios Sociales','Ciencias Naturales','Inglés','Convivencia Social','Inserción Laboral','Construcciones Metálicas','Tecnología','Educación Financiera','Emprendimiento','Formación en Oficios'];
const materials=['GUIA','EVALUACION','PRESENTACION','PLANIFICACION','TALLER','ACCESIBLE'];
for(const subject of subjects)for(const material of materials)for(const strategy of pedagogy.strategies){
 const plan={...p,asignatura:subject,tipoMaterial:material,estrategiaDidactica:strategy.id};
 const instructions=design.strategyExecution(plan);
 assert(instructions.includes(strategy.name),'Strategy absent from instructions: '+strategy.id);
 assert(instructions.includes(didactics.profile(subject).name),'Subject absent from strategy instructions: '+subject);
 assert(design.prompt(plan).includes('EJECUCIÓN OBLIGATORIA'),'Strategy must be included in the AI prompt');
}
const caseBatch={tipo:'casos',inicio:0,cantidad:1,field:'casosEstudio'};
assert.equal(typeof recovery.normalizePart,'function','Recovery must export case normalization for API');
const normalizedCase=recovery.normalizePart({casos:[{titulo:'Decisión laboral',contexto:'Dos opciones de empleo',pregunta:'¿Cuál elegirías y por qué?',habilidad:'Comparar',criterio:'Justifica con datos'}],trazabilidadEstrategia:[{referencia:'CASO-1',habilidad:'Comparar',evidencia:'Decisión',criterio:'Justificación'}]},caseBatch);
assert.equal(normalizedCase.casosEstudio.length,1);
assert.equal(normalizedCase.casosEstudio[0].contextoReal,'Dos opciones de empleo');
assert.equal(recovery.partIssues(normalizedCase,{...p,cantCasos:1,cantAlternativas:0,cantDesarrollo:0,estrategiaDidactica:'CASOS'},caseBatch).length,0);
const providerSource=fs.readFileSync(path.join(root,'api/_providers.cjs'),'utf8');
const recoverySource=fs.readFileSync(path.join(root,'api/recover.js'),'utf8');
assert(!providerSource.includes("e?.code?.startsWith("),'Provider must guard non-string error codes');
assert(!recoverySource.includes("e.code?.startsWith("),'Recovery must guard non-string error codes');
const review=require('../heva-quality.cjs');
assert.equal(typeof review.readReview,'function');
assert.equal(typeof review.fingerprint,'function');
for(const endpoint of ['api/generate.js','api/recover.js','api/review.js']){
 const code=fs.readFileSync(path.join(root,endpoint),'utf8');
 assert(code.includes('require('),'Endpoint missing dependencies: '+endpoint);
}


const permanent=require('../lib/permanent-quality-standard.cjs');
assert.equal(permanent.VERSION,2);
assert.equal(permanent.DIMENSIONS.length,13);

const standardConfig=JSON.parse(fs.readFileSync(path.join(root,'config/heva-quality-standard.v1.json'),'utf8'));
assert.deepEqual(standardConfig.dimensions.map(x=>x.id),permanent.DIMENSIONS,'JSON and runtime dimensions must match exactly');
assert.deepEqual(standardConfig.finding_schema.state_enum,['pendiente_verificacion','requiere_revision_docente','corroborado','descartado']);
assert.deepEqual(standardConfig.finding_schema.origin_enum,['heuristic','corroborated']);
assert(standardConfig.finding_schema.required.includes('recheck_required'));
assert(standardConfig.finding_schema.required.includes('origin'));

const migratedLegacy=permanent.migrateRecord({version:1,estado:'aprobado',aprobacionDocente:{estado:'aprobado'},dimensiones:{alineacion_curricular:{estado:'conforme'},habilidades:{estado:'conforme'},evaluacion:{estado:'conforme'}}});
assert.equal(migratedLegacy.estado,'revision_docente_pendiente');
assert.equal(migratedLegacy.aprobacionDocente.estado,'pendiente');
assert.equal(migratedLegacy.dimensiones.progresion_cognitiva.estado,'requiere_revision_docente');
assert.equal(migratedLegacy.dimensiones.consistencia_componentes.estado,'requiere_revision_docente');
const finding=permanent.normalizeFinding({code:'SMOKE',dimension:'progresion_cognitiva',severity:'media',detail:'Comprobar progresión'});
assert.equal(finding.state,'requiere_revision_docente');
assert.equal(finding.origin,'heuristic');
assert.equal(permanent.validateFinding({...finding,dimension:'progresion_cognitiva',severity:'medio'}).valid,true);
const pedagogical=permanent.inspectPedagogicalStructure({
 objetivoAprendizaje:'Aplicar estrategias en una situación de trabajo.',
 estructura:'Inicio, desarrollo y cierre.',
 actividad1:'Actividad de análisis del ejemplo.',
 actividad2:'Responde la consigna.',
 actividad3:'Ejercicio de comparación.',
 evaluacion:'Rúbrica con puntaje total.'
});
for(const code of ['PROGRESION_COGNITIVA_INCOMPLETA','TRANSFERENCIA_SIN_CONTEXTO_NUEVO','RETROALIMENTACION_NO_IDENTIFICADA']){
 assert(pedagogical.some(x=>x.code===code),'Missing permanent quality advisory: '+code);
}

const scoring=permanent.inspectAssessmentConsistency({rubrica:'Puntaje total: 12 puntos\nCriterio 1: claridad, 4 puntos\nCriterio 2: adecuación, 4 puntos\nCriterio 3: fluidez, 2 puntos'});
assert(scoring.some(x=>x.code==='PUNTAJE_RUBRICA_NO_COINCIDE'),'Rubric total mismatch must be flagged');
assert.deepEqual(permanent.inspectAssessmentConsistency({rubrica:'Criterio 1: claridad, 4 puntos\nCriterio 2: adecuación, 4 puntos'}),[],'No total means no inferred mismatch');
const permanentRecord=permanent.build({objetivoAprendizaje:'Aplicar estrategias',actividad:'Ejercicio',evaluacion:'Rúbrica'});
assert.equal(permanentRecord.bloqueosAutomaticos.length,0);
assert(permanentRecord.hallazgosEstructurados.every(x=>x.origin==='heuristic'));


// Integration contract: generation, correction and UI consume the same v2 record.
for(const endpoint of ['api/generate.js','api/review.js']){
 const source=fs.readFileSync(path.join(root,endpoint),'utf8');
 assert(source.includes("require('../lib/permanent-quality-standard.cjs')"),endpoint+' must import the permanent standard');
 assert(source.includes('PermanentQuality.build('),endpoint+' must attach a fresh permanent record');
}
assert.equal(typeof permanent.attachIndependentReview,'function','The permanent record must expose the independent-review bridge');
const reviewEndpoint=fs.readFileSync(path.join(root,'api/review.js'),'utf8');
assert(reviewEndpoint.includes('PermanentQuality.attachIndependentReview('),'The review endpoint must return the unified quality record');
const workflow=fs.readFileSync(path.join(root,'.github/workflows/heva-regression.yml'),'utf8');
assert(workflow.includes('scripts/audit_office_exports.py'),'CI must structurally inspect real Office exports');
for(const artifact of ['docs/evidencias/heva-ppt-taller/taller-corregido.docx','docs/evidencias/heva-ppt-taller/taller-corregido.pptx']){
 assert(fs.existsSync(path.join(root,artifact)),'Committed export fixture must exist: '+artifact);
}
const qualityUI=fs.readFileSync(path.join(root,'heva-quality-ui.js'),'utf8');
for(const field of ['hallazgosEstructurados','dimension','severity','state','location','description','evidence','consequence','suggested_correction','origin','recheck_required']){
 assert(qualityUI.includes(field),'Quality UI must render structured finding field: '+field);
assert(qualityUI.includes('data.controlCalidadPermanente'),'The UI must persist the unified review record returned by the API');
assert(qualityUI.includes('permanent.revisionIndependiente'),'The quality panel must display the linked independent-review summary');
}
const structuredRecord=permanent.build({
 objetivoAprendizaje:'Aplicar estrategias de comunicación en un contexto nuevo.',
 estructura:'Inicio, desarrollo y cierre.',
 actividad1:'Actividad de análisis del ejemplo.',
 actividad2:'Responde la consigna sobre el caso.',
 actividad3:'Ejercicio de comparación.',
 evaluacion:'Puntaje total: 12 puntos\\nCriterio 1: claridad, 4 puntos\\nCriterio 2: adecuación, 4 puntos\\nCriterio 3: fluidez, 2 puntos'
});
assert(structuredRecord.hallazgosEstructurados.length>0);
for(const item of structuredRecord.hallazgosEstructurados){
 const checkedFinding=permanent.validateFinding(item);
 assert.equal(checkedFinding.valid,true,'Every finding emitted by build() must satisfy the shared finding contract: '+JSON.stringify(checkedFinding.errors));
 assert.equal(item.state,'requiere_revision_docente');
 assert.equal(item.origin,'heuristic');
 assert.equal(item.recheck_required,true);
}
const editable={titulo:'Versión inicial',controlCalidadPermanente:permanent.build({titulo:'Versión inicial'})};
assert.equal(permanent.isCurrent(editable),true);
editable.titulo='Versión editada';
assert.equal(permanent.isCurrent(editable),false,'Editing content must invalidate the permanent record fingerprint');
permanent.invalidate(editable);
assert.equal(editable.controlCalidadPermanente.estado,'desactualizada_por_edicion');
assert.equal(editable.controlCalidadPermanente.aprobacionDocente.estado,'pendiente');

console.log('HEVA smoke checks passed; '+checked+' JavaScript files parsed.');
