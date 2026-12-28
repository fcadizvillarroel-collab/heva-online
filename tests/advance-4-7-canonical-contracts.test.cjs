'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const Pedagogy=require('../heva-pedagogy.js');
const Deep=require('../heva-deep-materials.cjs');
const Planning=require('../heva-planning.js');
const Assessment=require('../heva-assessment.js');
const Quality=require('../heva-quality-gate.js');

test('la arquitectura canónica conserva contratos por tipo sin importar generadores paralelos',()=>{
 const required=['GUIA','EVALUACION','PRESENTACION','PLANIFICACION','TALLER','ACCESIBLE'];
 for(const type of required)assert.ok(Pedagogy.contracts[type], 'Falta contrato canónico '+type);
});

test('las orientaciones genéricas cubren asignaturas sin perfil especializado y mantienen contexto EPJA',()=>{
 const prompt=Deep.guidance({asignatura:'Ciencias Naturales',tipoMaterial:'GUIA',objetivoAprendizaje:'Explicar un fenómeno'});
 assert.match(Pedagogy.studentContext,/personas jóvenes y adultas/i);
 assert.match(prompt,/sin internet/i);
 assert.match(prompt,/nunca añadas temas no contenidos en el OA/i);
 assert.match(prompt,/EJEMPLO SIMULADO/i);
});

test('la auditoría canónica de guía detecta explicación, modelado y práctica ausentes',()=>{
 const findings=Deep.advisory({tipoMaterial:'GUIA',introduccionLectura:'',ejemploGuiado:null,actividadesGuiadas:[]},{tipoMaterial:'GUIA'});
 const codes=findings.map(x=>x.code);
 assert.ok(codes.includes('CONTENIDO_BREVE'));
 assert.ok(codes.includes('MODELADO_INCOMPLETO'));
 assert.ok(codes.includes('PRACTICA_INSUFICIENTE'));
});

test('la planificación rechaza tiempos que no suman la duración seleccionada',()=>{
 const errors=Planning.validate({tipoMaterial:'PLANIFICACION',planificacionClase:{
  duracion:90,contenidos:['Concepto central'],metodos:['explicacion'],agrupamientos:['individual'],
  recursos:['texto'],comprobaciones:['ejercicio'],apoyos:[],modoMateriales:'existentes',
  tiempos:{inicio:15,desarrollo:60,cierre:10}
 }});
 assert.ok(errors.some(x=>/sumar la duración/i.test(x)));
});

test('el contrato de evaluación comprueba cantidades de los instrumentos solicitados',()=>{
 const plan={tipoMaterial:'EVALUACION',instrumentosEvaluacion:{vof:2,pareados:0,comprension:0,ejercicios:0,identificar:0}};
 const errors=Assessment.validate({},plan);
 assert.ok(errors.some(x=>/Verdadero o falso: se solicitaron 2 y llegaron 0/i.test(x)));
});

test('la puerta de calidad detecta material de enseñanza sin modelamiento ni práctica',()=>{
 const result=Quality.inspect({material:{tipoMaterial:'GUIA'},sections:[{title:'Tema',text:'Contenido general sin desarrollo suficiente.'}]});
 const codes=result.issues.map(x=>x.code);
 assert.ok(codes.includes('EJEMPLO_AUSENTE'));
 assert.ok(codes.includes('PRACTICA_AUSENTE'));
});
