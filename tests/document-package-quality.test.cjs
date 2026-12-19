'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { auditPackage } = require('../lib/document-package-quality.cjs');

const doc = (id, type, title, start = 1, physicalStart = 1) => ({
  id, type, title, pageCount: 2,
  pages: [0, 1].map(i => ({
    printedPage: start + i, printedTotal: 2,
    physicalPage: physicalStart + i
  }))
});

test('permite folios locales reiniciados en documentos separados', () => {
  const result = auditPackage({
    mode: 'separate',
    expectedTypes: ['GUIA', 'EVALUACION'],
    documents: [
      doc('guia', 'GUIA', 'Guía de aprendizaje'),
      doc('prueba', 'EVALUACION', 'Evaluación', 1, 1)
    ]
  });
  assert.equal(result.valid, true);
  assert.equal(result.pageCount, 4);
  assert.deepEqual(result.issues, []);
});

test('detecta saltos o reinicios dentro de un mismo documento', () => {
  const result = auditPackage({
    documents: [doc('guia', 'GUIA', 'Guía', 1).pages
      ? { ...doc('guia', 'GUIA', 'Guía'), pages: [
        { printedPage: 1, printedTotal: 2, physicalPage: 1 },
        { printedPage: 1, printedTotal: 2, physicalPage: 2 }
      ] } : null]
  });
  assert(result.issues.some(x => x.code === 'REINICIO_O_SALTO_DE_FOLIO'));
});

test('detecta discontinuidad física en un paquete combinado', () => {
  const result = auditPackage({
    mode: 'combined',
    documents: [
      doc('guia', 'GUIA', 'Guía', 1, 1),
      doc('prueba', 'EVALUACION', 'Prueba', 1, 5)
    ]
  });
  assert(result.issues.some(x => x.code === 'PAQUETE_FISICO_NO_CONTIGUO'));
});

test('informa componentes esperados ausentes sin inventar requisitos', () => {
  const result = auditPackage({
    expectedTypes: ['GUIA', 'EVALUACION', 'PLANIFICACION'],
    documents: [doc('guia', 'GUIA', 'Guía')]
  });
  assert(result.issues.some(x => x.code === 'COMPONENTE_ESPERADO_AUSENTE' && /PLANIFICACION/.test(x.detail)));
  assert(!result.issues.some(x => x.code === 'COMPONENTE_ESPERADO_AUSENTE' && /PRESENTACION/.test(x.detail)));
});

test('bloquea títulos ausentes, páginas inconsistentes y paquetes vacíos', () => {
  const empty = auditPackage();
  assert.equal(empty.valid, false);
  assert(empty.issues.some(x => x.code === 'PAQUETE_VACIO'));
  const malformed = auditPackage({ documents: [{ id: 'x', type: 'GUIA', title: '', pageCount: 0 }] });
  assert.equal(malformed.valid, false);
  assert(malformed.issues.some(x => x.code === 'TITULO_DOCUMENTO_AUSENTE'));
  assert(malformed.issues.some(x => x.code === 'CANTIDAD_PAGINAS_INVALIDA'));
});
