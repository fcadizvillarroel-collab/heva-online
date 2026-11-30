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

test('each HEVA format applies appropriate methodological references when no thematic match exists',()=>{
 const formats={GUIA:/comprobación breve/,ACCESIBLE:/vía oral o escrita/,EVALUACION:/pauta docente/,TALLER:/producto del taller/,PLANIFICACION:/ajuste docente/,PRESENTACION:/datos, la consigna y el producto/};
 const countries=new Set();
 for(const [tipoMaterial,expected] of Object.entries(formats)){
  const plan={tipoMaterial,asignatura:'Matemática',temaEspecifico:'Ecuaciones',objetivoAprendizaje:'Resolver ecuaciones sencillas.'};
  const references=I.references(plan);
  assert.equal(references.length,2);
  for(const r of references){assert.equal(r.alcance,'metodologico');countries.add(r.pais);}
  assert.match(I.prompt(plan),expected);
  assert.match(I.compactPrompt(plan),expected);
  const blocks=P.blocks({...plan,referenciasDidacticasComplementarias:references});
  assert.equal(blocks.filter(b=>b.title==='Referencia metodológica de apoyo').length,2);
  assert.ok(!blocks.some(b=>b.title==='Fuentes consultadas'));
 }
 assert.deepEqual([...countries].sort(),['Argentina','España','México']);
});

test('verified thematic records change the suggested activity in Math, Science and English',()=>{
 const cases=[
  ['Educación Matemática','Calcular porcentajes','SEP_MX_PORCENTAJES','precio final'],
  ['Ciencias Naturales','Describir ecosistemas','EDUCAR_AR_ECOSISTEMAS','factores bióticos y abióticos'],
  ['Idioma Extranjero Inglés','Pedir comida en un restaurante','INTEF_ES_INGLES_MENU','would like']
 ];
 for(const [asignatura,temaEspecifico,id,activity] of cases){
  const plan={asignatura,temaEspecifico,tipoMaterial:'GUIA'};
  assert.ok(I.references(plan).some(r=>r.id===id&&r.alcance==='tematico'));
  assert.ok(I.prompt(plan).includes(activity));
  assert.ok(!I.references({...plan,asignatura:'Estudios Sociales'}).some(r=>r.id===id));
 }
});
