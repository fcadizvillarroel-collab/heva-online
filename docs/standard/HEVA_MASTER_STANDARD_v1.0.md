# HEVA Master Standard v1.0
## Estándar pedagógico común para ChatGPT, Google AI Studio y HEVA

**Estado:** propuesta versionada para revisión.  
**Fuente normativa interna:** este documento y `config/heva-quality-standard.v1.json`.  
**Ámbito:** diseño, generación, revisión, corrección y exportación de materiales educativos EPJA.  
**No constituye:** aprobación automática de materiales, sustitución del juicio docente ni modificación del catálogo curricular.

## 1. Principio de coordinación

Los tres entornos deben aplicar los mismos criterios y vocabulario, pero tienen responsabilidades diferentes:

- **ChatGPT:** diseño pedagógico, análisis, auditoría externa y apoyo a decisiones docentes.
- **Google AI Studio:** configuración y evaluación de instrucciones/modelos; sus prompts deben mantenerse alineados con este estándar.
- **HEVA:** ejecución operativa, validaciones automáticas, registro de versiones, correcciones seguras y exportación.

La fuente de verdad es el estándar versionado en el repositorio. Ningún entorno debe crear criterios incompatibles o cambiar silenciosamente el estándar.

## 2. Contexto de referencia

Escuela Héctor Valenzuela CEA, Villarrica; Educación de Personas Jóvenes y Adultas, incluyendo contexto de encierro. Los materiales deben reconocer trayectorias, edades, experiencias y niveles de lectoescritura diversos. Mantener lenguaje adulto, respetuoso y no infantilizante. Accesibilidad no significa eliminar rigor ni rebajar injustificadamente el aprendizaje esperado.

Los marcos y objetivos curriculares deben proceder de fuentes oficiales o de datos explícitamente entregados. No inventar códigos, OA, citas ni atribuciones. El catálogo curricular existente (407 OA publicados según registro del proyecto) se considera de solo lectura para este alcance.

## 3. Las 13 dimensiones comunes

Cada dimensión tiene un identificador estable en JSON. Los adaptadores pueden cambiar la forma de presentar el control, pero no su significado.

1. **alineacion_curricular:** objetivo literal, marco, conocimientos, habilidades, desempeños, actividades y evidencias alineados; no inventar OA ni códigos.
2. **rigor_disciplinar:** exactitud conceptual, terminología, procedimientos, hechos, ejemplos y distinción entre hechos e interpretaciones.
3. **progresion_cognitiva:** progresión razonable desde activación y comprensión hacia análisis, aplicación, transferencia y autonomía.
4. **pertinencia_epja_andragogia:** reconocimiento de experiencia adulta, contextos laborales/cotidianos/comunitarios y lenguaje respetuoso.
5. **accesibilidad_dua:** instrucciones claras, apoyos graduados y opciones de acceso/expresión equivalentes sin desvirtuar el objetivo.
6. **estrategia_didactica:** propósito visible de cada actividad, modelamiento, práctica guiada, retirada gradual de apoyos y aplicación.
7. **evaluacion_validez:** evidencia observable congruente con el objetivo; criterios, rúbricas, puntajes y niveles válidos y consistentes.
8. **transferencia_aprendizaje:** aplicación en contexto nuevo cuando corresponda; no basta copiar el ejemplo.
9. **retroalimentacion_recuperacion:** retroalimentación accionable, identificación del tipo de error, práctica adicional y oportunidad de recuperación.
10. **consistencia_componentes:** concordancia entre guía, planificación, presentación, preguntas, claves, pauta, rúbrica, puntajes y anexos.
11. **fuentes_trazabilidad:** fuentes reales y pertinentes, citas comprobables, procedencia y límites de verificación explícitos.
12. **calidad_documental_exportacion:** estructura, legibilidad, paginación, tablas, espacios de respuesta, accesibilidad e inspección de archivos exportados.
13. **revision_adversarial:** búsqueda deliberada de ambigüedad, redundancia, errores, sesgos, saltos de dificultad, tiempos irreales y fallas de evaluación.

## 4. Estados de control

Los estados deben ser explícitos y no intercambiables:

- `conforme`: comprobación realizada y respaldada por evidencia identificable.
- `corregido`: hallazgo detectado y corrección aplicada; requiere volver a comprobar.
- `requiere_revision_docente`: necesita juicio o decisión profesional.
- `pendiente_verificacion`: falta ejecutar una comprobación concreta.
- `no_verificable`: no hay evidencia suficiente.
- `desactualizada_por_edicion`: cambió el contenido después de la revisión.

No convertir ausencia de hallazgos en aprobación. No declarar “100 % de calidad” ni “aprobado” sin una escala y evidencia definidas. Una heurística puede advertir, pero no debe declarar error factual sin corroboración.

## 5. Severidad de hallazgos

- **critico:** impide utilizar el material con seguridad o cumplir el objetivo.
- **alto:** afecta alineación, exactitud, validez o comprensión esencial.
- **medio:** afecta progresión, accesibilidad, estrategia o coherencia.
- **bajo:** mejora editorial, formato o consistencia menor.

Todo hallazgo debe incluir: identificador, dimensión, ubicación precisa, evidencia, descripción, consecuencia, severidad, corrección sugerida, estado y comprobación posterior.

