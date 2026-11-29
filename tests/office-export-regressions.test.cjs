const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'../heva-office.js'),'utf8');
function office(){
 const sandbox={HEVA:{material:m=>m,blocks:m=>m.blocks||[]},HEVAEvidenceGate:require('../heva-evidence-gate.js'),HEVATemplates:{layout:()=>({theme:{main:'8B2635',accent:'C77638',background:'FFF7ED',ink:'302723'},wordSize:26})}};
 sandbox.globalThis=sandbox;vm.runInNewContext(code,sandbox);return sandbox.HEVAOffice;
}
test('exporters and audit are available',()=>{const o=office();assert.equal(typeof o.word,'function');assert.equal(typeof o.powerpoint,'function');assert.equal(typeof o.auditExport,'function')});
test('assessment missing scoring is flagged',()=>{const result=office().auditExport({tipoMaterial:'EVALUACION',blocks:[{title:'Pregunta 1',text:'2x+4=12'}]});assert.ok(result.issues.some(x=>x.code==='SIN_PUNTAJE'))});
test('no invented warning for scored assessment',()=>{const result=office().auditExport({tipoMaterial:'EVALUACION',blocks:[{title:'Datos',text:'Puntaje total: 10 puntos'}]});assert.ok(!result.issues.some(x=>x.code==='SIN_PUNTAJE'))});
test('balance visual prompt is identified',()=>{const result=office().auditExport({tipoMaterial:'GUIA',blocks:[{title:'Explicación',text:'Imaginar una balanza para resolver la igualdad'}]});assert.ok(result.issues.some(x=>x.code==='BALANZA_VISUAL'))});

function renderDeck(material,large=false,teacher=false){
 const slides=[];
 class Deck{constructor(){this.ShapeType={rect:'rect',line:'line',roundRect:'roundRect'}}addSlide(){const slide={texts:[],boxes:[],addText(t,options){this.texts.push(String(t));this.boxes.push({text:String(t),...options})},addShape(){},addNotes(n){this.notes=n}};slides.push(slide);return slide}async writeFile(){}}
 const context={HEVA:{material:m=>m,blocks:m=>m.blocks||[]},HEVATemplates:{layout:()=>({large,theme:{main:'8B2635',accent:'C77638',background:'FFF7ED',ink:'302723'}})},PptxGenJS:Deck,HEVASlideDesign:require('../heva-slide-design.js')};
 vm.runInNewContext(code,context);
 return context.HEVAOffice.powerpoint(material,teacher).then(()=>slides);
}
test('PowerPoint preserves fifth card and fifth process step',async()=>{
 for(const title of ['Características','Procedimiento paso a paso']){
  const lines=Array.from({length:5},(_,i)=>`Paso ${i+1}: contenido completo número ${i+1}`);
  const slides=await renderDeck({titulo:'Prueba',tipoMaterial:'PRESENTACION',diapositivas:[{titulo:title,contenido:lines}]});
  const exported=slides.flatMap(s=>s.texts).join(' ');
  for(const line of lines)assert.ok(exported.includes(line),line);
 }
});
test('Convivencia Social is not classified as history',()=>{
 const audit=require('../experimental/subject-audit.cjs');
 assert.equal(audit.inspectAll({asignatura:'Convivencia Social'}).disciplina,'instrumental');
});

test('presentation exports teacher notes only with the teacher option and preserves news provenance',async()=>{
 const material={titulo:'Clima',tipoMaterial:'PRESENTACION',diapositivas:[{titulo:'Evidencia',contenido:['Datos para analizar'],notasDocente:'Explicación y retroalimentación del docente'}],fuentesDocumentales:{noticias:{items:[{title:'Una noticia',publisher:'Noticias ONU',publishedAt:'2026-11-13T12:00:00Z',url:'https://news.un.org/es/story/123'}]}}};
 const slides=await renderDeck(material);
 const teacherSlides=await renderDeck(material,false,true);
 assert.ok(teacherSlides.some(s=>s.notes==='Explicación y retroalimentación del docente'));
 assert.ok(!slides.some(s=>s.notes==='Explicación y retroalimentación del docente'));
 assert.ok(slides.some(s=>s.texts.join(' ').includes('Noticias ONU · 2026-11-13')));
});
test('dense presentation paragraphs paginate without losing content in normal and large print',async()=>{const phrase='Esta explicación conecta el concepto con una situación concreta y explica su significado.';const paragraph=Array.from({length:30},()=>phrase).join(' ');for(const large of [false,true]){const slides=await renderDeck({titulo:'Contenido extenso',tipoMaterial:'PRESENTACION',diapositivas:[{titulo:'Ejercicio de aplicación',contenido:[paragraph],notasDocente:'Criterios docentes'}]},large);assert.ok(slides.length>4);const text=slides.flatMap(s=>s.texts).join(' ');assert.equal(text.split(phrase).length-1,30);for(const box of slides.flatMap(s=>s.boxes)){assert.ok(box.y+box.h<=7.5);if(box.y>=3.2&&box.fontSize>=23)assert.ok(box.text.length<650);}}});
test('dense cards fall back to full-width reading instead of overflowing narrow boxes',async()=>{const text='Una explicación desarrollada del concepto con un ejemplo concreto para interpretar sus relaciones. '.repeat(4);const slides=await renderDeck({titulo:'Conceptos',tipoMaterial:'PRESENTACION',diapositivas:[{titulo:'Características',contenido:[text,text]}]});const body=slides.flatMap(s=>s.boxes).filter(b=>b.text.includes('Una explicación'));assert.ok(body.length>=2);assert.ok(body.every(b=>b.w>=10));});

