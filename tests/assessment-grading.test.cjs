const test=require('node:test');
const assert=require('node:assert/strict');
const A=require('../heva-assessment.js');
const H=require('../heva-core.js');

const exam=H.material({tipoMaterial:'EVALUACION',escalaNotasHEVA:{exigencia:70,minima:1.5},
 preguntasAlternativas:[{enunciado:'Elige un dato.',puntajeDocente:2}],
 comprensionLectora:{preguntas:[{enunciado:'Explica la relación.'}]},
 trazabilidadEstrategia:[{ref:'LECT-1',habilidad:'Interpretar',criterio:'Cita el estímulo'}]});

test('calcula la escala vigente con puntajes fraccionarios sin aprobar bajo el corte',()=>{
 const scale=A.scale(exam);
 assert.equal(scale.total,5);
 assert.equal(scale.cut,3.5);
 assert.deepEqual([0,3.49,3.5,5,-1,6,NaN].map(scale.grade),[1.5,3.9,4,7,null,null,null]);
 assert.equal(A.scale({}).grade(0),null);
 const legacy=A.scale({...exam,escalaNotasHEVA:{exigencia:100,minima:-1}});
 assert.equal(legacy.exigencia,60);
 assert.equal(legacy.minima,1);
});

test('mantiene en la pauta el criterio y la ponderación de cada ítem',()=>{
 const student=H.blocks(exam,false),teacher=H.blocks(exam,true);
 const summary=student.find(block=>block.title==='Puntaje y exigencia');
 assert.match(summary.text,/5 puntos · Exigencia 70 %.*nota 4,0/);
 assert.deepEqual(teacher.find(block=>block.title===summary.title),summary);
 assert.equal(student.some(block=>JSON.stringify(block).includes('Cita el estímulo')),false);
 const table=teacher.find(block=>block.kind==='assessment-specifications');
 assert.deepEqual(table.rows,[['ALT-1 · Alternativa 1','Por definir','Por definir','2','40,0 %'],
  ['LECT-1 · Lectura 1','Interpretar','Cita el estímulo','3','60,0 %']]);
 assert.match(teacher.at(-1).text,/3,500 puntos → 4,0/);
});

test('los datos de aplicación de una evaluación actual muestran un solo puntaje canónico',()=>{
 const blocks=H.blocks({...exam,versionPedagogica:3,puntajeTotal:0,duracionMinutos:45});
 const application=blocks.find(block=>block.title==='Datos de aplicación');
 assert.match(application.text,/5 puntos · Exigencia 70 %/);
 assert.match(application.text,/Duración: 45 minutos/);
 assert.doesNotMatch(application.text,/Puntaje total: 0/);
 assert.ok(!blocks.some(block=>block.title==='Puntaje y exigencia'));
});
