'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const Workflow = require('../lib/workflow-heva-v2.cjs');

test('construye las nueve etapas y seis controles sin aprobar el material', () => {
  const plan = Workflow.build({ tipoMaterial: 'GUIA', objetivoAprendizaje: 'OA de prueba' });
  assert.equal(plan.version, 2);
  assert.equal(plan.etapas.length, 9);
  assert.equal(plan.controlesTransversales.length, 6);
  assert.equal(plan.aprobacionDocente.estado, 'pendiente');
});

test('adapta las instrucciones al tipo de material y distingue evaluación de enseñanza', () => {
  const exam = Workflow.build({ tipoMaterial: 'EVALUACION' });
  const guide = Workflow.build({ tipoMaterial: 'GUIA' });
  assert.match(Workflow.prompt(exam), /desempeño independiente/i);
  assert.match(Workflow.prompt(exam), /evidencia directa/i);
  assert.match(Workflow.prompt(guide), /práctica guiada/i);
  assert.notEqual(exam.adaptacionTipoMaterial, guide.adaptacionTipoMaterial);
});

test('attach nunca afirma que el workflow o los controles ya están validados', () => {
  const record = Workflow.attach({ tipoMaterial: 'EVALUACION' }, Workflow.build({ tipoMaterial: 'EVALUACION' }));
  assert.equal(record.estadoGlobal, 'pendiente_de_validacion');
  assert.ok(record.etapas.every(x => x.estado === 'planificada'));
  assert.ok(record.controlesTransversales.every(x => x.estado === 'pendiente_de_validacion'));
  assert.equal(record.aprobacionDocente.estado, 'pendiente');
});
