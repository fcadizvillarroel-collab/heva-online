# Mapa de integración del estándar compartido HEVA

## Estado inicial comprobado
- El repositorio ya contiene `lib/permanent-quality-standard.cjs`.
- La implementación existente declara 9 dimensiones y estado `revision_docente_pendiente`; su huella invalida revisión cuando cambia el material.
- `api/generate.js` y `api/review.js` importan el módulo permanente.
- La PR #119 contiene trabajo previo y pruebas de regresión; esta rama se creó desde `feat/agentes-educativos`.
- Esta rama ya contiene cambios ejecutables en el motor de calidad, pruebas, CI y panel visual; su despliegue sigue pendiente.

## Correspondencia de las 9 dimensiones existentes con las 13 del estándar

| Dimensión existente | Destino común | Acción técnica futura |
|---|---|---|
| alineacion_curricular | alineacion_curricular; consistencia_componentes | Mantener control actual y añadir validaciones cruzadas. |
| rigor_disciplinar | rigor_disciplinar; revision_adversarial | Mantener límites de certificación y asociar evidencia. |
| habilidades | progresion_cognitiva; transferencia_aprendizaje | Descomponer habilidad y comprobar transferencia. |
| andragogia | pertinencia_epja_andragogia | Renombrar mediante migración compatible. |
| accesibilidad | accesibilidad_dua | Ampliar controles DUA sin reducir exigencia. |
| estrategia_didactica | estrategia_didactica; progresion_cognitiva | Separar propósito de actividad y progresión. |
| evaluacion | evaluacion_validez; retroalimentacion_recuperacion | Separar validez del instrumento y recuperación. |
| fuentes | fuentes_trazabilidad | Mantener citas y procedencia verificables. |
| documento_y_exportacion | calidad_documental_exportacion | Añadir inspección real de archivos exportados. |

## Estado de implementación en esta rama
- Motor `lib/permanent-quality-standard.cjs` versión 2 con 13 dimensiones, compatibilidad de lectura de registros v1 y migración sin aprobación automática.
- Contrato estructurado de hallazgos con dimensión, ubicación, evidencia, descripción, consecuencia, severidad, corrección sugerida, estado, origen y revalidación.
- Controles consultivos para progresión cognitiva, transferencia y retroalimentación/recuperación.
- Control consultivo adicional de consistencia de puntaje: compara el total explícito de la rúbrica con la suma de asignaciones explícitas de criterios; no infiere errores cuando faltan datos.
- La interfaz `heva-quality-ui.js` presenta los hallazgos estructurados; `api/generate.js` y `api/review.js` incorporan el estándar en los flujos de generación/corrección.
- El smoke check ejecuta pruebas del esquema de hallazgos, progresión, transferencia, recuperación y consistencia de puntajes.
- GitHub Actions workflow #940 pasó para el commit `9081c368abbff32c09bccf452de8708bfbfd45b7`. Ese resultado no cubre los cambios de puntaje de esta iteración; debe ejecutarse el nuevo workflow antes de declarar la validación actual completa.

## Brechas restantes
1. Mantener la suite unitaria completa `npm test` como control obligatorio en cada cambio.
2. Verificar contrato y compatibilidad de registros reales almacenados; la migración implementada aún no se ha ejecutado contra Supabase.
3. Completar comparaciones de rúbricas, claves de respuesta, cantidades, tiempos y objetivo con validadores específicos por tipo de material.
4. Inspeccionar archivos DOCX/PPTX/PDF reales: apertura, estructura, paginación, imágenes, fuentes y legibilidad.
5. Probar generación, revisión, recuperación y corrección con proveedores Gemini/Groq reales y cuotas disponibles.
6. Probar el panel con materiales reales de EPJA, incluyendo guías, evaluaciones y presentaciones.
7. Verificar adopción de instrucciones en AI Studio y protocolo de ChatGPT; no existe sincronización automática entre productos.
8. Revisar el encadenamiento de PR #120 con PR #119 antes de cualquier merge; ambas siguen sin integrarse a producción.

## Orden seguro de implementación
A. Revisar estándar y esquema versionado.  
B. Añadir pruebas de contrato para JSON y mapeo legado.  
C. Implementar adaptador de 13 dimensiones dentro del módulo existente, sin duplicar motor.  
D. Añadir pruebas unitarias y de regresión.  
E. Ejecutar suite completa y revisar resultados.  
F. Probar en Preview con material real y proveedores reales disponibles.  
G. Inspeccionar archivos exportados completos.  
H. Solicitar revisión docente.  
I. Solo con autorización explícita, planificar merge y despliegue.

## Límites de este cambio
Se modifican código de ejecución, pruebas, documentación y CI dentro de esta rama. No se modifican base Supabase, secretos, cuotas, permisos, catálogo de OA ni entorno de producción. La integración está implementada parcialmente y sigue pendiente la validación de flujos reales, archivos exportados y materiales EPJA.
