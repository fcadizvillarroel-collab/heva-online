const test=require('node:test'),assert=require('node:assert/strict');
const Gate=require('../heva-quality-gate.js');
test('bibliografía en secciones y metadatos documentales detecta fuentes placeholder',()=>{
 const cases=[
  {material:{tipoMaterial:'TALLER'},sections:[{title:'Fuentes consultadas',text:'Referencia de prueba 1 · https://example.org/documento.pdf'}]},
  {material:{tipoMaterial:'TALLER',fuentesDocumentales:{bibliografia:[{titulo:'Referencia de prueba 2',url:'https://example.com/informe.pdf'}]}},sections:[]},
  {material:{tipoMaterial:'TALLER',respaldoDocumental:[{fuente:'Manual',url:'http://localhost/recurso.pdf'}]},sections:[]}
 ];
 for(const input of cases)assert.ok(Gate.inspect(input).issues.some(issue=>issue.code==='FUENTE_PLACEHOLDER'));
});
test('una URL no reservada no activa la advertencia de placeholder',()=>{
 const result=Gate.inspect({material:{tipoMaterial:'TALLER',fuentesDocumentales:{bibliografia:[{titulo:'Programa docente',url:'https://www.mineduc.cl/'}]}},sections:[]});
 assert.ok(!result.issues.some(issue=>issue.code==='FUENTE_PLACEHOLDER'));
});
