'use strict';

const VERSION = 2;
const STAGES = [
  { id: 'contexto_diagnostico', name: 'Contextualización y diagnóstico', purpose: 'Precisar OA, habilidades, saberes previos, contexto, barreras y evidencia final.' },
  { id: 'activacion_problematizacion', name: 'Activación y problematización', purpose: 'Conectar el propósito con una pregunta, caso o problema significativo.' },
  { id: 'construccion_modelamiento', name: 'Construcción y modelamiento', purpose: 'Explicar conceptos y mostrar el razonamiento o procedimiento paso a paso.' },
  { id: 'comprension_elaboracion', name: 'Comprensión y elaboración', purpose: 'Comprobar interpretación, relaciones, explicación e inferencia antes de aumentar la dificultad.' },
  { id: 'practica_guiada', name: 'Práctica guiada', purpose: 'Ofrecer tareas progresivas, andamiajes y retiro gradual de apoyos.' },
  { id: 'aplicacion_transferencia', name: 'Aplicación y transferencia', purpose: 'Resolver situaciones nuevas y contextualizadas con autonomía creciente.' },
  { id: 'reflexion_metacognicion', name: 'Reflexión y metacognición', purpose: 'Justificar decisiones, detectar errores y revisar estrategias.' },
  { id: 'evaluacion_evidencia', name: 'Evaluación y demostración', purpose: 'Recoger evidencia válida y criterios coherentes con el objetivo.' },
  { id: 'retroalimentacion_mejora', name: 'Retroalimentación y mejora', purpose: 'Identificar brechas, retroalimentar y definir reenseñanza o profundización.' }
];
const CONTROLS = [
  'alineacion_curricular', 'rigor_disciplinar', 'progresion_cognitiva',
  'accesibilidad_pertinencia', 'coherencia_evaluativa', 'calidad_documental_tecnica'
];
const TYPE_RULES = {
  GUIA: 'Enseña: activación, explicación, vocabulario, ejemplo modelado, comprensión, práctica guiada, aplicación autónoma, reflexión y cierre formativo. No la conviertas en una prueba sumativa.',
  ACCESIBLE: 'Mantén el objetivo y el rigor; mejora acceso con segmentación, vocabulario explicado, apoyos graduales y consignas directas. No infantilices ni inventes diagnósticos.',
  TALLER: 'Organiza una tarea o procedimiento con demostración, práctica segura, criterios observables, aplicación y reflexión sobre el proceso.',
  EVALUACION: 'No enseñes ni entregues pistas que resuelvan los ítems. Diseña primero la relación objetivo-habilidad-desempeño-evidencia-instrumento-criterio-puntaje. Si el objetivo exige oralidad o desempeño práctico, recoge esa evidencia directamente con rúbrica observable; las respuestas escritas no la sustituyen.',
  PRESENTACION: 'Secuencia visual breve y progresiva: propósito, activación, explicación, modelamiento, interacción, aplicación, síntesis y notas docentes. No conviertas diapositivas en páginas de texto.',
  PLANIFICACION: 'Distribuye inicio, desarrollo y cierre con tiempos, acciones docentes y estudiantiles, evidencia, recursos, apoyos y alternativas ante dificultades.'
};
function build(plan = {}) {
  const type = String(plan.tipoMaterial || 'GUIA').toUpperCase();
  const stages = STAGES.map((stage, index) => ({
    ...stage,
    estado: 'planificada',
    evidenciaEsperada: index === 0 ? 'Ficha de contexto y trazabilidad del objetivo.' :
      index === 7 ? (type === 'EVALUACION' ? 'Instrumento, matriz de especificaciones y criterios.' : 'Evidencia formativa vinculada al objetivo.') :
      index === 8 ? 'Retroalimentación y acción de continuidad.' : 'Evidencia de aprendizaje pertinente al propósito.'
  }));
  return {
    version: VERSION,
    nombre: 'Workflow HEVA 2.0',
    ciclo: 'adaptativo_no_lineal',
    tipoMaterial: type,
    objetivoAprendizaje: String(plan.objetivoAprendizaje || ''),
    asignatura: String(plan.asignatura || ''),
    nivel: String(plan.nivel || ''),
    etapas: stages,
    controlesTransversales: CONTROLS.map(id => ({ id, estado: 'pendiente_de_validacion' })),
    adaptacionTipoMaterial: TYPE_RULES[type] || TYPE_RULES.GUIA,
    reglas: [
      'La evaluación retroalimenta y puede devolver el proceso a una etapa anterior.',
      'No forzar las nueve etapas como títulos visibles en todos los productos.',
      'No confundir generado, validado automáticamente, revisado por IA y aprobado por docente.',
      'La aprobación pedagógica final corresponde al docente.'
    ],
    aprobacionDocente: { estado: 'pendiente', responsable: null, fecha: null }
  };
}
function prompt(workflow) {
  const w = workflow || build();
  const stages = w.etapas.map((s, i) => (i + 1) + '. ' + s.name + ': ' + s.purpose).join('\n');
  return [
    '\nWORKFLOW PEDAGÓGICO HEVA 2.0 — REGLA TRANSVERSAL OBLIGATORIA',
    'Planifica y desarrolla el material siguiendo este ciclo adaptativo; no basta con nombrar etapas: cada etapa aplicable debe verse en decisiones, actividades o evidencias reales.',
    stages,
    'CONTROLES TRANSVERSALES: alineación curricular; rigor disciplinar; progresión cognitiva; accesibilidad y pertinencia; coherencia evaluativa; calidad documental y técnica.',
    'ADAPTACIÓN PARA ESTE PRODUCTO (' + w.tipoMaterial + '): ' + w.adaptacionTipoMaterial,
    'Conserva literalmente el OA proporcionado. Vincula las actividades y evidencias con sus habilidades. No inventes códigos curriculares, fuentes ni datos.',
    'Distingue enseñanza de evaluación: una prueba debe medir desempeño independiente; una guía debe enseñar y apoyar la práctica.',
    'Si el objetivo declara una habilidad oral, práctica o colaborativa, recoge evidencia directa de ese desempeño y usa criterios observables; no la sustituyas silenciosamente por respuestas escritas.',
    'Usa situaciones adultas pertinentes, lenguaje claro sin infantilizar, ejemplos distintos de las tareas autónomas y andamiaje que disminuye gradualmente.',
    'La secuencia es adaptable: no fuerces apartados innecesarios ni repitas actividades. La evaluación y la retroalimentación pueden activar reenseñanza o nueva práctica.',
    'No declares que el material está aprobado. Deja la validación y aprobación final al docente.'
  ].join('\n');
}
function attach(material, workflow) {
  const base = workflow || build(material?.planGeneracion || material || {});
  return {
    ...base,
    etapas: base.etapas.map(stage => ({ ...stage, estado: 'planificada' })),
    controlesTransversales: base.controlesTransversales.map(control => ({ ...control, estado: 'pendiente_de_validacion' })),
    estadoGlobal: 'pendiente_de_validacion',
    aprobacionDocente: { estado: 'pendiente', responsable: null, fecha: null },
    nota: 'Este registro describe el diseño previsto. No certifica que cada etapa o control se haya cumplido; requiere validación del material y revisión docente.'
  };
}
module.exports = { VERSION, STAGES, CONTROLS, TYPE_RULES, build, prompt, attach };
