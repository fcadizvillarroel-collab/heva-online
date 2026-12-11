/* Cada petición tiene un solo rol; conserva versiones y limita la corrección a una ronda. */
let qualityBusy=false,qualityMessage='';
function qualitySnapshot(m){const c=structuredClone(m);delete c.revisionIA;delete c.historialRevisionIA;delete c.version;delete c.materialId;return JSON.stringify(c)}
function showQuality(){
 let panel=document.getElementById('heva-quality-panel');if(!panel){panel=document.createElement('section');panel.id='heva-quality-panel';panel.className='no-print border rounded p-4 my-4 bg-amber-50';document.getElementById('hoja-material').before(panel)}
 if(!materialActual){panel.hidden=true;return}panel.hidden=false;
 const r=materialActual.revisionIA,e=hevaEscape,permanent=materialActual.controlCalidadPermanente,workflow=materialActual.workflowHEVA;
 panel.innerHTML=`<h3 class="font-bold">Control de calidad permanente HEVA</h3><p class="text-sm font-semibold">${e(permanent?.estado==="desactualizada_por_edicion"?"Control desactualizado: el material cambió y debe revisarse de nuevo.":permanent?.estado==="revision_docente_pendiente"?"Control automático aplicado · aprobación docente pendiente":"Control automático no registrado; genera o revisa este material para crear el registro.")}</p><p class="text-xs">${permanent?"Estándar v"+e(permanent.version)+" · "+Object.keys(permanent.dimensiones||{}).length+" dimensiones · sin aprobación automática":"El estándar se adjunta al generar o corregir el material."}</p>${permanent?.revisionIndependiente?`<p class="text-xs my-2">Revisión independiente vinculada: ${e(permanent.revisionIndependiente.estado)} · ${e(permanent.revisionIndependiente.proveedor||"proveedor no registrado")} · ${e(permanent.revisionIndependiente.fecha||"fecha no registrada")} · ${e(permanent.revisionIndependiente.hallazgos)} hallazgos · aprobación docente pendiente</p>`:""}${workflow?`<details class="my-3 border rounded p-3 bg-white"><summary class="font-bold">Workflow HEVA 2.0 · ${e(workflow.estadoGlobal||"pendiente de validación")}</summary><p class="text-xs my-2">${e(workflow.nota||"Plan pedagógico registrado; cumplimiento pendiente de validación.")}</p><ol class="list-decimal pl-5 text-sm">${(workflow.etapas||[]).map(s=>`<li class="my-1"><b>${e(s.name)}</b> · ${e(s.estado)}</li>`).join("")}</ol><p class="font-semibold text-sm mt-2">Controles transversales</p><ul class="list-disc pl-5 text-sm">${(workflow.controlesTransversales||[]).map(s=>`<li>${e(s.id)} · ${e(s.estado)}</li>`).join("")}</ul></details>`:""}<p class="text-sm">${e(qualityMessage||'Una IA distinta revisa el OA, el contenido, las tareas y la evaluación. La decisión final es docente.')}</p><p class="text-xs my-2">Autor: ${e(materialActual.autoriaIA?.proveedor||'no registrado')} · ${e(materialActual.autoriaIA?.modelo||'')}. ${r?'Revisor: '+e(r.proveedor)+' · '+e(r.modelo)+' · '+e(r.fecha):'Revisión independiente pendiente.'}</p>${r?`<p class="font-bold text-sm">${e(r.estado)} · Validación docente pendiente</p><p class="text-xs">${e(r.alcance)}</p><details><summary>Criterios y hallazgos (${r.hallazgos.length})</summary>${r.criterios.map(c=>`<p class="text-sm my-2"><b>${e(c.id)} · ${e(c.estado)}</b>: ${e(c.fundamento)}</p>`).join('')}${(r.contrastesDocumentales||[]).map(c=>`<p class="text-sm border-t pt-2"><b>Contraste · ${e(c.seccion)}</b>: ${e(c.afirmacion)}<br>Cita localizada: “${e(c.cita)}” · ${e(c.fuenteId)}. Interpretación pendiente de validación docente.</p>`).join('')}${(r.incidenciasInforme||[]).map(x=>`<p class="text-xs my-2">Integridad del informe · ${e(x.criterio)}: ${e(x.motivo)}</p>`).join('')}${r.hallazgos.map(h=>`<div class="border-t pt-2 mt-2 text-sm"><b>${e(({error_comprobado:'Error comprobado',sugerencia:'Sugerencia pedagógica',no_verificable:'No verificable'})[h.tipo]||'Observación pendiente de clasificar')} · ${e(h.severidad)} · ${e(h.ubicacion)}</b><p>${e(h.problema)}</p><p>Evidencia: ${e(h.evidencia)}</p><p>Comprobación: ${e(h.verificacion||'Informe anterior; renovar revisión')}</p><p>Corrección propuesta: ${e(h.correccion)}</p></div>`).join('')}</details>`:''}${permanent?.hallazgosEstructurados?.length?`<details class="my-3 border rounded p-3 bg-white"><summary class="font-bold">Alertas estructuradas del estándar (${permanent.hallazgosEstructurados.length})</summary>${permanent.hallazgosEstructurados.map(h=>`<article class="border-t py-2 text-sm"><b>${e(h.dimension)} · ${e(h.severity)} · ${e(h.state)}</b><p><b>${e(h.id)}</b> · ${e(h.location)}</p><p>${e(h.description)}</p><p>Evidencia: ${e(h.evidence)}</p><p>Consecuencia: ${e(h.consequence)}</p><p>Revisión sugerida: ${e(h.suggested_correction)}</p><p class="text-xs">Origen: ${e(h.origin)} · Revalidación requerida: ${h.recheck_required?"sí":"no"}</p></article>`).join("")}</details>`:""}<span id="quality-run" hidden></span><p class="text-xs mt-2">Revisión, corrección y verificación según cuota disponible; puede haber reintentos de recuperación. Las imágenes incorporadas no se envían a la IA y requieren revisión docente. Sin internet se conserva el informe guardado. Se recuperan documentos del registro oficial; no es una búsqueda exhaustiva en internet.</p>`;
 const audit=materialActual.auditoriaDisciplinar;
 if(audit){
  const section=document.createElement('details');section.className='my-3 border rounded p-3 bg-white';
  const heading=document.createElement('summary');heading.className='font-bold cursor-pointer';
  heading.textContent='Auditoría por asignatura · '+audit.disciplina+' · '+(audit.incidencias||[]).length+' observaciones';
  section.appendChild(heading);
  const note=document.createElement('p');note.className='text-sm my-2';note.textContent=audit.alcance||'Auditoría automática parcial; no equivale a validación curricular ni docente.';section.appendChild(note);
  for(const criterion of audit.criterios||[]){const p=document.createElement('p');p.className='text-xs my-1';p.textContent='Criterio pendiente de revisión profunda: '+criterion;section.appendChild(p)}
  for(const issue of (audit.incidencias||[]).slice(0,35)){const p=document.createElement('p');p.className='text-sm border-t py-1';p.textContent=(issue.referencia||'Material')+' · '+issue.detalle;section.appendChild(p)}
  panel.insertBefore(section,panel.querySelector('#quality-run'));
 }
 

}
async function qualityRequest(action){
 syncEdits();const original=materialActual,snapshot=qualitySnapshot(original);
 const payload=JSON.stringify({accion:action,material:globalThis.HEVASlideDesign?.forAI(original)||original});
 let response,data;
 for(let attempt=0;attempt<2;attempt++){
  response=await fetch('/api/review',{method:'POST',headers:{'Content-Type':'application/json'},body:payload,signal:AbortSignal.timeout(58000)});data=await response.json();
  if(response.ok||attempt||data.codigo!=='cuota_o_limite'||!(data.reintentarEn>0&&data.reintentarEn<=60))break;
  qualityMessage=`Esperando ${data.reintentarEn} segundos por la cuota del revisor; se conserva el material…`;showQuality();
  await new Promise(resolve=>setTimeout(resolve,(data.reintentarEn+1)*1000));
  syncEdits();if(materialActual!==original||qualitySnapshot(materialActual)!==snapshot)throw Error('El documento cambió durante la espera. Revisa la versión actual.');
 }
 if(!response.ok){const error=Error(data.codigo==='cuota_o_limite'?'La cuota del revisor independiente está temporalmente agotada. Se conserva el material y puedes retomar la revisión.':data.codigo==='AI_REQUEST_TOO_LARGE'?'El proveedor independiente rechazó el tamaño de la solicitud. El material se conserva; esta revisión queda pendiente.':data.codigo==='AI_TIMEOUT'?'El revisor independiente agotó el tiempo disponible. Se conserva el material; vuelve a intentar la revisión.':data.codigo==='AI_UNAVAILABLE'?'El proveedor independiente no está disponible. Se conserva el material y la revisión sigue pendiente.':data.detalle||data.error||'Revisión pendiente.');error.retryAfter=data.reintentarEn;throw error;}
 syncEdits();if(materialActual!==original||qualitySnapshot(materialActual)!==snapshot)throw Error('El documento cambió durante la revisión. Revisa nuevamente la versión actual.');
 if(action==='revisar'){materialActual.revisionIA=data.revision;if(data.fuentesDocumentales){materialActual.fuentesDocumentales=data.fuentesDocumentales;materialActual.respaldoDocumental=data.respaldoDocumental;materialActual.incidenciasDocumentales=data.incidenciasDocumentales;}if(data.controlCalidadPermanente)materialActual.controlCalidadPermanente=data.controlCalidadPermanente;}
 else{guardarEnHistorial(false);materialActual=globalThis.HEVASlideDesign?.restoreImages(original,data.material)||data.material;renderizarDocumentoEnPantalla();}
 guardarEnHistorial(false);renderizarDocumentoEnPantalla();return data;
}
async function reviewOnlyHEVA(){
 if(qualityBusy||!materialActual)return;
 qualityBusy=true;
 try{
  await qualityRequest('revisar');
  qualityMessage='Revisión independiente guardada. Consulta los hallazgos y la evidencia documental.';
 }catch(error){
  qualityMessage=error.message||'Revisión pendiente.';
  throw error;
 }finally{qualityBusy=false;showQuality();}
}
async function runVerifiedCorrection(){
 if(qualityBusy||!materialActual)return;qualityBusy=true;
 try{qualityMessage='Aplicando correcciones comprobadas; se conserva una versión del original…';showQuality();await qualityRequest('corregir');qualityMessage='Material corregido. Otro proveedor está comprobando la nueva versión…';showQuality();await qualityRequest('revisar');qualityMessage=materialActual.revisionIA.integridadInforme==='parcial'?'Corrección guardada; la revisión posterior es parcial. Consulta sus límites y valida como docente.':'Corrección guardada y revisada. Consulta las sugerencias y aspectos no verificables.';}
 catch(e){qualityMessage=e.message||'Se conserva la versión disponible; revisión posterior pendiente.';}
 finally{qualityBusy=false;showQuality();}
}
async function runQuality(){
 if(qualityBusy||!materialActual)return;qualityBusy=true;
 try{
  qualityMessage='Otro proveedor está revisando el material…';showQuality();
  await qualityRequest('revisar');
  if(materialActual.revisionIA.hallazgos.some(h=>h.tipo==='error_comprobado')){qualityMessage='Se detectaron errores comprobados. Se guarda el original y se solicita corregirlos; las sugerencias no se aplican automáticamente…';showQuality();await qualityRequest('corregir');qualityMessage='La corrección está siendo revisada nuevamente por otro proveedor…';showQuality();await qualityRequest('revisar');}
  qualityMessage=materialActual.revisionIA.integridadInforme==='parcial'?'Revisión parcial: algunos ajustes no incluyen evidencia suficiente. Se muestran como no verificables; la decisión es docente.':materialActual.revisionIA.hallazgos.length?'Revisión terminada: distingue errores comprobados, sugerencias y aspectos no verificables. Las sugerencias no se aplican automáticamente.':'Revisión independiente completada. Comprueba los criterios no verificables y valida el material como docente.';
 }catch(e){qualityMessage=e.message||'Revisión incompleta. Se conserva el material.';}
 finally{qualityBusy=false;showQuality();}
}
const qualityRender=renderizarDocumentoEnPantalla;renderizarDocumentoEnPantalla=function(){qualityRender();showQuality()};
const qualitySync=syncEdits;syncEdits=function(){const before=materialActual?qualitySnapshot(materialActual):'';qualitySync();if(qualitySnapshot(materialActual)!==before){if(materialActual?.revisionIA)materialActual.revisionIA.estado='desactualizada_por_edicion';if(materialActual?.controlCalidadPermanente){materialActual.controlCalidadPermanente.estado='desactualizada_por_edicion';materialActual.controlCalidadPermanente.aprobacionDocente={estado:'pendiente',responsable:null,fecha:null};}qualityMessage='El documento fue editado: los controles anteriores deben renovarse.';showQuality()}};
const qualityGenerate=generarMaterialReal;generarMaterialReal=async function(...args){const previous=materialActual;await qualityGenerate(...args);if(materialActual&&materialActual!==previous){qualityMessage='';showQuality()}};
