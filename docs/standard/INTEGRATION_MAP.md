# Mapa de integración del estándar compartido HEVA

## Estado inicial comprobado
- El repositorio ya contiene `lib/permanent-quality-standard.cjs`.
- La implementación existente declara 9 dimensiones y estado `revision_docente_pendiente`; su huella invalida revisión cuando cambia el material.
- `api/generate.js` y `api/review.js` importan el módulo permanente.
- La PR #119 contiene trabajo previo y pruebas de regresión; esta rama se creó desde `feat/agentes-educativos`.
- La integración de este paquete es documentación/configuración; todavía no amplía por sí sola los controles ejecutables del motor.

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

## Brechas por implementar
1. Migración compatible de 9 a 13 dimensiones, preservando lectores de registros antiguos.
2. Esquema versionado para hallazgos con ubicación, evidencia, severidad, corrección y revalidación.
3. Controles específicos para progresión cognitiva y transferencia.
4. Controles específicos para retroalimentación y recuperación.
5. Auditoría adversarial con clasificación de heurística vs error corroborado.
6. Comparación de rúbricas, pautas, claves, puntajes y tiempos.
7. Verificación de DOCX/PPTX/PDF exportados mediante apertura e inspección.
8. Pruebas de contrato para el JSON del estándar y adaptadores.
9. Pruebas con materiales reales; diferenciar simulaciones de llamadas reales a Gemini/Groq.
10. Documentar adopción de instrucciones por AI Studio y protocolo de ChatGPT; no hay sincronización automática entre productos.

## Orden seguro de implementación
A. Aprobar estándar y esquema versionado.  
B. Añadir pruebas de contrato para JSON y mapeo legado.  
C. Implementar adaptador de 13 dimensiones dentro del módulo existente, sin duplicar motor.  
D. Añadir pruebas unitarias y de regresión.  
E. Ejecutar suite completa y revisar resultados.  
F. Probar en Preview con material real y proveedores reales disponibles.  
G. Inspeccionar archivos exportados completos.  
H. Solicitar revisión docente.  
I. Solo con autorización explícita, planificar merge y despliegue.

## Límites de este cambio
No se modifican código de ejecución, base Supabase, secretos, cuotas, permisos, catálogo de OA ni entorno de producción. Los documentos describen la arquitectura objetivo y la brecha actual; no declaran integración terminada.
