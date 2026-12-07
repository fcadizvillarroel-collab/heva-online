const {test}=require('node:test');
const assert=require('node:assert/strict');
const Standard=require('../lib/permanent-quality-standard.cjs');
test('el estándar permanente mantiene nueve dimensiones y nunca aprueba automáticamente',()=>{
 const material={titulo:'Guía',objetivoAprendizaje:'OA literal',auditoriaExperimental:{advertencias:['posible repetición']}};
 const record=Standard.build(material,{fecha:'2026-12-07T00:00:00.000Z'});
 assert.equal(record.version,1);
 assert.equal(record.estado,'revision_docente_pendiente');
 assert.equal(Object.keys(record.dimensiones).length,9);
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
