# HEVA Reasoning Engine — diseño e implementación gradual

**Estado:** experimental en la rama `feat/standard-maestro-compartido`.  
**Prioridad:** calidad pedagógica y curricular.  
**No implica:** entrenamiento de un modelo fundacional, implementación local de Mamba/LatentMoE/MTP/NVFP4 ni aprobación automática.

## 1. Decisión de arquitectura

HEVA conserva la aplicación estática, Vercel Functions, `api/_providers.cjs`, Gemini como proveedor prioritario y Groq como respaldo. El motor nuevo es una capa de orquestación determinista que clasifica la tarea, asigna un presupuesto de razonamiento y selecciona roles expertos dentro del prompt. No crea llamadas adicionales a modelos ni cambia el proveedor efectivo.

La política de proveedor de pago continúa desactivada salvo `ALLOW_PAID_AI=true`. El catálogo curricular y Supabase quedan fuera de este cambio.

## 2. Seis roles expertos

- Curricular: OA literal, marco y trazabilidad.
- Disciplinar: exactitud conceptual, hechos, procedimientos y vocabulario.
- Pedagógico: progresión, modelamiento, práctica y transferencia.
- Accesibilidad: apoyos DUA sin infantilización ni reducción del objetivo.
- Evaluación: validez, distractores, claves, rúbricas y recuperación.
- Adversarial: ambigüedades, contradicciones, redundancias y casos límite.

Son roles de razonamiento coordinados en una solicitud; no se presentan falsamente como seis modelos independientes. La revisión independiente que ya existe sigue siendo una etapa separada cuando la procedencia lo permite.

## 3. Presupuesto de razonamiento

`auto` calcula complejidad a partir del tipo de material, diseño pedagógico, integración, fuentes, apoyos y volumen de evaluación. El usuario/cliente también puede solicitar `basic`, `standard`, `high` o `deep`. La política no eleva cuotas ni garantiza que el proveedor obedezca exactamente una profundidad interna. Para los modelos Groq GPT-OSS se pasa el parámetro documentado `reasoning_effort` (low/medium/high); para Gemini, en esta integración, el nivel se expresa mediante instrucciones y metadatos, sin inventar un parámetro de pensamiento no verificado.

## 4. Capacidades de inferencia avanzada

| Tecnología | Estado en HEVA | Requisito de activación |
|---|---|---|
| Mamba-Attention / MoE | No implementada localmente | Endpoint de modelo que documente arquitectura y condiciones de servicio. |
| LatentMoE | No implementada localmente | Modelo que publique explícitamente esta arquitectura. |
| MTP | No implementada localmente | Modelo + motor de inferencia con decodificación especulativa nativa. |
| NVFP4 | No implementada | Pesos y runtime compatibles, hardware NVIDIA y benchmark. |
| SFT | Preparación pendiente | Datos licenciados/anonimizados, particiones y evaluación independiente. |
| RL | No iniciado | Señales de recompensa calibradas y supervisión humana. |
| MOPD | No iniciado | Salidas de varios docentes/modelos, análisis de desacuerdos y evaluación de estudiante. |

No inferir soporte a partir del nombre comercial, ni reportar latencia/precisión sin mediciones comparables.

## 5. Ruta integral

### Fase A — Orquestación (esta entrega)
- Módulo puro `lib/ai-orchestrator.cjs`.
- Presupuestos y selección de expertos por tipo de material.
- Integración en el prompt del generador y metadatos de procedencia.
- Pruebas unitarias deterministas.

### Fase B — Adaptadores y capacidades verificadas
- Contrato neutral de proveedor: generación, revisión, límites, ventana de contexto, herramientas, razonamiento y capacidades de inferencia.
- Cada capacidad tendrá estado `verified`, `unsupported` o `unknown`, fuente documental, fecha de verificación y versión del modelo.
- No activar rutas avanzadas si la capacidad está `unknown`.
- Benchmarks ciegos con los mismos encargos EPJA.

### Fase C — HEVA Model Lab
- Curar ejemplos docentes: guías, evaluaciones, presentaciones y planificaciones.
- Registrar OA, nivel, asignatura, tipo de material, revisión humana, errores y correcciones.
- Excluir datos personales de estudiantes y material sin derechos de uso claros.
- Separar entrenamiento, validación y prueba por documento/fuente para evitar contaminación.
- Crear un conjunto adversarial con ambigüedad, distractores, puntajes, transferencia y DUA.

### Fase D — SFT
- Preparar ejemplos de entrada/salida aprobados por docentes.
- Versionar dataset, licencias, hashes, transformaciones y exclusiones.
- Entrenar un modelo pequeño externo solo cuando el volumen y la calidad de datos lo justifiquen.
- Comparar contra Gemini/Groq con métricas y revisión ciega.

### Fase E — RL y MOPD
- RL solo con rúbricas validadas y recompensa compuesta: exactitud curricular, disciplina, validez, DUA, trazabilidad y consistencia.
- No optimizar únicamente por longitud, fluidez o aceptación del usuario.
- MOPD: varios modelos/profesores generan respuestas y críticas; resolver desacuerdos con revisión humana; destilar solo ejemplos consistentes y verificables.
- Mantener un conjunto de evaluación no usado en entrenamiento.

### Fase F — Inferencia avanzada
- Evaluar Nemotron u otro modelo compatible como motor externo.
- Comparar coste por material válido, latencia p50/p95, tasa de JSON válido, hallazgos críticos, correcciones y evaluación docente.
- Solo después considerar Mamba/LatentMoE/MTP/NVFP4 según soporte real.
- Mantener Gemini/Groq como fallback mientras no se demuestre una mejora sostenida.

## 6. Criterios de aceptación

1. Sin cambios en los 407 OA ni en Supabase.
2. Gemini/Groq conservan la ruta de proveedor actual.
3. OpenAI sigue desactivado por defecto.
4. Presupuesto auto y explícito deterministas y cubiertos por pruebas.
5. Roles expertos cambian según el tipo de material.
6. Los metadatos no declaran que un modelo tiene capacidades no verificadas.
7. Ninguna salida se considera aprobada automáticamente.
8. CI y pruebas reales deben ejecutarse antes de integrar.
9. Preview requiere recorrido manual y evaluación de materiales EPJA.
10. Merge y despliegue requieren autorización explícita.

## 7. Métricas para decidir calidad

- Porcentaje de materiales sin errores críticos corroborados.
- Exactitud de OA y trazabilidad documental.
- Validez de claves, distractores, rúbricas y puntajes.
- Acuerdo entre revisores y tasa de falsos positivos.
- Evaluación ciega docente de utilidad y pertinencia EPJA.
- Tiempo hasta material utilizable, no solo tokens por segundo.
- Coste por material que supera control humano.
- Incidencias de accesibilidad y consistencia de exportación.
