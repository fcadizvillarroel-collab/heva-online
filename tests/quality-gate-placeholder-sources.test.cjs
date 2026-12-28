const test=require('node:test'),assert=require('node:assert/strict');
const Gate=require('../heva-quality-gate.js');
test('bibliografía con dominios reservados o referencias de prueba queda advertida',()=>{
 for(const text of [
  'Referencia de prueba 1 · https://example.org/documentos/modulo.pdf',
  'Fuente · https://example.com/informe',
  'Referencia · https://localhost/documento'
 ]){
  const result=Gate.inspect({material:{tipoMaterial:'TALLER'},sections:[{title:'Fuentes consultadas',text}]});
  assert.ok(result.issues.some(issue=>issue.code==='FUENTE_PLACEHOLDER'),text);
 }
});
test('una URL de fuente no reservada no activa la advertencia de placeholder',()=>{
 const result=Gate.inspect({material:{tipoMaterial:'TALLER'},sections:[{title:'Fuentes consultadas',text:'Biblioteca Nacional · https://www.bibliotecanacional.gob.cl/'}]});
 assert.ok(!result.issues.some(issue=>issue.code==='FUENTE_PLACEHOLDER'));
});
