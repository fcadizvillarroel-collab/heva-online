'use strict';
const crypto=require('node:crypto');
const VERSION=1;
const DIMENSIONS=['alineacion_curricular','rigor_disciplinar','habilidades','andragogia','accesibilidad','estrategia_didactica','evaluacion','fuentes','documento_y_exportacion'];
function clean(material){
 const copy={...material};
 for(const key of ['controlCalidadPermanente','revisionIA','historialRevisionIA','version','materialId'])delete copy[key];
 return copy;
}
function fingerprint(material){
 return crypto.createHash('sha256').update(JSON.stringify(clean(material))).digest('hex');
}
function build(material,options={}){
 const hash=fingerprint(material);
 const audit=material.auditoriaExperimental||{};
 const subject=material.auditoriaDisciplinar||{};
 const warnings=[...(audit.advertencias||[]),...(subject.incidencias||[])].slice(0,80).map(x=>typeof x==='string'?x:(x.detalle||x.problema||x.code||JSON.stringify(x)));
 const dimensions=Object.fromEntries(DIMENSIONS.map(id=>[id,{estado:'requiere_revision_docente',automatizacion:'no_certifica',observacion:'La comprobación automática no sustituye la revisión docente.'}]));
 dimensions.alineacion_curricular.observacion='Comprobar que el material desarrolla el OA literal seleccionado; el registro curricular no se reimporta ni se modifica.';
 dimensions.rigor_disciplinar.observacion='La IA y las heurísticas no certifican exactitud disciplinar; contrastar afirmaciones y fuentes.';
 dimensions.documento_y_exportacion.observacion='La generación del archivo no acredita por sí sola legibilidad, paginación, imágenes ni accesibilidad del DOCX/PPTX.';
 return {
  version:VERSION,
  estado:'revision_docente_pendiente',
  huella:hash,
  fecha:options.fecha||new Date().toISOString(),
  dimensiones,
  advertenciasAutomaticas:warnings,
  bloqueosAutomaticos:[],
  aprobacionDocente:{estado:'pendiente',responsable:null,fecha:null},
  regla:'La aprobación solo puede registrarse por una acción docente explícita. Cualquier cambio de contenido invalida esta revisión.'
 };
}
function isCurrent(material,record=material?.controlCalidadPermanente){
 return !!record&&record.version===VERSION&&record.huella===fingerprint(material);
}
function invalidate(material){
 if(!material?.controlCalidadPermanente)return material;
 material.controlCalidadPermanente={...material.controlCalidadPermanente,estado:'desactualizada_por_edicion',aprobacionDocente:{estado:'pendiente',responsable:null,fecha:null}};
 return material;
}
module.exports={VERSION,DIMENSIONS,build,fingerprint,isCurrent,invalidate};
