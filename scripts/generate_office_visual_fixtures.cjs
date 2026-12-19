#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(process.argv[2] || 'artifacts/heva-office-generated');
fs.mkdirSync(root,{recursive:true});

// Load the same browser globals used by the production exporters, but use the
// real, pinned engines and write the resulting Office files to disk.
global.HEVA = require('../heva-core.js');
global.HEVAPedagogy = require('../heva-pedagogy.js');
global.HEVATemplates = require('../heva-templates.js');
global.HEVASlideDesign = require('../heva-slide-design.js');
global.HEVAGuideVisuals = require('../heva-guide-visuals.js');
global.HEVAContextAssets = require('../heva-context-assets.js');
global.HEVAVisualAssets = require('../heva-visual-assets.js');
global.HEVAOffice = undefined;
global.docx = require('docx');
global.PptxGenJS = require('pptxgenjs');
global.document = {
  head:{append(){}},
  body:{appendChild(){}},
  createElement(){return {click(){},remove(){}}}
};
global.URL = {
  createObjectURL(){return 'blob:heva-office-test';},
  revokeObjectURL(){}
};
require('../heva-office.js');

const workshop = {
  tipoMaterial:'TALLER', versionPedagogica:3,
  titulo:'Taller de croquis acotado',
  asignatura:'Construcciones Metálicas', nivel:'Segundo Nivel Medio',
  objetivoAprendizaje:'Representar piezas metálicas mediante croquis acotados.',
  desafioTaller:'Elabora un croquis técnico de la pieza.',
  productoEsperado:'Elabora un croquis de una placa rectangular de 300 mm de largo, 150 mm de ancho y 6 mm de espesor.',
  recursos:['Papel','Regla graduada'],
  procedimientoTaller:[
    {accion:'Lee las dimensiones de la pieza.',cuidado:'Conserva las unidades.'},
    {accion:'Representa la vista en planta y la vista de canto.',cuidado:'Mantén proporción y legibilidad.'}
  ],
  listaCotejoTP:[
    {criterio:'Precisión dimensional',indicador:'Incluye las tres dimensiones.'},
    {criterio:'Representación',indicador:'Distingue las dos vistas.'}
  ]
};
const presentation = {
  tipoMaterial:'PRESENTACION', versionPedagogica:3,
  titulo:'Taller de croquis acotado · Construcciones Metálicas',
  asignatura:'Construcciones Metálicas', nivel:'Segundo Nivel Medio',
  objetivoAprendizaje:workshop.objetivoAprendizaje,
  diapositivas:[
    {titulo:'Objetivo del taller',contenido:['Representar una placa rectangular mediante croquis acotados.','Reconocer largo, ancho y espesor.']},
    {titulo:'Datos de la pieza',contenido:['Largo: 300 mm','Ancho: 150 mm','Espesor: 6 mm']},
    {titulo:'Procedimiento',contenido:['Observa las dimensiones de referencia.','Dibuja la vista en planta.','Representa la vista de canto.','Comprueba y rotula las cotas.']},
    {titulo:'Criterios de evaluación',contenido:['Representa las dos vistas solicitadas.','Incluye las cotas de 300 mm y 150 mm.','Indica el espesor de 6 mm.','Mantiene limpieza y legibilidad.']},
    {titulo:'Fuentes consultadas',contenido:[
      'Referencia de prueba 1 · https://example.org/documentos/educacion-tecnico-profesional/construcciones-metalicas/modulo-introduccion-y-representacion-tecnica.pdf',
      'Referencia de prueba 2 · https://example.org/repositorio/curriculum/educacion-personas-jovenes-adultas/bases-curriculares/segundo-nivel-medio.pdf',
      'Referencia de prueba 3 · https://example.org/recursos/ensenanza/representacion-grafica/normalizacion-y-acotacion-de-piezas-metalicas.html',
      'Referencia de prueba 4 · https://example.org/archivo/documental/manuales/lectura-de-planos-y-verificacion-dimensional-en-talleres.pdf',
      'Referencia de prueba 5 · https://example.org/publicaciones/estandares-tecnicos/dibujo-industrial/vistas-ortogonales-y-lineas-de-cota.pdf'
    ]}
  ]
};
(async()=>{
  const wordBlob=await global.HEVAOffice.word(workshop,false);
  fs.writeFileSync(path.join(root,'taller-croquis-generado.docx'),Buffer.from(await wordBlob.arrayBuffer()));
  process.chdir(root);
  await global.HEVAOffice.powerpoint(presentation,false);
  const pptSource=fs.readdirSync('.').filter(name=>name.endsWith('_estudiante.pptx'))[0];
  const pptTarget=path.resolve('taller-croquis-generado.pptx');
  if(!pptSource) throw new Error('El exportador PowerPoint no creó un PPTX en '+root);
  fs.renameSync(pptSource,pptTarget);
  for(const file of ['taller-croquis-generado.docx','taller-croquis-generado.pptx']){
    const stat=fs.statSync(path.join(root,file));
    if(!stat.size) throw new Error('Archivo Office vacío: '+file);
    process.stdout.write(file+' '+stat.size+' bytes\n');
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