test('PowerPoint displays formal and informal messages as distinct editable panels',async()=>{
 const slides=await renderDeck({titulo:'Registro oral',tipoMaterial:'PRESENTACION',diapositivas:[{
   titulo:'Dos registros para una solicitud',
   contenido:['Formal: Buenos días, ¿podría indicarme cuándo comienza la reunión?','Informal: Hola, ¿a qué hora es la reunión?'],
   funcion:'explicación',notasDocente:'Comparar destinatario y situación'
 }]});
 const visible=slides.flatMap(x=>x.texts);
 assert.ok(visible.includes('REGISTRO FORMAL'));
 assert.ok(visible.includes('REGISTRO INFORMAL'));
 assert.ok(visible.some(x=>x.includes('Buenos días')));
 assert.ok(visible.some(x=>x.includes('Hola,')));
 assert.ok(!visible.some(x=>x.includes('Comparar destinatario y situación')));
});

test('deep pedagogical requirements reach direct and staged generation',()=>{
 const direct=fs.readFileSync(path.join(__dirname,'../api/generate.js'),'utf8');
 const recovery=fs.readFileSync(path.join(__dirname,'../lib/recovery.cjs'),'utf8');
 const deep=require('../heva-deep-materials.cjs');
 assert.match(direct,/DeepMaterials\.guidance\(plan\)/);
 assert.match(recovery,/heva-deep-materials\.cjs'\)\.guidance\(p\)/);
 assert.match(deep.guidance({tipoMaterial:'GUIA',asignatura:'Estudios Sociales'}),/ejemplo modelado/i);
 assert.match(deep.guidance({tipoMaterial:'PRESENTACION',asignatura:'Historia'}),/VARIEDAD VISUAL/);
});

test('auditoría de exportación no pierde procedencia de imágenes documentales declaradas',()=>{
 const image={data:'data:image/png;base64,iVBORw0KGgo=',width:400,height:250,id:'mapa-epja',alt:'Mapa histórico',documentary:true,sourceUrl:'https://archivo.example/mapa.png'};
 const m={titulo:'Fuentes históricas',tipoMaterial:'PRESENTACION',objetivoAprendizaje:'Analizar fuentes históricas con sentido crítico',diapositivas:[{titulo:'Mapa del periodo',contenido:['Mapa para analizar localización y territorio en una investigación de fuentes históricas.'],imagenHEVA:image}],fuentesVisualesVerificadas:[]};
 const audit=office().auditExport(m);
 assert.ok(audit.issues.some(i=>i.code==='FUENTE_DOCUMENTAL_NO_VERIFICADA'));
 assert.equal(audit.documentaryEvidence.documentaryImagesChecked,1);
});
test('evidencia completa de procedencia distingue una imagen documental de una ilustración docente',()=>{
 const picture={data:'data:image/png;base64,iVBORw0KGgo=',width:400,height:250,id:'map1',alt:'Mapa citado',documentary:true,sourceUrl:'https://archivo.example/map1'};
 const m={tipoMaterial:'GUIA',objetivoAprendizaje:'Interpretar mapas',imagenGuiaHEVA:picture,fuentesVisualesVerificadas:[{id:'map1',titulo:'Mapa documentado',autorInstitucion:'Archivo público',url:'https://archivo.example/map1',licencia:'CC BY',pertinenciaOA:'Localización espacial',verificada:true}]};
 const audit=office().auditExport(m);
 assert.equal(audit.documentaryEvidence.documentaryImagesChecked,1);
 assert.ok(!audit.issues.some(i=>i.code==='FUENTE_DOCUMENTAL_NO_VERIFICADA'));
 assert.ok(audit.issues.some(i=>i.code==='REVISION_PEDAGOGICA_PENDIENTE'));
});


test('PPTX generated from a guide shows one cover and retains the objective',async()=>{
 const material={titulo:'Guía de muestra',tipoMaterial:'GUIA',asignatura:'Matemática',nivel:'EPJA',blocks:[
  {title:'Guía de muestra',path:'titulo',text:'Guía de aprendizaje · EPJA · Matemática'},
  {title:'Objetivo curricular',text:'Comparar dos presupuestos completos'}
 ]};
 const slides=await renderDeck(material);
 assert.equal(slides.length,2);
 assert.equal(slides.flatMap(s=>s.texts).filter(text=>text===material.titulo).length,1);
 assert.ok(slides[1].texts.join(' ').includes('Comparar dos presupuestos completos'));
});

test('PowerPoint paginates a long selection item intact and keeps short options together',async()=>{
 const letters=['A','B','C','D'];
 const context=Array.from({length:260},(_,index)=>'observación '+index).join(' ');
 const question='¿Qué observación corresponde al caso?';
 const prompt=context+'. '+question;
 const material={titulo:'Lectura de observaciones',tipoMaterial:'EVALUACION',blocks:[
  {title:'Selección múltiple 1',text:prompt,kind:'question',group:'ALT-1'},
  ...letters.map(letra=>({title:letra+')',text:'Respuesta '+letra,kind:'option',group:'ALT-1'}))
 ]};
 for(const large of [false,true]){
  const slides=await renderDeck(material,large);
  const bodies=slides.slice(1).flatMap(slide=>slide.boxes.filter(box=>box.y>=2.35&&box.y<2.8));
  assert.ok(bodies.length>2);
  assert.ok(bodies.every(box=>box.fontSize>=26));
  const expected=[prompt,...letters.map(letra=>letra+') Respuesta '+letra)].join(' ');
  assert.equal(bodies.map(box=>box.text).join(' ').replace(/\s+/g,' '),expected);
  assert.ok(bodies.at(-1).text.includes(question));
  assert.ok(letters.every(letra=>bodies.at(-1).text.includes(letra+') Respuesta '+letra)));
 }
 material.blocks[0].text='¿Qué observación corresponde al caso?';
 const short=await renderDeck(material);
 assert.equal(short.length,2,'Una pregunta breve debe permanecer en una diapositiva.');
 assert.ok(letters.every(letra=>short[1].texts.some(text=>text.includes(letra+') Respuesta '+letra))));
});

test('editorial and clean PowerPoint covers honor the image opt-in',async()=>{
 for(const layout of ['editorial','clean']){
  const slides=[];
  class Deck{
   constructor(){this.ShapeType={rect:'rect',line:'line',roundRect:'roundRect'};}
   addSlide(){const slide={images:[],addImage(value){this.images.push(value);},addText(){},addShape(){}};slides.push(slide);return slide;}
   async writeFile(){}
  }
  const sandbox={HEVA:{material:m=>m,blocks:()=>[]},HEVATemplates:{layout:()=>({theme:{layout,main:'8B2635',accent:'C77638',background:'FFF7ED',ink:'302723'}})},
   HEVASlideDesign:require('../heva-slide-design.js'),HEVAVisualAssets:{cover:'data:image/png;base64,AAAA'},PptxGenJS:Deck};
  vm.runInNewContext(code,sandbox);
  await sandbox.HEVAOffice.powerpoint({titulo:'Portada de prueba',imagenPortadaHEVA:true});
  assert.equal(slides[0].images.length,1);
  assert.ok(slides[0].images[0].x>7);
  const before=slides.length;
  await sandbox.HEVAOffice.powerpoint({titulo:'Portada sin imagen',imagenPortadaHEVA:true,recursosVisualesHEVA:{imagenes:false}});
  assert.equal(slides[before].images.length,0);
 }
});

test('Word checks worksheet tables, absent resources and decorative mentions across subjects',()=>{
 const blocks=[
  {title:'Historia: práctica',path:'actividadesGuiadas.0.consigna',text:"Utilice una tabla simple dividida en dos columnas ('Grecia' y 'Roma')."},
  {title:'Ciencias: práctica',path:'actividadesGuiadas.1.consigna',text:'Interpreta el gráfico adjunto.'},
  {title:'Geografía: práctica',path:'actividadAutonoma.consigna',text:'Consulta el mapa adjunto.'},
  {title:'Lenguaje: lectura',path:'introduccionLectura',text:'La autora publicó un relato sobre un mapa.'}
 ];
 const result=office().auditExport({tipoMaterial:'GUIA',blocks},false,'Word');
 const warnings=result.issues.filter(i=>i.code==='RECURSO_SIN_CONFIRMAR');
 assert.deepEqual(Array.from(warnings,i=>i.location),['actividadesGuiadas.1.consigna','actividadAutonoma.consigna']);
});

test('PowerPoint groups resource warnings by source slide when export paginates',()=>{
 const material={tipoMaterial:'PRESENTACION',diapositivas:[
  {titulo:'Aplicación en Historia',contenido:['Observa el mapa adjunto.',Array(110).fill('Analiza la ubicación de cada territorio y presenta tu justificación.').join(' ')]},
  {titulo:'Aplicación en Ciencias',contenido:['Interpreta el gráfico adjunto y estima la tendencia.']}
 ]};
 const result=office().auditExport(material,false,'PowerPoint');
 const warnings=result.issues.filter(i=>i.code==='RECURSO_SIN_CONFIRMAR');
 assert.deepEqual(Array.from(warnings,i=>i.location),['slide-0','slide-1']);
});
