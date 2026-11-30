'use strict';
/*
 * Puente de estrategias internacionales verificadas en páginas institucionales.
 * No reemplaza el OA EPJA chileno ni afirma haber leído libros/PDF completos.
 * Una ficha en un portal no es evidencia documental de una página de libro.
 */
const publicSources=Object.freeze([
 {id:'SEP_MX_REGISTROS_2022',pais:'México',organismo:'SEP México · Secretaría de Educación Pública · Aprende en Casa',
  titulo:'Cómo me hables, nos comunicamos',
  url:'https://aprendeencasa.sep.gob.mx/secundaria/como-me-hables-nos-comunicamos/',
  tipo:'secuencia didáctica pública; página HTML inspeccionada, no libro de texto',
  localizador:'Énfasis',extracto:'lenguaje formal e informal en función de la situación comunicativa',
  aporte:'Comparación de grados de formalidad según destinatario, situación y propósito; tarjetas de diálogo y producción oral.'},
 {id:'EDUCAR_AR_REGISTROS_2011',pais:'Argentina',organismo:'Educ.ar · Secretaría de Educación',
  titulo:'Tipos de registros',
  url:'https://www.educ.ar/recursos/14911/tipos-de-registros',
  tipo:'ficha descriptiva pública de una secuencia didáctica; actividad completa no inspeccionada',
  localizador:'Descripción de la secuencia',extracto:'puede ser condicionado por el interlocutor y el contexto',
  aporte:'Reconocimiento del registro en relación con interlocutor y contexto; adecuación comunicativa.'},
 {id:'EDUCAR_AR_FORMAL_2011',pais:'Argentina',organismo:'Educ.ar · Secretaría de Educación',
  titulo:'El registro formal o informal',
  url:'https://www.educ.ar/recursos/15238/el-registro-formal-o-informal/fullscreen',
  tipo:'ficha descriptiva pública; contenido interactivo completo no inspeccionado',
  aporte:'Análisis y adaptación de textos para adecuar el mensaje al destinatario.'}
]);
function norm(v){return String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();}
const additionalSources=Object.freeze([
 {id:'SEP_MX_GRECIA_ROMA',pais:'México',organismo:'SEP México · Aprende en Casa',titulo:'Herencias de Grecia y Roma',
  url:'https://aprendeencasa.sep.gob.mx/primaria/herencias-de-grecia-y-roma/',
  tipo:'secuencia didáctica pública; fragmentos de la página consultados',
  aporte:'Ejemplo de simultaneidad entre los primeros Juegos Olímpicos y la fecha tradicional de fundación de Roma. Úsalo para comparar ritmos de desarrollo, evitando presentar la República romana como copia directa de Atenas.',
  subject:/historia|estudios sociales|geografia/,topic:/(?=.*\bgrecia\b)(?=.*\broma(?:na|nos)?\b)/},
 {id:'INTEF_ES_POLITICA_GRECIA_ROMA',pais:'España',organismo:'INTEF',titulo:'Los sistemas políticos en Grecia y Roma',
  url:'https://descargas.intef.es/recursos_educativos/RED_ES/03_Eso/3/S_3_034_2025_0631/los_sistemas_polticos_en_grecia_y_roma.html',
  tipo:'secuencia didáctica pública; secciones políticas de la página consultadas',
  aporte:'Contrasta instituciones de la democracia ateniense y de la República romana. Distingue Atenas de otras polis y las etapas de la historia romana.',
  subject:/historia|estudios sociales|geografia/,topic:/(?=.*\bgrecia\b)(?=.*\broma(?:na|nos)?\b)/},

 {id:'SEP_MX_PORCENTAJES',pais:'México',organismo:'SEP México · Aprende en Casa',titulo:'Cálculo del tanto por ciento en situaciones de compra y venta II',
  url:'https://aprendeencasa.sep.gob.mx/primaria/calculo-del-tanto-por-ciento-en-situaciones-de-compra-y-venta-ii-2/',
  tipo:'secuencia didáctica pública; ejemplo y tabla consultados',
  aporte:'Modela un descuento con una tabla de referentes porcentuales. Distingue el precio inicial, el monto descontado y el precio final. Usa datos originales en pesos chilenos.',
  subject:/matematic|consumo/,topic:/porcentaje|tanto por ciento|descuent/},
 {id:'EDUCAR_AR_ECOSISTEMAS',pais:'Argentina',organismo:'Educ.ar · Secretaría de Educación',titulo:'Los ecosistemas',
  url:'https://www.educ.ar/recursos/93265/los-ecosistemas',
  tipo:'recurso público; introducción consultada',
  aporte:'Distingue factores bióticos y abióticos y representa relaciones de energía entre productores, consumidores y descomponedores con un ejemplo local verificable.',
  subject:/ciencias|biologia/,topic:/ecosistema|cadena (?:tr[oó]fica|alimenticia)|red(?:es)? trofica/},
 {id:'INTEF_ES_INGLES_MENU',pais:'España',organismo:'INTEF · CEDEC',titulo:'At the restaurant | A cookbook | English in my daily life',
  url:'https://descargas.intef.es/cedec/proyectoedia/ingles/contenidos/cookbook/at_the_restaurant.html',
  tipo:'secuencia pública; secciones de pedido y práctica oral consultadas',
  aporte:'Usa un menú breve y una interacción entre cliente y persona que atiende para practicar would like. Crea un guion original imprimible, con precios y opciones suficientes.',
  subject:/ingles|english/,topic:/restaurante?|restaurant|ordering food|pedir comida|would like|menu/},
 {id:'INTEF_ES_INDUSTRIAL',pais:'España',organismo:'INTEF',titulo:'Revolución Industrial y sus consecuencias',url:'https://descargas.intef.es/recursos_educativos/RED_ES/03_Eso/2/S_2_029_2025_0568/secuencia_competencial.html',tipo:'índice y secuencia HTML inspeccionados; no libro de texto',aporte:'Comparar paisajes antes y después de la industrialización, analizar causas y cambios laborales y preparar una exposición final.',subject:/historia|social/,topic:/industriali|revolucion industrial/}
]);
function additional(plan){const s=norm(plan.asignatura),t=norm([plan.temaEspecifico,plan.objetivoAprendizaje].join(' '));return additionalSources.filter(x=>x.subject.test(s)&&x.topic.test(t)).map(({subject,topic,...x})=>x);}
function languageApplicable(plan={}){
 const s=norm(plan.asignatura),topic=norm([plan.temaEspecifico,plan.objetivoAprendizaje].join(' '));
 return /lenguaje|lengua|comunicacion|literatura/.test(s)&&
  /registro(?:s)?(?:\s+de\s+habla|\s+formal|\s+informal)?|formal(?:idad)?\s+e\s+informal|formal\s+(?:o|y)\s+informal/.test(topic);
}
const formative={
 mexico:{id:'SEP_MX_EVIDENCIAS',pais:'México',organismo:'SEP · Dirección General de Educación Superior para el Magisterio',titulo:'La evaluación de los estudiantes en los planes y programas de estudio de la reforma curricular',
  url:'https://dgesum.sep.gob.mx/storage/recursos/documentos_orientadores/hx7ikrrU1H-orientaciones_para_la_evaluacion_de_los_estudiantes.pdf',
  tipo:'orientaciones para formación docente; apartados sobre evidencias y evaluación formativa',
  aporte:'Distinguir evidencia de conocimiento, producto y desempeño. Elegir una evidencia observable ajustada a la tarea.'},
 espana:{id:'INTEF_ES_DUA_FORMATIVA',pais:'España',organismo:'INTEF · Aula en Abierto',titulo:'Propuestas pedagógicas para la implementación del DUA: Evaluación Formativa',
  url:'https://formacion.intef.es/aulaenabierto/mod/book/view.php?chapterid=12732&id=8449',
  tipo:'formación docente pública; apartado sobre evaluación formativa',
  aporte:'Hacer explícitos el propósito y los criterios de logro, y dar retroalimentación para que la persona pueda avanzar.'},
 argentina:{id:'EDUCAR_AR_SEGUIMIENTO',pais:'Argentina',organismo:'Educ.ar · Secretaría de Educación',titulo:'El seguimiento a estudiantes: estrategias y herramientas para navegar escenarios combinados',
  url:'https://www.educ.ar/recursos/157230/el-seguimiento-a-estudiantes-estrategias-y-herramientas-para',
  tipo:'artículo pedagógico público; apartados de evaluación formativa y rúbricas',
  aporte:'Usar retroalimentación para ajustar la actividad y ofrecer una pauta breve de autoevaluación, adaptable a papel.'}
};
const formatMethods={
 GUIA:{sources:['espana','argentina'],action:'Después de una práctica nueva, incluye una comprobación breve que permita detectar y corregir un error mediante un criterio explícito.'},
 ACCESIBLE:{sources:['espana','argentina'],action:'Expresa el criterio de logro en lenguaje directo y ofrece una vía oral o escrita equivalente cuando el OA lo permita. Incluye un apoyo autocontenido sin conexión.'},
 EVALUACION:{sources:['mexico','espana'],action:'Define la evidencia esperada y criterios observables en la pauta docente. Mantén las soluciones fuera del ejemplar del estudiante.'},
 TALLER:{sources:['mexico','argentina'],action:'Relaciona el producto del taller con un desempeño observable y un criterio concreto de comprobación que se pueda aplicar con los recursos disponibles.'},
 PLANIFICACION:{sources:['argentina','mexico'],action:'Indica cómo recoger evidencia durante la clase y qué ajuste docente aplicar si aparece una dificultad, con tiempos y recursos realistas.'},
 PRESENTACION:{sources:['espana','mexico'],action:'Presenta un criterio de logro concreto y deja juntos los datos, la consigna y el producto de una práctica. Usa material utilizable sin conexión.'}
};
function applicable(plan={}){return references(plan).length>0;}
function references(plan={}){
 const topical=[...(languageApplicable(plan)?publicSources:[]),...additional(plan)];
 if(topical.length)return topical.map(x=>({...x,alcance:'tematico',estado:'referencia metodológica pública; no equivale a verificación de un texto escolar'}));
 const format=Object.hasOwn(formatMethods,plan.tipoMaterial)?formatMethods[plan.tipoMaterial]:null;
 return (format?.sources||[]).map(key=>({...formative[key],alcance:'metodologico',estado:'apoyo al diseño por formato; no es evidencia factual de la asignatura'}));
}
function compactPrompt(plan={}){
 const refs=references(plan);
 if(!refs.length)return '';
 const guidance=Object.hasOwn(formatMethods,plan.tipoMaterial)?formatMethods[plan.tipoMaterial].action:'';
 return 'Adaptación de referencias complementarias para el OA literal EPJA: '+refs.map(r=>r.organismo+' — '+r.aporte).join(' ')+
 ' '+guidance+' Usa una aportación concreta para mejorar la tarea. Conserva el OA chileno, el contexto adulto y la versión sin conexión. No atribuyas hechos disciplinares a referencias metodológicas ni inventes citas.';
}
function prompt(plan={}){
 if(!applicable(plan))return '';
 if(!languageApplicable(plan))return '\n'+compactPrompt(plan)+'\n';
 const kind=plan.tipoMaterial;
 const guide=['GUIA','ACCESIBLE','TALLER','PRESENTACION'].includes(kind);
 const planning=kind==='PLANIFICACION';
 const evaluation=kind==='EVALUACION';
 const paths=publicSources.map(x=>x.organismo+' · '+x.titulo+' ('+x.url+')').join('; ');
 return '\nREFERENCIAS DIDÁCTICAS COMPLEMENTARIAS VERIFICADAS (no son OA chilenos ni se reprodujeron libros): '+paths+
 '\nMINEDUC CHILE: El objetivo seleccionado del catálogo EPJA y los fragmentos documentales efectivamente recuperados prevalecen sobre cualquier enfoque extranjero. No sustituyas el currículo EPJA por tercero de secundaria, fases mexicanas ni cursos argentinos.\n'+
 'ADAPTACIÓN ORIGINAL A EPJA CHILE: El registro formal e informal depende de quién habla, a quién, para qué, en qué contexto y con qué efecto. No enseñes que "informal" es siempre incorrecto. En ejemplos modelados utiliza situaciones chilenas adultas diversas: solicitud a una organización, diálogo entre compañeros, exposición comunitaria y coordinación laboral. Evita repetir siempre entrevistas de trabajo, correos al jefe y tutor académico. Usa español natural de Chile, sin importar mexicanismos o argentinismos de los recursos originales.\n'+
 (guide?'SECUENCIA SUGERIDA: presenta dos mensajes ORIGINALES completos con el mismo propósito y destinatarios diferentes; explícalos en una comparación de dos columnas y justifica las diferencias. Ofrece una tarjeta de situación nueva con los cuatro datos (hablante, destinatario, propósito, contexto) y modelo oral de 30 a 60 segundos que el docente puede leer en voz alta. Luego pide adaptar otro mensaje y producir una intervención breve sin grabación. En PPT alterna comparación visual real, diálogo en dos columnas, ejemplo comentado, error explicado y aplicación independiente; usa textos legibles, no infografías genéricas. La guía deberá contener los ejemplos y estímulos completos, no promesas de archivos anexos.\n':'')+
 (planning?'PLANIFICACIÓN: reserva tiempo para una comparación modelada, análisis de tarjetas y una intervención oral observable. Los recursos que se seleccionen (textos, noticias, imágenes, mapas) deben tener una forma de acceso real: texto íntegro o descripción textual/identificación expresa de material propio. Si no existe un mapa relevante al OA, no fuerces mapas ni fotos. Sin necesidad de celulares o grabaciones personales.\n':'')+
 (evaluation?'EVALUACIÓN: formula estímulos y criterios neutrales, sin modelos que anticipen las respuestas. Para un OA de expresión oral solicita una breve intervención oral y criterios observables (adecuación, fluidez, claridad, coherencia), con evaluación presencial sin grabaciones. Diferencia actividades por destinatario y propósito, no repitas el mismo correo o frase en distintos ítems.\n':'')+
 'PROVENIENCIA: los portales mexicanos y argentinos inspiran decisiones metodológicas originales, NO validan cada dato del material ni autorizan a citar páginas de libros no recuperadas. La autoría y ejemplos deben ser originales y adecuados a personas adultas.\n';
}
module.exports={publicSources,applicable,references,prompt,compactPrompt};
