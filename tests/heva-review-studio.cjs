'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const code=fs.readFileSync(path.join(root,'heva-review-studio.js'),'utf8');
const page=fs.readFileSync(path.join(root,'index.html'),'utf8');
function fixture(fails=false,secondHasError=false,secondPartial=false){
 const nodes=new Map(),handlers=new Map();
 class Node {
  constructor(id=''){this.id=id;this.className='';this.hidden=false;this.disabled=false;this.textContent='';this.children=[];this.classList={add(){},remove(){}};if(id)nodes.set(id,this)}
  set innerHTML(value){const re=/id="([^"]+)"/g;let m;while((m=re.exec(value)))if(!nodes.has(m[1]))new Node(m[1])}
  appendChild(el){this.children.push(el);if(el.id)nodes.set(el.id,el);return el}
  append(...items){for(const item of items)this.appendChild(item)}
  insertBefore(el,before){this.appendChild(el);}
  replaceChildren(...items){this.children=items}
  insertAdjacentElement(_,el){this.appendChild(el)}
  addEventListener(name,fn){handlers.set(this.id+':'+name,fn)}
  setAttribute(){}
  querySelector(){return nodes.get('toolbar')}
 }
 for(const id of ['head','main','nav','toolbar','btn-generar','barra-calidad','heva-result-edit'])new Node(id);
 const document={head:nodes.get('head'),readyState:'complete',getElementById:id=>nodes.get(id)||null,createElement:()=>new Node(),querySelector:q=>q==='main'?nodes.get('main'):q.startsWith('nav')?nodes.get('nav'):null};
 const orig={titulo:'Guía EPJA',tipoMaterial:'GUIA',versionPedagogica:3,asignatura:'Estudios Sociales',nivel:'III NB',objetivoAprendizaje:'Analizar fuentes',autoriaIA:{proveedor:'groq'},introduccionLectura:'Texto original',preguntasAlternativas:[],preguntasDesarrollo:[],casosEstudio:[],planGeneracion:{tipoMaterial:'GUIA',asignatura:'Estudios Sociales',nivel:'III NB',objetivoAprendizaje:'Analizar fuentes'}};
 let active=orig;const calls=[];
 const window={cambiarHerramienta(){},HEVAReviewBridge:{getMaterial:()=>active,applyMaterial:m=>{active=m}},generarMaterialReal:async()=>{active={...orig,titulo:'Nuevo material'}}};
 const localStorage={values:new Map(),getItem(k){return this.values.get(k)||null},setItem(k,v){this.values.set(k,v)}};
 const fetch=async(path,opt)=>{const body=JSON.parse(opt.body);calls.push({path,action:body.accion});const failed=fails===true||fails===calls.length;
  const payload=failed?{error:'Segundo proveedor no disponible'}:body.accion==='corregir'?{exito:true,material:{...orig,introduccionLectura:'Texto corregido'}}:{exito:true,revision:{estado:'con_observaciones',proveedor:'gemini',hallazgos:calls.length===1?[{tipo:'error_comprobado',descripcion:'Contraste fallido'}]:(secondHasError?[{tipo:'error_comprobado',descripcion:'El error persiste'}]:[]),criterios:[],integridadInforme:secondPartial&&calls.length===3?'parcial':'completo'}};
  return {ok:!failed,status:failed?503:200,json:async()=>payload};
 };
 vm.runInNewContext(code,{document,window,localStorage,fetch,AbortController,Blob,URL,setTimeout,console});
 return {window,orig,calls,nodes,handlers,getActive:()=>active,setActive:m=>{active=m}};
}
test('HEVA Review conserva la fuente única y no reimplementa el catálogo curricular',()=>{
 assert.match(page,/heva-review-studio\.js\?v=/);
 assert.match(page,/window\.HEVAReviewBridge/);
 assert.doesNotMatch(code,/catalogo-publicado\.json|SUPABASE_SERVICE_ROLE_KEY|OPENAI_API_KEY/);
 assert.doesNotMatch(code,/fetch\(['"]\/api\/generate/);
});
test('ciclo revisar-corregir-verificar conserva el original y requiere aplicar explícitamente',async()=>{
 const f=fixture();
 await f.window.HEVAReviewStudio.reviewExisting();
 const j=f.window.HEVAReviewStudio.getJob();
 assert.deepEqual(f.calls.map(x=>x.action),['revisar','corregir','revisar']);
 assert.equal(j.phase,'verificado');
 assert.equal(j.original.introduccionLectura,'Texto original');
 assert.equal(j.corrected.introduccionLectura,'Texto corregido');
 assert.equal(f.getActive().introduccionLectura,'Texto original');
});
test('con fallo de proveedor se conserva el material sin inventar correcciones',async()=>{
 const f=fixture(true);
 await f.window.HEVAReviewStudio.reviewExisting();
 const j=f.window.HEVAReviewStudio.getJob();
 assert.equal(j.original.introduccionLectura,'Texto original');
 assert.equal(j.corrected,null);
 assert.match(j.incident,/pendiente/i);
});

test('no existe generación duplicada y se reutiliza la revisión de la misma versión',async()=>{
 const f=fixture();
 assert.equal(f.window.HEVAReviewStudio.generateReview,undefined);
 assert.deepEqual(f.calls,[]);
 await f.window.HEVAReviewStudio.reviewExisting();
 await f.window.HEVAReviewStudio.reviewExisting();
 assert.deepEqual(f.calls.map(x=>x.action),['revisar','corregir','revisar']);
});


test('una corrección no queda aplicable si la segunda revisión mantiene errores comprobados',async()=>{
 const f=fixture(false,true);
 await f.window.HEVAReviewStudio.reviewExisting();
 const j=f.window.HEVAReviewStudio.getJob();
 assert.equal(j.phase,'requiere_revision');
 assert.equal(f.nodes.get('heva-review-apply').disabled,true);
 assert.equal(f.getActive().introduccionLectura,'Texto original');
});

test('la corrección requiere una huella de segunda revisión completa y vigente',async()=>{
 const f=fixture();
 await f.window.HEVAReviewStudio.reviewExisting();
 const j=f.window.HEVAReviewStudio.getJob();
 assert.equal(j.phase,'verificado');
 assert.equal(f.nodes.get('heva-review-apply').disabled,false);
 j.corrected.introduccionLectura='Edición posterior a la segunda revisión';
 assert.equal(f.nodes.get('heva-review-apply').disabled,false,'el botón solo se actualiza al intentar aplicar');
 f.handlers.get('heva-review-apply:click')();
 assert.equal(f.getActive().introduccionLectura,'Texto original');
 assert.match(f.nodes.get('heva-review-status').textContent,/no tiene una segunda revisión vigente/i);
});

test('los expedientes históricos sin huella de verificación no habilitan correcciones',async()=>{
 const f=fixture();
 await f.window.HEVAReviewStudio.reviewExisting();
 const j=f.window.HEVAReviewStudio.getJob();
 delete j.verifiedKey;
 f.window.HEVAReviewStudio.reviewExisting();
 assert.equal(f.nodes.get('heva-review-apply').disabled,true);
});


test('una segunda revisión parcial bloquea la aplicación aunque no liste errores',async()=>{
 const f=fixture(false,false,true);
 await f.window.HEVAReviewStudio.reviewExisting();
 const j=f.window.HEVAReviewStudio.getJob();
 assert.equal(j.phase,'requiere_revision');
 assert.equal(j.second.integridadInforme,'parcial');
 assert.equal(f.nodes.get('heva-review-apply').disabled,true);
 assert.equal(f.getActive().introduccionLectura,'Texto original');
});

test('si falla la segunda revisión, la corrección queda pendiente y no se aplica',async()=>{
 const f=fixture(3);
 await f.window.HEVAReviewStudio.reviewExisting();
 const j=f.window.HEVAReviewStudio.getJob();
 assert.equal(j.phase,'corregido');
 assert.ok(j.corrected);
 assert.match(j.incident,/Segunda revisión pendiente/i);
 assert.equal(f.nodes.get('heva-review-apply').disabled,true);
 assert.equal(f.getActive().introduccionLectura,'Texto original');
});

test('se puede restaurar el original aunque la corrección esté bloqueada',async()=>{
 const f=fixture(false,true);
 await f.window.HEVAReviewStudio.reviewExisting();
 assert.equal(f.nodes.get('heva-review-restore').disabled,false);
 f.handlers.get('heva-review-restore:click')();
 assert.equal(f.getActive().introduccionLectura,'Texto original');
 assert.match(f.nodes.get('heva-review-status').textContent,/Versión original aplicada/i);
});

test('un material activo distinto del expediente no permite sobrescribirlo',async()=>{
 const f=fixture();
 await f.window.HEVAReviewStudio.reviewExisting();
 f.setActive({...f.orig,introduccionLectura:'Material nuevo ajeno al expediente'});
 f.handlers.get('heva-review-apply:click')();
 assert.equal(f.getActive().introduccionLectura,'Material nuevo ajeno al expediente');
 assert.match(f.nodes.get('heva-review-status').textContent,/material actual cambió/i);
});
