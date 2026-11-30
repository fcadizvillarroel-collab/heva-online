(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.HEVA=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
function marco(s){return /2024|bases|182/.test(norm(s))?'BASES_CURRICULARES_2024':'DECRETO_257_2009'}
function subject(s){let n=norm(s);if(/historia|estudios sociales/.test(n))return 'sociales';if(/matemat/.test(n))return 'matematica';if(/lenguaje|lengua castellana|lengua y literatura/.test(n))return 'lenguaje';if(/ingles/.test(n))return 'ingles';if(/convivencia social/.test(n))return 'convivencia social';if(/tecnolog(?:ia|ias) de la informacion|\btic\b/.test(n))return 'tecnologias de la informacion';return n}
function matches(o,f){let stage=norm(o.etapa||o.curriculo_staging?.etapa||''),key=norm(o.clave_interna),basic=stage.includes('basica')||key.includes('|bas|'),medium=stage.includes('media')||key.includes('|med|');let n=norm(o.nivel),lev=f.nivel||'',requested={'III_BASICO':'3','I_MEDIO_TP':'1','II_MEDIO_TP':'2','III_MEDIO_TP':'3'}[lev];let levelOk=!lev||(lev==='III_BASICO'?basic&&n==='3':medium&&(n==='unico'||n.split(/\D+/).includes(requested)));return (!f.marco||marco(o.marco)===marco(f.marco))&&(!f.asignatura||subject(o.asignatura)===subject(f.asignatura))&&levelOk}
function catalog(rows,f={}){let seen=new Set;return rows.filter(o=>{const k=(o.clave_interna||o.id)+'|'+(o.texto_literal||o.texto);if(seen.has(k))return false;seen.add(k);return matches(o,f)}).sort((a,b)=>(a.clave_interna||'').localeCompare(b.clave_interna||'', 'es',{numeric:true}))}
function normalizeChoice(q){
 if(!q||typeof q!=='object')return q;
 const out={...q},letters=['A','B','C','D'];
 let a=out.alternativas??out.opciones??out.respuestas;
 if(a&&typeof a==='object'&&!Array.isArray(a)&&letters.every(k=>a[k]!=null))a=letters.map(letra=>({letra,texto:a[letra]}));
 if(Array.isArray(a)&&a.length===4){
  a=a.map((v,i)=>{
   if(typeof v==='string')return{letra:letters[i],texto:v.replace(/^\s*[A-D][).:]\s*/i,'').trim()};
   if(!v||typeof v!=='object')return v;
   const raw=String(v.letra??v.opcion??v.id??'').trim().toUpperCase().replace(/[).:\s]/g,'');
   const value=v.texto??v.contenido??v.descripcion??v.valor??v.text??v.label;
   return {...v,letra:letters.includes(raw)?raw:(!raw?letters[i]:raw),texto:typeof value==='string'?value.replace(/^\s*[A-D][).:]\s*/i,'').trim():value};
  });
 }
 out.alternativas=a;
 const raw=String(out.claveCorrecta??out.respuestaCorrecta??out.respuesta_correcta??out.correcta??out.correctAnswer??out.correct_option??out.clave??'').trim().toUpperCase();
 const match=raw.match(/^(?:OPCI[ÓO]N\s*|ALTERNATIVA\s*|LETRA\s*)?([ABCD])(?:[).:]|$)/);
 if(match)out.claveCorrecta=match[1];
 else if(/^\s*[0-3]\s*$/.test(raw)&&a?.length===4)out.claveCorrecta=letters[Number(raw)];
 return out;
}
function material(raw={},meta={}){const m={...raw,...meta};m.titulo=String(m.titulo||'Material sin título');for(let k of ['preguntasAlternativas','preguntasDesarrollo','casosEstudio','diapositivas','listaCotejoTP','glosario','actividadesGuiadas','planClase','procedimientoTaller','trazabilidadEstrategia','recursos','apoyosAcceso'])if(!Array.isArray(m[k]))m[k]=[];m.introduccionLectura=String(m.introduccionLectura||'');m.preguntasAlternativas=m.preguntasAlternativas.map(normalizeChoice);return m}
function validate(m,counts={}){let issues=[];for(let [field,count]of [['preguntasAlternativas',counts.cantAlternativas],['preguntasDesarrollo',counts.cantDesarrollo],['casosEstudio',counts.cantCasos]]){if(Number.isInteger(count)&&m[field].length!==count)issues.push(`${field}: se solicitaron ${count} y llegaron ${m[field].length}`)}m.preguntasAlternativas.forEach((p,i)=>{if(!Array.isArray(p.alternativas)||p.alternativas.length!==4||new Set(p.alternativas.map(a=>a.letra)).size!==4||!p.alternativas.every(a=>a&&['A','B','C','D'].includes(a.letra)&&typeof a.texto==='string'&&a.texto.trim())||!p.alternativas.some(a=>a.letra===p.claveCorrecta))issues.push(`Alternativas o clave inválidas en pregunta ${i+1}`);else{const normalizados=p.alternativas.map(a=>String(a.texto).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim().replace(/[.!?]+$/,''));if(new Set(normalizados).size!==4)issues.push(`Alternativas repetidas en pregunta ${i+1}`)}});m.preguntasDesarrollo.forEach((p,i)=>{if(!p.enunciado||!p.criterioEvaluacion)issues.push(`Desarrollo ${i+1} sin pregunta o criterio`)});m.casosEstudio.forEach((p,i)=>{if(!p.contextoReal||!p.preguntaReflexion)issues.push(`Caso ${i+1} incompleto`)});if(m.tipoMaterial==='PRESENTACION'&&!m.diapositivas.length)issues.push('Presentación sin diapositivas');return issues}
function distribution(m){let counts={A:0,B:0,C:0,D:0};m.preguntasAlternativas.forEach(p=>{if(p.claveCorrecta in counts)counts[p.claveCorrecta]++});let a=Object.values(counts);return{counts,balanced:Math.max(...a)-Math.min(...a)<=1}}
// Redistribuye posiciones de las claves sin cambiar enunciados, textos de opciones
// ni la explicación. No reordena si la justificación referencia letras explícitas.
function balanceChoices(input){
 const m=material(input),questions=m.preguntasAlternativas;
 if(questions.length<4)return {...m,equilibrioClaves:{aplicadas:0,omitidas:0}};
 const result={...m,preguntasAlternativas:questions.map(q=>({...q,alternativas:Array.isArray(q.alternativas)?q.alternativas.map(x=>({...x})):q.alternativas}))};
 const totals={A:0,B:0,C:0,D:0};let applied=0,skipped=0;
 const fixed=q=>/\b(?:alternativa|opci[oó]n|letra|respuesta)\s*(?:correcta\s*(?:es|:)?\s*)?[ABCD]\b/i.test(String(q.justificacion||''));
 for(const q of result.preguntasAlternativas){
  if(!Array.isArray(q.alternativas)||q.alternativas.length!==4||!['A','B','C','D'].includes(q.claveCorrecta)||fixed(q)){
   if(totals[q.claveCorrecta]!=null)totals[q.claveCorrecta]++;skipped++;continue;
  }
  const original=q.claveCorrecta,answer=q.alternativas.find(a=>a.letra===original);
  if(!answer){skipped++;totals[original]++;continue;}
  const target=['A','B','C','D'].sort((a,b)=>totals[a]-totals[b]||'ABCD'.indexOf(a)-'ABCD'.indexOf(b))[0];
  if(original!==target){
   const other=q.alternativas.find(a=>a.letra===target);
   if(!other){skipped++;totals[original]++;continue;}
   answer.letra=target;other.letra=original;q.alternativas.sort((a,b)=>'ABCD'.indexOf(a.letra)-'ABCD'.indexOf(b.letra));q.claveCorrecta=target;applied++;
  }
  totals[q.claveCorrecta]++;
 }
 return {...result,equilibrioClaves:{aplicadas:applied,omitidas:skipped,conteo:totals}};
}
function contentBlocks(m,teacher=false){
 // Reconocer guías pedagógicas importadas del Laboratorio aunque todavía
 // no traigan versionPedagogica=3. El exportador anterior omitía glosarios,
 // ejemplos y prácticas de estos materiales sin notificarlo.
 const fields=[Boolean(m.ejemploGuiado?.situacion&&m.ejemploGuiado?.pasos?.length),
   Boolean(m.actividadAutonoma?.consigna),
   Boolean(Array.isArray(m.actividadesGuiadas)&&m.actividadesGuiadas.length),
   Boolean(Array.isArray(m.glosario)&&m.glosario.length),
   Boolean(m.cierreReflexivo)];
 const pedagogicalImport=['GUIA','ACCESIBLE','TALLER'].includes(String(m.tipoMaterial||'').toUpperCase())&&
   fields.filter(Boolean).length>=2;
 if(m.versionPedagogica===3||pedagogicalImport){const p=typeof module==='object'&&module.exports?require('./heva-pedagogy.js'):globalThis.HEVAPedagogy;if(p)return p.blocks(m,teacher)}let out=[{title:m.titulo,text:[m.nivel,m.asignatura,m.temaEspecifico].filter(Boolean).join(' · ')},{title:'Objetivo curricular',text:m.objetivoAprendizaje||'Sin objetivo vinculado'},{title:'Lectura',text:m.introduccionLectura}];m.diapositivas.forEach(s=>out.push({title:s.titulo||'Diapositiva',text:Array.isArray(s.contenido)?s.contenido.join('\n'):s.contenido||''}));m.casosEstudio.forEach((c,i)=>out.push({title:`Situación ${i+1}: ${c.titulo||''}`,text:(c.contextoReal||'')+'\n'+(c.preguntaReflexion||'')}));m.preguntasAlternativas.forEach((p,i)=>out.push({title:`Pregunta ${i+1}`,text:(p.enunciado||'')+'\n'+(p.alternativas||[]).map(a=>`${a.letra}) ${a.texto}`).join('\n')}));m.preguntasDesarrollo.forEach((p,i)=>out.push({title:`Desarrollo ${i+1}`,text:p.enunciado+'\nRespuesta: ____________________________________________________'}));if(m.ticketSalida)out.push({title:'Ticket de salida',text:Object.values(m.ticketSalida).join('\n')});if(m.listaCotejoTP.length)out.push({title:'Lista de cotejo',text:m.listaCotejoTP.map(x=>x.criterio+': '+x.indicador).join('\n')});if(m.ajustes)out.push({title:'Ajustes de acceso',text:m.ajustes});if(teacher){out.push({title:'PAUTA DOCENTE · USO EXCLUSIVO',text:m.preguntasAlternativas.map((p,i)=>`${i+1}. ${p.claveCorrecta} · ${p.justificacion||''}`).join('\n')});m.preguntasDesarrollo.forEach((p,i)=>out.push({title:`Criterio desarrollo ${i+1}`,text:p.criterioEvaluacion||''}))}return out.filter(b=>b.text)}
function blocks(m,teacher=false){
 const out=contentBlocks(m,teacher);
 if(m.tipoMaterial!=='EVALUACION')return out;
 const node=typeof module==='object'&&module.exports;
 const assessment=node?require('./heva-assessment.js'):globalThis.HEVAAssessment;
 const pedagogy=node?require('./heva-pedagogy.js'):globalThis.HEVAPedagogy;
 const [summary,...teacherBlocks]=assessment?.gradingBlocks(m,teacher,pedagogy?.readTaskTraces(m))||[];
 if(summary){
  const application=out.find(block=>block.title==='Datos de aplicación');
  if(application)application.text=summary.text+'\n'+application.text;
  else out.splice(2,0,summary);
 }
 out.push(...teacherBlocks);
 return out;
}
return {norm,marco,subject,matches,catalog,material,validate,distribution,balanceChoices,blocks};});
