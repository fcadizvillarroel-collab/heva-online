# HEVA Model Lab — gobierno de datos y evaluación

**Estado:** diseño preparatorio; no se han recopilado datos ni iniciado entrenamiento.

## Principios de admisión

1. Solo materiales creados o corregidos por docentes, o fuentes con derechos explícitos compatibles.
2. No incorporar trabajos identificables de estudiantes, datos personales, expedientes, diagnósticos ni información sensible.
3. Cada ejemplo conserva OA literal, marco curricular, nivel, asignatura, tipo de producto, fuente, hash y licencia.
4. Un docente debe aprobar el ejemplo para entrenamiento; la IA no se autoetiqueta como aprobada.
5. Los ejemplos de prueba se mantienen fuera del entrenamiento y se separan por documento/fuente, no por fragmentos del mismo documento.
6. Registrar correcciones y desacuerdos; no convertir preferencias estilísticas individuales en reglas universales.

## Flujo de datos

`captura autorizada → anonimización → revisión de derechos → revisión docente → validación de esquema → deduplicación por hash → partición → evaluación`

El esquema `config/model-lab-example.schema.json` impone privacidad sin datos personales de estudiantes, derechos declarados y revisión docente. El validador `lib/model-lab-governance.cjs` verifica elegibilidad, huella SHA-256 del contenido, autorización de entrenamiento, evidencia de las ocho dimensiones y fugas entre particiones. El contrato de recompensa `config/heva-model-lab-reward.v1.json` define dimensiones y barreras críticas; permanece inactivo hasta una validación pedagógica y jurídica.

## SFT

Usar ejemplos aprobados que muestren entradas, restricciones y salidas de calidad. Mantener variedad por asignatura, nivel, marco, tipo de material y necesidades de acceso. Documentar licencia, modelo/proveedor participante y versión del estándar. Evitar duplicados y fugas entre train/validation/test.

## RL

No iniciar RL con simples puntuaciones de satisfacción o heurísticas de texto. Usar la rúbrica versionada como señal auxiliar, validar acuerdo interevaluador y mantener barreras críticas. Los hallazgos heurísticos deben corroborarse antes de penalizar. La recompensa no puede aprobar un material.

## MOPD

Recoger salidas y críticas de varios docentes/modelos independientes. Preservar desacuerdos y evidencias; no promediar discrepancias curriculares o factuales sin resolución. Un docente adjudica conflictos. Destilar solo respuestas verificadas y con derechos de uso compatibles.

## Evaluación ciega

Comparar el modelo base y el candidato con el mismo conjunto de encargos. Ocultar el proveedor a los evaluadores. Medir errores críticos corroborados, exactitud curricular, validez de evaluación, pertinencia EPJA, DUA, trazabilidad, consistencia documental, tiempo hasta material utilizable y coste por material aceptado por docente.

## Condiciones para activar entrenamiento

- Aprobación institucional y revisión de derechos/privacidad.
- Volumen y diversidad suficientes.
- Esquema y dataset versionados.
- Conjunto test reservado.
- Línea base reproducible con Gemini/Groq.
- Umbrales de no regresión y procedimiento de rollback.
- Autorización explícita para cualquier infraestructura o gasto.
