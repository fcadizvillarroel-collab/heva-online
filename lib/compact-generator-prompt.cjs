'use strict';
const International=require('./international-didactic-bridge.cjs');
// Size-limited fallback for *simple* teacher requests only.
// The selected EPJA objective, counts and JSON contract are never truncated.
function build(plan={},Pedagogy,options={}){
 if(!Pedagogy||typeof Pedagogy.schema!=='function')return null;
 const unsupported=plan.modoReferencia&&plan.modoReferencia!=='NINGUNA'||
  (plan.textoReferencia&&plan.textoReferencia.trim())||
  (Array.isArray(plan.documentosBase)&&plan.documentosBase.length>0)||
  plan.disenoPedagogico||plan.planIntegrado||plan.planificacionClase||plan.plantillaVisual||plan.recursosDidacticosHEVA||
  plan.usarTextosEscolares===true||plan.usarNoticias===true||plan.noticiaDidacticaModo==='SOLICITADA'||
  options.estrategiasLaboratorioActivas===true;
 if(unsupported||!['GUIA','EVALUACION','TALLER','ACCESIBLE'].includes(plan.tipoMaterial))return null;
 const oa=String(plan.objetivoAprendizaje||'').trim(),tema=String(plan.temaEspecifico||'').trim(),notes=String(plan.instruccionesDocente||'').trim();
 const cantidades=[plan.cantAlternativas,plan.cantDesarrollo,plan.cantCasos];
 if(oa.length<12||oa.length>1500||tema.length>350||notes.length>800||
    cantidades.some(x=>!Number.isInteger(x)||x<0||x>8)||cantidades.reduce((a,b)=>a+b,0)>10)return null;
 const schema=JSON.stringify(Pedagogy.schema(plan.tipoMaterial,plan));
 if(schema.length>10500)return null;
 const strategy=Pedagogy.strategy(plan.estrategiaDidactica);
 const prompt=[
 'Eres un docente experto en EPJA Chile. Devuelve SOLO un objeto JSON válido que cumpla TODOS los campos del esquema. No copies los valores de ejemplo; escribe contenido real, claro y variado para adultos.',
 'Asignatura: '+plan.asignatura+'. Nivel: '+plan.nivel+'. Marco: '+plan.marcoCurricular+'.',
 'OA literal obligatorio: '+oa,
 'Tema exclusivo: '+tema+'. No inventes códigos de OA ni introduzcas unidades ajenas.',
 'Material: '+plan.tipoMaterial+'. Estrategia obligatoria: '+strategy.id+'.',
 International.compactPrompt(plan),
 'Cada pregunta de análisis incluye o señala el estímulo íntegro dentro del material. Pide inferencias justificables con ese estímulo. Conserva claves, respuestas modelo y justificaciones en sus campos de pauta docente.',
 ...(['GUIA','ACCESIBLE'].includes(plan.tipoMaterial)?['Define términos esenciales con lenguaje claro antes de la práctica. Usa instrucciones breves en secuencia y datos visuales también disponibles en texto.']:[]),
 'Contrato obligatorio: '+Pedagogy.contract(plan.tipoMaterial).rule,
 'Ejecución de estrategia: '+(plan.tipoMaterial==='EVALUACION'?strategy.test:strategy.guide),
 'Cada caso incluye el estímulo completo y una pregunta abierta. Si quieres cuatro opciones, usa preguntasAlternativas. Evita descripciones de plantilla y no aludas a un mapa o anexo si no está incluido. Cuando baste una descripción geográfica, incluye ubicaciones concretas y pregunta a partir de ese texto.',
 ...(plan.tipoMaterial==='PRESENTACION'?['En cada diapositiva usa 45–65 palabras como orientación. En una actividad reúne datos imprescindibles, consigna y producto en la misma diapositiva. Usa ejemplos nuevos en cada práctica. Para comparar Grecia y Roma, proporciona dos párrafos breves encabezados Grecia: y Roma: en la misma diapositiva.']:[]),
 'Cantidades exactas: casosEstudio='+plan.cantCasos+'; preguntasAlternativas='+plan.cantAlternativas+'; preguntasDesarrollo='+plan.cantDesarrollo+'. Usa [] si son cero.',
 'Para cada alternativa escribe A,B,C,D con textos distintos y un único acierto justificado SOLO en la pauta. Los casos contienen todos sus datos y son rotulados SIMULADA.',
 'Para cada tarea real completa trazabilidadEstrategia con CASO-#, ALT-#, DES-#, GUIADA-1, AUTONOMA según existan. No inventes trazas ni tareas adicionales.',
 plan.tipoMaterial==='EVALUACION'?'No incluyas ejemplos resueltos ni apoyos que anticipen respuestas.':'Desarrolla una explicación disciplinar antes de la práctica, un ejemplo distinto y resuelto con comprobación, tarea guiada, aplicación autónoma y apoyo de lectura según contrato.',
 'En evaluaciones usa distractores basados en errores conceptuales reales, de extensión y registro similares; evita pistas por concordancia, absolutos y repetición de la clave. Cada caso evalúa una situación diferente. En materiales de enseñanza, explica conceptos con ejemplos y contraejemplos, desarrolla pasos con sus resultados y ofrece práctica de transferencia distinta; no repitas el ejemplo resuelto como ejercicio. En accesibilidad, verbaliza los datos imprescindibles de cualquier recurso visual y separa instrucciones por pasos.',
 'Evita afirmar citas, estadísticas, leyes vigentes o fuentes no suministradas. Los ejemplos con cantidades son FICTICIOS. Sin teléfonos ni internet; respuesta oral o escrita cuando corresponda.',
 'Apoyos inclusivos: '+(Array.isArray(plan.apoyosInclusivos)?plan.apoyosInclusivos.join(', '):'lectura guiada')+'.',
 'Ticket de salida: '+(plan.incluirTicketSalida===true?'incluir':'según contrato del tipo de material')+'.',
 ...(notes?['Indicaciones del docente: '+notes]:[]),
 'ESQUEMA JSON OBLIGATORIO (todas las cadenas son marcadores a sustituir): '+schema
 ].join('\n');
 return prompt.length<=15500?prompt:null;
}
module.exports={build};