Para el estado propio de un hallazgo se usan `pendiente_verificacion`, `requiere_revision_docente`, `corroborado` o `descartado`. El origen debe distinguir `heuristic` de `corroborated`. Estos estados no sustituyen los seis estados de control de cada dimensión. Una alerta heurística no puede marcarse como corroborada sin evidencia adicional.

## 6. Flujo común

1. Interpretar solicitud, producto, audiencia, restricciones y archivos.
2. Extraer objetivo y marco sin alterarlos.
3. Descomponer el objetivo en conocimientos, habilidades y desempeños.
4. Construir matriz objetivo → actividad → evidencia → instrumento → criterio.
5. Diseñar secuencia y apoyos.
6. Generar el material completo.
7. Ejecutar validaciones deterministas y heurísticas.
8. Ejecutar revisión disciplinar/documental cuando corresponda.
9. Corregir solo problemas seguros y sustentados.
10. Volver a ejecutar controles afectados.
11. Exportar y comprobar los archivos reales.
12. Entregar material, anexos, informe y limitaciones.
13. Registrar versión, huella y autoría de los cambios.

## 7. Reglas de corrección

- Preservar el objetivo y las restricciones del docente.
- No modificar OA oficiales, catálogo, permisos, políticas, secretos ni cuotas como parte de una corrección pedagógica.
- No reescribir una respuesta del estudiante como si fuera la consigna.
- No corregir automáticamente cuestiones que dependan de interpretación curricular o disciplinar incierta.
- Si se modifica contenido, invalidar la revisión anterior y repetir los controles afectados.
- Conservar original y registrar diferencias cuando la aplicación soporte versionado.

## 8. Requisitos por tipo de producto

### Guía
Identificación, objetivo, propósito, activación, explicación, modelamiento, comprensión, práctica guiada, aplicación, reflexión, síntesis, autoevaluación y anexo docente según pertinencia.

### Evaluación
Matriz de especificaciones, instrucciones, cobertura del objetivo, ítems variados, puntajes, pauta, criterios para respuestas abiertas y rúbrica cuando corresponda. La evidencia debe corresponder a la naturaleza del objetivo (oral, escrita, práctica, procedimental, argumentativa).

### Presentación
Secuencia narrativa, una idea central por diapositiva, texto legible, ejemplos, participación, síntesis y diseño apto para proyección. Evitar párrafos extensos.

### Planificación
Objetivo, contenidos, habilidades, actividades, tiempos, recursos, evidencias, evaluación, retroalimentación y apoyos.

## 9. Diferenciación y DUA

Mantener el mismo aprendizaje esperado y variar los apoyos: modelo explícito, pistas, organizadores, vocabulario, ensayo, opciones equivalentes de respuesta y profundización. Los apoyos no deben entregar directamente la solución ni eliminar el desempeño que se pretende evaluar.

## 10. Control de consistencia

Comprobar al menos:
- OA ↔ actividad ↔ evidencia.
- Consigna ↔ respuesta esperada ↔ pauta.
- Criterio ↔ descriptor ↔ puntaje.
- Duración declarada ↔ volumen real de tareas.
- Versión editable ↔ exportación.
- Fuente citada ↔ afirmación que respalda.

## 11. Auditoría adversarial

Preguntar: ¿hay ambigüedad?, ¿se responde sin comprender?, ¿hay redundancia?, ¿hay errores conceptuales?, ¿la dificultad progresa?, ¿la pauta admite respuestas válidas alternativas?, ¿la rúbrica mezcla constructos?, ¿el tiempo es realista?, ¿la accesibilidad conserva el objetivo?, ¿la exportación es legible?

## 12. Informe de calidad

Por cada material, entregar:
- Producto y versión.
- Objetivo y marco utilizados.
- Dimensiones revisadas y estado.
- Hallazgos por severidad.
- Correcciones y revalidaciones.
- Aspectos pendientes o no verificables.
- Comprobación de exportación (archivo, formato, apertura e inspección si se realizó).
- Nota expresa de que la aprobación docente corresponde al profesional responsable.

## 13. No regresión y gobernanza

- Versionar el estándar mediante cambios explícitos.
- Mantener compatibilidad con el esquema anterior durante migraciones.
- No duplicar motores de calidad si ya existe uno funcional.
- No eliminar controles existentes sin pruebas y justificación.
- No cambiar la lista de 407 OA ni su contenido.
- Separar pruebas simuladas de pruebas con proveedores reales.
- Separar estado CI, estado Preview, estado de producción y validación docente.
- La promoción a producción requiere revisión y autorización independiente.

## 14. Criterio de aceptación

La coordinación entre los tres entornos solo se considera implementada cuando:
1. Los tres consumen/adoptan la misma versión del estándar.
2. HEVA mapea las 13 dimensiones a sus controles reales o declara las brechas.
3. Pruebas automatizadas comprueban estados, huellas, invalidación y no regresión.
4. AI Studio y ChatGPT disponen de adaptadores documentados.
5. Un conjunto de materiales de prueba produce informes comparables.
6. La revisión docente y la inspección de exportaciones siguen diferenciadas de las pruebas automáticas.

**Este documento define el estándar; no demuestra por sí mismo que la integración técnica ya esté desplegada.**
