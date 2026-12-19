# Auditoría visual de exportaciones Office — HEVA

**PR:** #123 — Integridad de paquetes documentales  
**Rama:** `quality/document-package-integrity`  
**Evidencia:** ejecución de GitHub Actions `49201500623` (renderizado visual exitoso)  
**Alcance:** revisión visual del taller de croquis acotado de una placa rectangular en papel. No modifica contenidos curriculares ni fuentes.

## Resultado técnico

- La presentación se convirtió a PDF y produjo 18 imágenes de diapositivas.
- El documento Word se convirtió a PDF y produjo 4 imágenes de páginas.
- La tarea de renderizado terminó con éxito y publicó el artefacto `heva-office-visual-render`.
- La regresión más reciente `49201516184` terminó con éxito.
- Este resultado acredita conversión y disponibilidad de evidencia visual; no acredita por sí solo calidad pedagógica, exactitud disciplinar ni paginación idéntica en Microsoft Word.

## Hallazgos visuales — presentación

1. **Plantilla repetitiva:** objetivo, instrucciones, explicación, recursos, producto, procedimiento, criterios y fuentes usan casi siempre el mismo patrón de título más caja de texto. La jerarquía visual no comunica suficientemente la función de cada sección.
2. **Tarea técnica insuficientemente representada:** el taller solicita un croquis en dos vistas y cotas concretas (300 mm, 150 mm y espesor de 6 mm), pero la presentación no ofrece una representación técnica editable suficientemente desarrollada que modele vistas, líneas de cota y separación entre caras.
3. **Criterios atomizados:** los cuatro criterios aparecen repartidos en diapositivas consecutivas. Conviene reagruparlos en una lista o matriz legible sin perder su redacción ni su trazabilidad.
4. **Fuentes extensas:** las URL completas dominan visualmente las últimas diapositivas. Deben conservarse las referencias, pero presentarse con títulos legibles y enlaces compactos cuando el formato lo permita.
5. **Espacio no aprovechado:** varias diapositivas dejan una gran superficie vacía dentro de la caja principal. Ese espacio debe convertirse en ejemplos, diagramas, pasos visuales o zonas de anotación, no llenarse con decoración.

## Hallazgos visuales — Word

1. La exportación produce cuatro páginas, pero el contenido queda distribuido de forma poco equilibrada.
2. La página final concentra casi exclusivamente las fuentes, mientras que las páginas interiores dejan espacios que podrían destinarse a trabajo del estudiante.
3. La actividad requiere un espacio explícito para realizar el croquis, registrar medidas y comprobar las dos vistas.
4. Conviene distinguir visualmente instrucciones, procedimiento, advertencias de precisión y criterios de revisión.
5. Las referencias deben seguir completas y verificables, pero con un formato compacto y consistente.

## Orden de corrección recomendado

1. Crear composiciones semánticas diferenciadas para explicación, recursos, procedimiento, producto, criterios y fuentes.
2. Incorporar un esquema técnico editable de dos vistas con cotas y espesor, usando datos del material y sin inventar dimensiones.
3. Agrupar criterios en una matriz o lista de cotejo breve.
4. Reorganizar las referencias en formato compacto, conservando título, organismo y URL verificable.
5. En Word, equilibrar saltos y densidad; reservar un área útil para el croquis y las medidas.
6. Volver a renderizar DOCX y PPTX y comparar las imágenes antes/después.

## Criterios de aceptación

- No se elimina ni altera contenido curricular, técnico o bibliográfico para ganar espacio.
- Las dimensiones del ejemplo coinciden con el material fuente.
- El esquema técnico es editable y se entiende sin explicación oral adicional.
- Los criterios pueden localizarse y utilizarse durante la revisión del trabajo.
- El Word reserva espacio funcional para que el estudiante produzca el croquis.
- Las fuentes siguen siendo identificables y verificables.
- Las pruebas de regresión y auditoría OOXML continúan aprobadas.
- Se inspeccionan nuevamente todos los PDF/imágenes renderizados; no basta con que la conversión termine sin errores.

## Límites de esta auditoría

Esta revisión evalúa composición y legibilidad a partir de las páginas renderizadas. No certifica la validez disciplinar completa del taller, la accesibilidad para cada estudiante ni la paginación exacta en todas las versiones de Word. Esas dimensiones requieren controles específicos adicionales.

## Seguimiento de correcciones — 19 de diciembre de 2026

Se incorporaron cambios en la rama de calidad después de la inspección de las 18 diapositivas y las 4 páginas renderizadas:

- **Criterios del taller:** los bloques consecutivos «Criterio del taller 1…N» se agrupan en una diapositiva titulada «Criterios de evaluación», conservando íntegros los textos y el orden.
- **Fuentes en PowerPoint:** se amplió el ancho de composición para referencias largas y se compactaron las tarjetas en una columna legible; la paginación agrupa hasta cuatro referencias cuando caben en el área disponible.
- **Espacio de croquis en Word:** se añadió una zona de trabajo con vista en planta, vista de canto y tabla para registrar largo, ancho y espesor, condicionada a la detección de la tarea de placa rectangular del taller.
- **Regresión anterior:** ejecución GitHub Actions `50423210228` completada correctamente; 1.277 pruebas aprobadas, 0 fallidas.
- **Regresión actualizada:** ejecución `50426096774` completada correctamente tras corregir el entorno simulado de Word; 1.278 pruebas aprobadas, 0 fallidas. Validación de sintaxis y contratos HEVA y auditoría OOXML completadas; DOCX y PPTX de evidencia sin errores ni advertencias.
- **Renderizado posterior:** ejecución `50423210267` iniciada para esta revisión; al registrar este seguimiento todavía no había terminado.

### Estado de validación

Los cambios de agrupación y presentación están cubiertos por pruebas unitarias. La aprobación visual final sigue pendiente: el workflow de renderizado convierte los archivos de evidencia comprometidos, no genera documentos nuevos mediante los exportadores actuales. La zona de croquis Word cuenta con una prueba de ejecución del flujo con motor simulado; aún requiere exportación real del material de taller y revisión de su paginación, dimensiones y espacio útil. La auditoría OOXML no sustituye esas comprobaciones.
