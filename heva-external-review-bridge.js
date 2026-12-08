/* Intercambio explícito y auditable de revisiones ChatGPT ↔ HEVA.
   No almacena secretos ni afirma sincronización automática. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const MAX=190000;
function message(text){const n=$('heva-external-bridge-status');if(n)n.textContent=text;}
function safeMaterial(m){
 return Boolean(m&&typeof m==='object'&&!Array.isArray(m)&&m.versionPedagogica===3&&m.planGeneracion&&m.autoriaIA&&['gemini','groq'].includes(m.autoriaIA.proveedor));
}
function init(){
 const host=$('heva-review-result');
 if(!host||$('heva-external-review-bridge'))return;
 const panel=document.createElement('section');panel.id='heva-external-review-bridge';panel.className='review-card';panel.innerHTML='<h3>Intercambio externo con ChatGPT</h3><p>Exporta el material actual para revisarlo en ChatGPT con el estándar HEVA. Después pega aquí la respuesta JSON completa del Action para incorporar la revisión al historial local de HEVA.</p><div class="review-actions"><button id="heva-export-chatgpt" type="button">Exportar material para ChatGPT</button><button id="heva-import-chatgpt" class="secondary" type="button">Importar revisión recibida</button></div><label for="heva-chatgpt-response"><b>Respuesta JSON de ChatGPT</b></label><textarea id="heva-chatgpt-response" rows="7" style="width:100%;padding:10px;border:1px solid #c9b8aa;border-radius:8px;font:12px monospace" placeholder="Pega aquí el JSON devuelto por submitIndependentReview, incluyendo el objeto material…"></textarea><p id="heva-external-bridge-status" role="status" aria-live="polite">La transferencia requiere acción explícita del docente; la importación local no implica sincronización remota.</p>';
 host.append(panel);
 $('heva-export-chatgpt').addEventListener('click',()=>{
  try{
   const m=window.HEVAReviewBridge?.getMaterial();
   if(!safeMaterial(m))throw Error('Abre un material HEVA versión 3 con autoría Gemini o Groq comprobable.');
   const bundle={formato:'HEVA_CHATGPT_REVIEW_REQUEST_v1',standard_url:'/api/coordination/standard',material:m,nota:'Revisa según las 13 dimensiones del estándar HEVA. No cambies el OA literal ni apruebes el material. Devuelve ocho criterios y hallazgos estructurados compatibles con el Action.'};
   const blob=new Blob([JSON.stringify(bundle,null,2)],{type:'application/json'});
   const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='HEVA_para_revision_ChatGPT.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
   message('Paquete exportado. Adjunta el JSON en ChatGPT y solicita la revisión externa.');
  }catch(e){message(e.message)}
 });
 $('heva-import-chatgpt').addEventListener('click',()=>{
  try{
   const raw=$('heva-chatgpt-response').value.trim();
   if(!raw||raw.length>MAX)throw Error('Pega una respuesta JSON completa de hasta 190 KB.');
   const data=JSON.parse(raw),m=data.material;
   if(data.exito!==true||data.aprobacionDocente!=='pendiente'||data.requiereImportacionEnHEVA!==true)throw Error('La respuesta no corresponde al contrato de revisión externa HEVA.');
   if(!safeMaterial(m)||m.revisionExternaHEVA?.proveedor!=='chatgpt_external'||m.controlCalidadPermanente?.revisionIndependiente?.proveedor!=='chatgpt_external')throw Error('No se encontró una revisión ChatGPT válida o la procedencia del material no coincide.');
   if(m.controlCalidadPermanente.aprobacionDocente?.estado!=='pendiente')throw Error('La revisión no puede aprobar automáticamente el material.');
   if(!window.HEVAReviewBridge?.applyMaterial)throw Error('El puente de guardado local HEVA no está disponible.');
   window.HEVAReviewBridge.applyMaterial(m);
   $('heva-chatgpt-response').value='';
   message('Revisión incorporada al material y al historial local de HEVA. Comprueba los hallazgos y guarda/exporta la versión según tu flujo habitual. La persistencia en Supabase debe verificarse por separado.');
  }catch(e){message('No se importó la revisión: '+e.message)}
 });
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
