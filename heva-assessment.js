(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.HEVAAssessment=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const types={vof:{label:'Verdadero o falso',max:30,field:'verdaderoFalso',prefix:'VF',points:2},pareados:{label:'Términos pareados',max:30,prefix:'PAR',points:1},comprension:{label:'Comprensión lectora',max:30,prefix:'LECT',points:3},ejercicios:{label:'Ejercicios de aplicación',max:30,field:'ejerciciosEvaluacion',prefix:'EJE',points:3},identificar:{label:'Identificar y justificar',max:30,field:'identificacion',prefix:'IDEN',points:2}};
const list=x=>Array.isArray(x)?x:[],text=x=>typeof x==='string'&&x.trim(),norm=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
function config(p={}){return Object.fromEntries(Object.keys(types).map(k=>[k,p.tipoMaterial==='EVALUACION'?(p.instrumentosEvaluacion?.[k]??0):0]));}
function validatePlan(p={}){const c=p.instrumentosEvaluacion;if(c==null)return [];if(typeof c!=='object'||Array.isArray(c))return ['Configuración de formatos de evaluación inválida.'];const errors=[];for(const [k,v]of Object.entries(c))if(!types[k]||!Number.isInteger(v)||v<0||v>types[k].max)errors.push('Cantidad inválida del formato '+k);return errors;}
function count(p){return Object.values(config(p)).reduce((a,n)=>a+n,0)}
function rubric(max){return Array.from({length:max+1},(_,puntaje)=>({puntaje,descripcion:'Desempeño específico para este nivel'}))}
function schema(p){const c=config(p),s={};if(c.vof)s.verdaderoFalso=Array.from({length:c.vof},(_,i)=>({numero:i+1,enunciado:'Afirmación precisa con una sola idea',respuesta:false,justificacion:'Por qué es verdadera o falsa',correccion:'Reformulación correcta de la afirmación falsa'}));if(c.pareados)s.terminosPareados={consigna:'Relaciona cada término con una opción. Hay una opción adicional.',terminos:Array.from({length:c.pareados},(_,i)=>({id:String(i+1),texto:'Término'})),opciones:Array.from({length:c.pareados+1},(_,i)=>({id:String.fromCharCode(65+i),texto:'Definición o ejemplo'})),clave:Array.from({length:c.pareados},(_,i)=>({terminoId:String(i+1),opcionId:String.fromCharCode(65+i),justificacion:'Explicación docente de la relación'}))};if(c.comprension)s.comprensionLectora={titulo:'Texto para analizar',texto:'Lectura íntegra y autosuficiente, original simulada o adaptación de una fuente disponible debidamente identificada',naturaleza:'SIMULADA',fuente:'Texto original didáctico; hechos ficticios',preguntas:Array.from({length:c.comprension},(_,i)=>({numero:i+1,enunciado:'Pregunta sobre el texto',respuestaEsperada:'Respuesta docente',criterioEvaluacion:'Criterio específico',rubrica:rubric(3)}))};for(const k of ['ejercicios','identificar'])if(c[k])s[types[k].field]=Array.from({length:c[k]},(_,i)=>({numero:i+1,estimulo:'Datos, situación, texto o elementos completos necesarios para responder',consigna:k==='ejercicios'?'Realiza la tarea aplicando el conocimiento, no describas solo el método':'Identifica el elemento solicitado y justifica con evidencia',respuestaEsperada:'Solución docente',criterioEvaluacion:'Criterio específico',rubrica:rubric(types[k].points)}));return s;}
function prompt(p){if(p.tipoMaterial!=='EVALUACION'||!count(p))return '';return '\nFORMATOS DE EVALUACIÓN SOLICITADOS: '+JSON.stringify(config(p))+'; cumple cantidades exactas además de alternativas, desarrollo y casos. Usa los campos JSON del esquema. V/F: afirmaciones de una sola idea, orden sin patrón; cuando haya 3 o más, al menos la mitad falsas. El estudiante marca y justifica o corrige; respuesta, justificación y corrección solo docentes. Pareados: términos únicos, opciones mezcladas con una adicional, relación inequívoca; clave solo docente, nunca imprimir parejas ya resueltas. Comprensión: entrega una lectura íntegra una sola vez, con fuente real recuperada o rótulo de simulación, y combina comprensión literal, inferencial y crítica según cantidad y OA. Ejercicios: pide HACER una tarea concreta con datos suficientes; no preguntes solamente qué método usar. Identificación: incluye el estímulo y exige identificar y justificar con evidencia, sin marcar la solución. Conserva preguntas independientes, distractores plausibles sin absolutos absurdos, y situaciones diferentes. No copies los casos ni reveles la respuesta de otro ítem. Cada tarea requiere trazabilidadEstrategia con referencia VF-N, PAR-N, LECT-N, EJE-N o IDEN-N. Usa rúbrica completa 0–3 para lectura y ejercicios, 0–2 para identificación. Puntajes: V/F 2, cada relación 1, lectura 3, ejercicio 3 e identificación 2. Nunca pongas soluciones ni criterios docentes en la lectura neutral.';}
function refs(m){return [...list(m.verdaderoFalso).map((_,i)=>'VF-'+(i+1)),...list(m.terminosPareados?.terminos).map((_,i)=>'PAR-'+(i+1)),...list(m.comprensionLectora?.preguntas).map((_,i)=>'LECT-'+(i+1)),...list(m.ejerciciosEvaluacion).map((_,i)=>'EJE-'+(i+1)),...list(m.identificacion).map((_,i)=>'IDEN-'+(i+1))]}
function validate(m,p){const errors=[],c=config(p);for(const [k,field]of [['vof','verdaderoFalso'],['ejercicios','ejerciciosEvaluacion'],['identificar','identificacion']])if(list(m[field]).length!==c[k])errors.push(types[k].label+': se solicitaron '+c[k]+' y llegaron '+list(m[field]).length);if(list(m.terminosPareados?.terminos).length!==c.pareados)errors.push('Términos pareados: cantidad distinta de la solicitada.');if(list(m.comprensionLectora?.preguntas).length!==c.comprension)errors.push('Comprensión lectora: cantidad distinta de la solicitada.');for(const [i,q]of list(m.verdaderoFalso).entries())if(!q||!text(q.enunciado)||typeof q.respuesta!=='boolean'||!text(q.justificacion)||(!q.respuesta&&!text(q.correccion)))errors.push('V/F '+(i+1)+' incompleto o sin clave booleana y corrección.');if(c.vof>=3&&list(m.verdaderoFalso).filter(q=>q?.respuesta===false).length<Math.ceil(c.vof/2))errors.push('V/F: se requiere al menos la mitad de afirmaciones falsas.');
 if(c.pareados){const t=m.terminosPareados||{},terms=list(t.terminos),options=list(t.opciones),keys=list(t.clave),ids=new Set(options.map(o=>o?.id));if(!text(t.consigna)||options.length!==c.pareados+1||keys.length!==c.pareados||ids.size!==options.length||new Set(terms.map(t=>t?.id)).size!==terms.length||new Set(terms.map(t=>norm(t?.texto))).size!==terms.length||new Set(options.map(t=>norm(t?.texto))).size!==options.length||terms.some(t=>!text(t?.id)||!text(t?.texto)||keys.filter(k=>k?.terminoId===t.id&&ids.has(k.opcionId)&&text(k.justificacion)).length!==1)||options.some(o=>!text(o?.id)||!text(o?.texto))||new Set(keys.map(k=>k?.opcionId)).size!==keys.length)errors.push('Términos pareados incompletos, ambiguos o con claves inválidas.');}
 if(c.comprension&&(!text(m.comprensionLectora?.titulo)||!text(m.comprensionLectora?.texto)||!['SIMULADA','ADAPTADA','DOCENTE'].includes(m.comprensionLectora?.naturaleza)||!text(m.comprensionLectora?.fuente)))errors.push('Comprensión lectora sin texto completo, procedencia o naturaleza identificada.');
 for(const [field,max]of [['ejerciciosEvaluacion',3],['identificacion',2],['lectura',3]])for(const [i,q]of (field==='lectura'?list(m.comprensionLectora?.preguntas):list(m[field])).entries()){if(!q||!text(field==='lectura'?q.enunciado:q.consigna)||(field!=='lectura'&&!text(q.estimulo))||!text(q.respuestaEsperada)||!text(q.criterioEvaluacion)||!Array.from({length:max+1},(_,n)=>n).every(n=>list(q.rubrica).some(r=>r?.puntaje===n&&text(r.descripcion))))errors.push(field+' '+(i+1)+' sin estímulo, consigna, solución o rúbrica completa.');}return errors;}
// Teacher weights are separate from the canonical rubric levels.
function points(q,base){return [1,2,3].includes(q?.puntajeDocente)?q.puntajeDocente:base}
function items(m){
 const groups=[
  ['preguntasAlternativas','ALT','Alternativa',1],['preguntasDesarrollo','DES','Desarrollo',3],
  ['casosEstudio','CASO','Caso',2],['verdaderoFalso','VF','Verdadero o falso',2],
  ['ejerciciosEvaluacion','EJE','Ejercicio',3],['identificacion','IDEN','Identificación',2],
  ['comprensionLectora.preguntas','LECT','Lectura',3],['terminosPareados.terminos','PAR','Relación',1]
 ];
 return groups.flatMap(([field,prefix,label,base])=>{
  const entries=field.split('.').reduce((source,key)=>source?.[key],m);
  return list(entries).map((q,i)=>({q,ref:prefix+'-'+(i+1),path:field+'.'+i,label:label+' '+(i+1),base,points:points(q,base)}));
 });
}
function scale(m){
 const saved=m.escalaNotasHEVA||{},total=totalScore(m);
 const valid=(value,min,max)=>typeof value==='number'&&Number.isFinite(value)&&value>=min&&value<=max;
 const exigencia=valid(saved.exigencia,1,99)&&Number.isInteger(saved.exigencia)?saved.exigencia:60;
 const minima=valid(saved.minima,1,3.9)?Math.round(saved.minima*10)/10:1;
 const cut=total*exigencia/100;
 const grade=score=>{
  if(!total||!valid(score,0,total))return null;
  const value=score<cut?minima+(4-minima)*score/cut:4+3*(score-cut)/(total-cut);
  const rounded=Math.round(value*10)/10;
  return score<cut?Math.min(3.9,rounded):rounded;
 };
 return {total,exigencia,minima,cut,grade};
}
const decimal=(value,digits=1)=>new Intl.NumberFormat('es-CL',{minimumFractionDigits:digits,maximumFractionDigits:digits}).format(value);
function specifications(m,traces=[]){
 const entries=items(m),total=entries.reduce((sum,item)=>sum+item.points,0);
 const traceByRef=new Map(traces.map(trace=>[trace.referencia,trace]));
 return entries.map(item=>{
  const q=item.q||{},trace=traceByRef.get(item.ref);
  return {...item,skill:q.habilidad||trace?.habilidad||'Por definir',
   criterion:q.criterioEvaluacion||trace?.criterio||q.justificacion||'Por definir',
   weight:decimal(100*item.points/total)+' %'};
 });
}
function gradingBlocks(m,teacher,traces){
 if(m.tipoMaterial!=='EVALUACION')return [];
 const s=scale(m);
 if(!s.total)return [];
 const summary={title:'Puntaje y exigencia',text:s.total+(s.total===1?' punto':' puntos')+' · Exigencia '+s.exigencia+' % · Aprobación desde '+decimal(s.cut,2)+' puntos (nota 4,0) · Escala '+decimal(s.minima)+' a 7,0'};
 if(!teacher)return [summary];
 const headers=['Ítem','Habilidad','Criterio de evaluación','Puntos','Peso'];
 const rows=specifications(m,traces).map(x=>[x.ref+' · '+x.label,x.skill,x.criterion,String(x.points),x.weight]);
 const referenceScores=[0,s.cut/2,s.cut,(s.cut+s.total)/2,s.total];
 const conversion={title:'Conversión de puntaje a nota · uso docente',
  text:referenceScores.map(score=>decimal(score,3)+' puntos → '+decimal(s.grade(score))).join(' · ')+'\nLa nota se interpola linealmente entre el mínimo, la aprobación y el máximo. El resultado se redondea a un decimal; bajo el corte, la nota máxima es 3,9.'};
 return [summary,{title:'Tabla de especificaciones · uso docente',kind:'assessment-specifications',
  headers,rows,text:rows.map(([item,skill,criterion,points,weight])=>item+' · '+points+' pt · '+weight+'\nHabilidad: '+skill+'\nCriterio: '+criterion).join('\n\n')},conversion];
}
function totalScore(m){return items(m).reduce((n,x)=>n+x.points,0)}
function rubricText(q,base){const weight=points(q,base);return list(q.rubrica).map(r=>(weight===base?r.puntaje+' puntos':'Nivel '+r.puntaje+'/'+base+' · '+(r.puntaje*weight)+'/'+base+' puntos')+': '+r.descripcion).join('\n')}
function score(m){return items(m).filter(x=>!/^Alternativa |^Desarrollo |^Caso /.test(x.label)).reduce((n,x)=>n+x.points,0)}
function blocks(m,teacher=false){const out=[],push=(title,text,path)=>out.push({title,text:String(text),...(path?{path}:{})});const answer=()=>push('Respuesta','____________________________________________________\n____________________________________________________');for(const [i,q]of list(m.verdaderoFalso).entries()){push('Verdadero o falso '+(i+1)+' · '+points(q,2)+' puntos',q.enunciado||'','verdaderoFalso.'+i+'.enunciado');push('Respuesta V/F '+(i+1),'V ____ F ____ · Justifica o corrige: __________________________________');}const t=m.terminosPareados;if(list(t?.terminos).length){push('Términos pareados · '+t.terminos.reduce((n,q)=>n+points(q,1),0)+' puntos',t.consigna);push('Columna A · términos',t.terminos.map(q=>q.id+'. '+q.texto+' ('+points(q,1)+' puntos)  Respuesta: ____').join('\n'));push('Columna B · opciones',list(t.opciones).map(q=>q.id+') '+q.texto).join('\n'));}const r=m.comprensionLectora;if(list(r?.preguntas).length){push('Lectura · '+r.titulo,r.texto,'comprensionLectora.texto');push('Procedencia de la lectura',(r.naturaleza==='SIMULADA'?'TEXTO DIDÁCTICO SIMULADO · ':'')+(r.fuente||''));r.preguntas.forEach((q,i)=>{push('Comprensión lectora '+(i+1)+' · '+points(q,3)+' puntos',q.enunciado,'comprensionLectora.preguntas.'+i+'.enunciado');answer()});}for(const [field,name,points]of [['ejerciciosEvaluacion','Ejercicio de aplicación',3],['identificacion','Identificar y justificar',2]])list(m[field]).forEach((q,i)=>{push(name+' '+(i+1)+' · '+( [1,2,3].includes(q.puntajeDocente)?q.puntajeDocente:points)+' puntos',q.estimulo+'\n'+q.consigna);answer()});if(teacher){push('PAUTA DOCENTE · NUEVOS FORMATOS','No incluir esta sección en el ejemplar del estudiante.');list(m.verdaderoFalso).forEach((q,i)=>push('Clave V/F '+(i+1),(q.respuesta?'Verdadero':'Falso')+' · '+q.justificacion+(q.respuesta?'':'\nCorrección: '+q.correccion)));if(t)push('Clave de términos pareados',list(t.clave).map(k=>k.terminoId+' → '+k.opcionId+' · '+k.justificacion).join('\n'));for(const [field,name]of [['lectura','Lectura'],['ejerciciosEvaluacion','Ejercicio'],['identificacion','Identificar']])(field==='lectura'?list(r?.preguntas):list(m[field])).forEach((q,i)=>push('Pauta '+name+' '+(i+1),q.respuestaEsperada+'\n'+q.criterioEvaluacion+'\n'+rubricText(q,field==='identificacion'?2:3)));}return out;}
function shuffleMatching(m,random=Math.random){const t=m.terminosPareados;if(!t||!Array.isArray(t.opciones)||!Array.isArray(t.clave))return m;const options=t.opciones.map(q=>({...q}));for(let i=options.length-1;i>0;i--){const j=Math.max(0,Math.min(i,Math.floor(random()*(i+1))));[options[i],options[j]]=[options[j],options[i]];}const ids=new Map(options.map((q,i)=>[q.id,String.fromCharCode(65+i)]));m.terminosPareados={...t,opciones:options.map(q=>({...q,id:ids.get(q.id)})),clave:t.clave.map(k=>({...k,opcionId:ids.get(k.opcionId)||k.opcionId}))};return m;}
// Forma B conserva los ítems y mueve solo las opciones independientes de su posición.
function forms(m, remapJustification){
 if(m?.tipoMaterial!=='EVALUACION'||typeof remapJustification!=='function')return null;
 const letters=['A','B','C','D'];
 const shifted=Object.fromEntries(letters.map((letter,index)=>[letter,letters[(index+1)%letters.length]]));
 const alternativeItems=list(m.preguntasAlternativas);
 const a=JSON.parse(JSON.stringify({...m,titulo:'Forma A · '+m.titulo}));
 const b=JSON.parse(JSON.stringify({...m,titulo:'Forma B · '+m.titulo}));
 let changed=0;
 for(const q of list(b.preguntasAlternativas)){
  const options=list(q?.alternativas);
  if(options.length!==4||options.map(x=>x?.letra).sort().join('')!=='ABCD'||!options.every(x=>text(x.texto))||new Set(options.map(x=>norm(x.texto))).size!==4||!letters.includes(q.claveCorrecta))continue;
  const visible=[q.enunciado,...options.map(x=>x.texto)].join(' ');
  if(/\b(?:(?:todas?|ninguna?|ambas?)\s+(?:las\s+)?(?:anteriores|siguientes|opciones|alternativas)|(?:alternativa|opci[oó]n|letra|respuesta|inciso)\s+[ABCD]|(?:primera|segunda|tercera|cuarta|[úu]ltima|anterior|siguiente)\s+(?:opci[oó]n|alternativa)|(?:opci[oó]n|alternativa)\s+(?:primera|segunda|tercera|cuarta|[úu]ltima|anterior|siguiente)|[ABCD]\s*(?:y|o|\/)\s*[ABCD])\b/i.test(visible)||/\b[ABCD][).:]/.test(visible))continue;
  const justification=remapJustification(q.justificacion,shifted);
  if(justification===null)continue;
  q.alternativas=options.map(x=>({...x,letra:shifted[x.letra]})).sort((x,y)=>letters.indexOf(x.letra)-letters.indexOf(y.letra));
  q.claveCorrecta=shifted[q.claveCorrecta];
  q.justificacion=justification;
  changed++;
 }
 if(!changed)return null;
 // Las formas son ejemplares de exportación. La revisión registrada sigue vinculada al original.
 delete b.revisionIA;
 delete b.aprobacionDocente;
 delete b.aprobacionPedagogica;
 return {a,b,changed,retained:alternativeItems.length-changed};
}
// Reuse independently generated assessments and keep each form's own answers.
function compatibleForms(a,b){
 if(a?.tipoMaterial!=='EVALUACION'||b?.tipoMaterial!=='EVALUACION')return false;
 const identity=['asignatura','nivel','marcoCurricular','objetivoAprendizaje'];
 if(identity.some(key=>!norm(a[key])||norm(a[key])!==norm(b[key])))return false;
 if(a.duracionMinutos!==b.duracionMinutos)return false;
 const first=items(a),second=items(b);
 if(!first.length||first.length!==second.length)return false;
 const question=({q})=>norm(q?.enunciado||q?.preguntaReflexion||q?.consigna||q?.texto);
 const originals=new Set(first.map(question));
 if(first.some((x,i)=>x.label!==second[i].label||x.points!==second[i].points||!question(x))||
    second.some(x=>!question(x)||originals.has(question(x))))return false;
 return true;
}
function pairForms(a,b){
 if(!compatibleForms(a,b))return null;
 const label=(m,form)=>{
  const copy=JSON.parse(JSON.stringify(m));
  copy.titulo='Forma '+form+' · '+m.titulo;
  delete copy.revisionIA;
  delete copy.aprobacionDocente;
  delete copy.aprobacionPedagogica;
  return copy;
 };
 return {a:label(a,'A'),b:label(b,'B'),changed:items(b).length,retained:0};
}
return {types,config,count,validatePlan,schema,prompt,refs,validate,score,points,items,totalScore,scale,decimal,specifications,gradingBlocks,rubricText,blocks,shuffleMatching,forms,compatibleForms,pairForms};
});
