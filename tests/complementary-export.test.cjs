const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../heva-pedagogy.js'),I=require('../lib/international-didactic-bridge.cjs');
test('Word and PowerPoint blocks show relevant Mexico and Spain references separately from consulted sources',()=>{
 const cases=[['Lenguaje y Comunicación','Registro formal e informal','México','SEP'],['Estudios Sociales','Revolución Industrial','España','INTEF']];
 for(const [asignatura,temaEspecifico,country,institution] of cases){
  const plan={asignatura,temaEspecifico,tipoMaterial:'GUIA'};
  const material={...plan,referenciasDidacticasComplementarias:I.references(plan),fuentesDocumentales:{documents:[{title:'Documento chileno',status:'consultada'}]}};
  const blocks=P.blocks(material);
  assert.ok(blocks.some(b=>b.title==='Referencia didáctica complementaria'&&b.text.includes(country)&&b.text.includes(institution)&&b.text.includes('https://')));
  assert.equal(blocks.find(b=>b.title==='Fuentes consultadas').text,'Documento chileno');
 }
});
