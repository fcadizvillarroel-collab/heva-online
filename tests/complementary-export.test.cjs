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

test('rejects the broken Grecia and Roma case and preserves a complete open case',()=>{
 const caseItem={contextoReal:'Situación simulada que presenta datos sobre Grecia y Roma.',preguntaReflexion:'¿Cuál de las siguientes alternativas describe la diferencia?'};
 assert.equal(P.caseIntegrityIssues({casosEstudio:[caseItem]}).length,2);
 assert.deepEqual(P.caseIntegrityIssues({casosEstudio:[{contextoReal:'La asamblea ateniense reunía a ciudadanos varones. En Roma la república contó con asambleas, Senado y magistraturas.',preguntaReflexion:'Explica una diferencia usando ambos datos.'}]}),[]);
});
test('guide places vocabulary before student practice and development receives seven lines',()=>{
 const blocks=P.blocks({tipoMaterial:'GUIA',glosario:[{termino:'Polis',definicion:'Ciudad-estado.'}],actividadesGuiadas:[{consigna:'Compara Grecia y Roma.'}],preguntasDesarrollo:[{enunciado:'Explica las diferencias.'}]});
 assert.ok(blocks.findIndex(b=>b.title==='Vocabulario · Polis')<blocks.findIndex(b=>b.title==='Práctica con apoyo 1'));
 assert.equal(blocks.find(b=>b.kind==='answer-space').lines,7);
});

test('the Greece and Rome comparison selects the topical sources from Mexico and Spain',()=>{
 const references=I.references({asignatura:'Estudios Sociales',temaEspecifico:'Comparar Grecia y Roma'});
 assert.deepEqual(references.map(r=>r.id),['SEP_MX_GRECIA_ROMA','INTEF_ES_POLITICA_GRECIA_ROMA']);
 const blocks=P.blocks({tipoMaterial:'GUIA',referenciasDidacticasComplementarias:references});
 assert.ok(blocks.some(b=>b.text.includes('Herencias de Grecia y Roma')));
 assert.ok(blocks.some(b=>b.text.includes('Los sistemas políticos en Grecia y Roma')));
});
