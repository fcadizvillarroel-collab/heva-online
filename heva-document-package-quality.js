'use strict';

/**
 * Integrity checks for HEVA Office export packages.
 *
 * This module does not infer that every export must contain four products.
 * The caller declares the expected components and the pages actually emitted.
 * Local folios may restart between independent documents; physical page order
 * must remain continuous in a combined package.
 */

const TYPES = Object.freeze(['GUIA', 'EVALUACION', 'PRESENTACION', 'PLANIFICACION', 'TALLER', 'ACCESIBLE']);

function normalizeText(value) {
  return String(value ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();
}

function issue(code, severity, documentId, detail, page = null) {
  return { code, severity, documentId: documentId ?? null, page, detail };
}

function auditDocument(doc, index, issues) {
  const id = normalizeText(doc.id) || `documento-${index + 1}`;
  const type = normalizeText(doc.type).toUpperCase();
  const title = normalizeText(doc.title);
  const pageCount = Number(doc.pageCount);
  const pages = Array.isArray(doc.pages) ? doc.pages : [];

  if (!TYPES.includes(type)) {
    issues.push(issue('TIPO_DOCUMENTO_DESCONOCIDO', 'error', id,
      `El tipo «${type || '(vacío)'}» no pertenece al catálogo de exportación HEVA.`));
  }
  if (!title) {
    issues.push(issue('TITULO_DOCUMENTO_AUSENTE', 'error', id,
      'El documento no tiene un título identificable.'));
  }
  if (!Number.isInteger(pageCount) || pageCount < 1) {
    issues.push(issue('CANTIDAD_PAGINAS_INVALIDA', 'error', id,
      'La cantidad de páginas debe ser un entero mayor que cero.'));
  }
  if (pages.length && Number.isInteger(pageCount) && pages.length !== pageCount) {
    issues.push(issue('PAGINAS_DECLARADAS_NO_COINCIDEN', 'error', id,
      `Se declararon ${pageCount} páginas, pero se recibieron ${pages.length} registros de página.`));
  }

  let previous = 0;
  for (const [pageIndex, page] of pages.entries()) {
    const printed = Number(page.printedPage);
    const total = Number(page.printedTotal);
    const physical = Number(page.physicalPage);
    if (!Number.isInteger(printed) || printed < 1 ||
        !Number.isInteger(total) || total < 1 || printed > total) {
      issues.push(issue('FOLIO_LOCAL_INVALIDO', 'error', id,
        'El folio visible debe cumplir 1 ≤ página ≤ total.', pageIndex + 1));
    }
    if (Number.isInteger(printed) && printed !== pageIndex + 1) {
      issues.push(issue('REINICIO_O_SALTO_DE_FOLIO', 'warning', id,
        `Se esperaba el folio local ${pageIndex + 1}, pero aparece ${printed}.`, pageIndex + 1));
    }
    if (Number.isInteger(total) && Number.isInteger(pageCount) && total !== pageCount) {
      issues.push(issue('TOTAL_FOLIOS_INCONSISTENTE', 'warning', id,
        `El folio declara un total de ${total}, pero el documento tiene ${pageCount} páginas.`, pageIndex + 1));
    }
    if (Number.isInteger(physical) && physical > 0) {
      if (previous && physical !== previous + 1) {
        issues.push(issue('SECUENCIA_FISICA_DISCONTINUA', 'error', id,
          `La página física ${physical} no continúa después de ${previous}.`, pageIndex + 1));
      }
      previous = physical;
    }
  }
  return { id, type, title, pageCount: Number.isInteger(pageCount) ? pageCount : 0, pages };
}

function auditPackage(input = {}) {
  const documents = Array.isArray(input.documents) ? input.documents : [];
  const mode = input.mode === 'combined' ? 'combined' : 'separate';
  const issues = [];
  const normalized = documents.map((doc, index) => auditDocument(doc || {}, index, issues));
  const ids = new Set();
  const types = new Set();
  const titles = new Map();
  let physicalCursor = 1;

  for (const doc of normalized) {
    if (ids.has(doc.id)) issues.push(issue('ID_DOCUMENTO_DUPLICADO', 'error', doc.id,
      'Dos componentes comparten el mismo identificador.'));
    ids.add(doc.id);
    if (types.has(doc.type)) issues.push(issue('TIPO_DOCUMENTO_DUPLICADO', 'warning', doc.id,
      `El paquete contiene más de un componente de tipo ${doc.type}.`));
    types.add(doc.type);
    const titleKey = doc.title.toLocaleLowerCase('es-CL');
    if (titleKey && titles.has(titleKey)) issues.push(issue('TITULO_REPETIDO', 'warning', doc.id,
      `El título también aparece en «${titles.get(titleKey)}».`));
    else if (titleKey) titles.set(titleKey, doc.title);

    if (mode === 'combined') {
      for (const page of doc.pages) {
        const physical = Number(page.physicalPage);
        if (Number.isInteger(physical) && physical !== physicalCursor) {
          issues.push(issue('PAQUETE_FISICO_NO_CONTIGUO', 'error', doc.id,
            `Se esperaba la página física ${physicalCursor}, pero aparece ${physical}.`));
        }
        physicalCursor += 1;
      }
    }
  }

  const expected = [...new Set((Array.isArray(input.expectedTypes) ? input.expectedTypes : [])
    .map(value => normalizeText(value).toUpperCase()).filter(Boolean))];
  for (const type of expected) {
    if (!types.has(type)) issues.push(issue('COMPONENTE_ESPERADO_AUSENTE', 'warning', null,
      `No se incluyó el componente esperado ${type}.`));
  }
  if (!normalized.length) issues.push(issue('PAQUETE_VACIO', 'error', null,
    'No hay documentos para exportar.'));

  return {
    valid: !issues.some(item => item.severity === 'error'),
    mode,
    documentCount: normalized.length,
    pageCount: normalized.reduce((sum, doc) => sum + doc.pageCount, 0),
    documents: normalized.map(({ id, type, title, pageCount }) => ({ id, type, title, pageCount })),
    issues
  };
}

const api = { TYPES, auditPackage };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof globalThis !== 'undefined') globalThis.HEVADocumentPackageQuality = api;

