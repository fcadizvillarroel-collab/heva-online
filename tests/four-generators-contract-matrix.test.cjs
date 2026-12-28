'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const Pedagogy = require('../heva-pedagogy.js');
const Workflow = require('../lib/workflow-heva-v2.cjs');
const Quality = require('../lib/permanent-quality-standard.cjs');

const TYPES = ['GUIA', 'EVALUACION', 'PLANIFICACION', 'PRESENTACION'];
const BASE = {
  asignatura: 'Estudios Sociales',
  nivel: 'I Nivel Medio',
  marcoCurricular: 'Bases Curriculares EPJA',
  objetivoAprendizaje: 'Analizar procesos históricos utilizando evidencias de fuentes.',
  temaEspecifico: 'Transformaciones del siglo XIX',
  estrategiaDidactica: 'Análisis de fuentes y evidencias',
  cantAlternativas: 2,
  cantDesarrollo: 1,
  cantCasos: 1,
  incluirTicketSalida: true
};

test('los cuatro generadores usan contratos disciplinares propios y no un contrato genérico', () => {
  for (const tipoMaterial of TYPES) {
    const contract = Pedagogy.contracts[tipoMaterial];
    assert.ok(contract, tipoMaterial + ': contrato inexistente');
    assert.ok(contract.name && contract.purpose && contract.rule, tipoMaterial + ': contrato incompleto');
    const prompt = Pedagogy.prompt({ ...BASE, tipoMaterial });
    assert.ok(prompt.includes('CONTRATO DEL MATERIAL'), tipoMaterial + ': contrato ausente del prompt');
    assert.ok(prompt.includes(contract.rule), tipoMaterial + ': regla específica no llegó al prompt');
    assert.ok(prompt.includes(BASE.objetivoAprendizaje), tipoMaterial + ': OA no preservado en el encargo');
  }
});

test('los cuatro generadores reciben adaptación HEVA 2.0 distinta y trazable', () => {
  const adaptations = new Set();
  for (const tipoMaterial of TYPES) {
    const workflow = Workflow.build({ ...BASE, tipoMaterial });
    const prompt = Workflow.prompt(workflow);
    assert.equal(workflow.tipoMaterial, tipoMaterial);
    assert.ok(workflow.adaptacionTipoMaterial.length > 40);
    assert.ok(prompt.includes('ADAPTACIÓN PARA ESTE PRODUCTO (' + tipoMaterial + ')'));
    assert.ok(prompt.includes(workflow.adaptacionTipoMaterial));
    assert.equal(workflow.etapas.length, 9);
    assert.equal(workflow.controlesTransversales.length, 6);
    adaptations.add(workflow.adaptacionTipoMaterial);
  }
  assert.equal(adaptations.size, TYPES.length, 'cada tipo debe conservar su propia adaptación');
});

test('los cuatro generadores mantienen el estado pendiente y no simulan aprobación automática', () => {
  for (const tipoMaterial of TYPES) {
    const workflow = Workflow.attach({}, Workflow.build({ ...BASE, tipoMaterial }));
    assert.equal(workflow.estadoGlobal, 'pendiente_de_validacion');
    assert.ok(workflow.etapas.every(stage => stage.estado === 'planificada'));
    assert.ok(workflow.controlesTransversales.every(control => control.estado === 'pendiente_de_validacion'));
    assert.equal(workflow.aprobacionDocente.estado, 'pendiente');

    const material = {
      ...BASE,
      tipoMaterial,
      workflowHEVA: workflow,
      titulo: 'Material de prueba contractual'
    };
    material.controlCalidadPermanente = Quality.build(material);
    assert.equal(material.controlCalidadPermanente.estado, 'revision_docente_pendiente');
    assert.equal(material.controlCalidadPermanente.aprobacionDocente.estado, 'pendiente');
    assert.equal(Quality.isCurrent(material), true);
  }
});

test('las cantidades de ítems no se fuerzan en presentaciones ni planificaciones', () => {
  for (const tipoMaterial of ['PLANIFICACION', 'PRESENTACION']) {
    const prompt = Pedagogy.prompt({ ...BASE, tipoMaterial, cantAlternativas: 0, cantDesarrollo: 0, cantCasos: 0 });
    assert.match(prompt, /0 alternativas, 0 preguntas de desarrollo, 0 casos/);
  }
  for (const tipoMaterial of ['GUIA', 'EVALUACION']) {
    const prompt = Pedagogy.prompt({ ...BASE, tipoMaterial });
    assert.match(prompt, /2 alternativas, 1 preguntas de desarrollo, 1 casos/);
  }
});

test('los esquemas entregan estructuras utilizables y diferenciadas para los cuatro productos', () => {
  const guide = Pedagogy.schema('GUIA', { ...BASE });
  assert.ok(guide.introduccionLectura);
  assert.ok(guide.ejemploGuiado?.pasos?.length >= 2);
  assert.ok(guide.actividadesGuiadas?.length >= 1);
  assert.ok(guide.actividadAutonoma?.consigna);
  assert.ok(guide.cierreReflexivo);

  const exam = Pedagogy.schema('EVALUACION', { ...BASE });
  assert.equal(exam.preguntasAlternativas.length, 2);
  assert.equal(exam.preguntasDesarrollo.length, 1);
  assert.equal(exam.casosEstudio.length, 1);
  assert.deepEqual(exam.preguntasDesarrollo[0].rubrica.map(x => x.puntaje), [0, 1, 2, 3]);
  assert.equal(exam.actividadesGuiadas, undefined);
  assert.equal(exam.ejemploGuiado, undefined);

  const lesson = Pedagogy.schema('PLANIFICACION', { ...BASE });
  assert.deepEqual(lesson.planClase.map(x => x.momento), ['Inicio', 'Desarrollo', 'Cierre']);
  assert.equal(lesson.planClase.reduce((sum, x) => sum + x.minutos, 0), 90);
  assert.ok(lesson.planClase.every(x => x.accionesDocente && x.accionesEstudiantes && x.evidencia && x.ajuste));

  const slides = Pedagogy.schema('PRESENTACION', { ...BASE });
  assert.ok(slides.diapositivas.length >= 14 && slides.diapositivas.length <= 24);
  assert.ok(slides.diapositivas.every(x => x.titulo && x.funcion && x.contenido.length >= 2 && x.notasDocente));
});
