# Auditoría visual de exportaciones Office — HEVA

**PR:** #123 — Integridad de paquetes documentales  
**Rama:** `quality/document-package-integrity`  
**Evidencia histórica:** ejecución de GitHub Actions `49201500623` (18 diapositivas y 4 páginas; material anterior).  
**Evidencia actual:** ejecución `50426745139` (exportadores reales, 6 diapositivas y 2 páginas Word); artefacto `17283799558`.  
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


## Revisión de exportadores reales — 19 de diciembre de 2026

La ejecución GitHub Actions `50426745139` generó un DOCX y un PPTX llamando a `HEVAOffice.word()` y `HEVAOffice.powerpoint()` con los motores reales `docx@9.5.1` y `pptxgenjs@4.0.1`. Los archivos se auditaron y se convirtieron con LibreOffice 24.2.7.2 a PDF. El artefacto `heva-office-visual-render` (ID `17283799558`) contiene los dos archivos Office, los PDF y las vistas previas.

- DOCX: 9.907 bytes; PDF de 2 páginas; 2 imágenes de vista previa.
- PPTX: 110.307 bytes; PDF de 6 diapositivas; 6 imágenes de vista previa.
- La conversión terminó sin error y el número de vistas previas coincide con el número de páginas detectado en cada PDF.
- La auditoría de los paquetes generados terminó correctamente. La regresión `50426745211` aprobó 1.278 pruebas, 0 fallidas; sintaxis, contratos y auditoría OOXML también terminaron correctamente.

### Hallazgos de inspección visual de la muestra actual

1. **Word — zona de croquis:** las vistas en planta y de canto, y la tabla de largo, ancho y espesor, aparecen en el documento. La zona de dibujo queda en la primera página y es utilizable como espacio en blanco para producción del estudiante.
2. **Word — distribución:** el registro de medidas, el procedimiento y los criterios pasan a la segunda página. La página no está vacía, pero conserva bastante espacio inferior sin uso. Se recomienda probar una redistribución que acerque el registro de medidas a la zona de croquis y evite fragmentar el trabajo, siempre que no reduzca el espacio de dibujo.
3. **PowerPoint — jerarquía:** la muestra presenta portada diferenciada y secciones distinguibles para objetivo, datos de la pieza, procedimiento y criterios. Los cuatro criterios quedan agrupados en una sola diapositiva.
4. **PowerPoint — fuentes:** la muestra incluye una sola referencia, por lo que no permite validar el comportamiento de agrupación con varias referencias ni URLs largas. La diapositiva queda visualmente despejada; debe probarse con un caso bibliográfico más exigente antes de dar por cerrada esa parte.
5. **Límite de la muestra:** el fixture es una muestra técnica controlada, no una generación completa desde el flujo de IA ni una certificación de calidad curricular. La inspección confirma integridad de exportación y composición de esta muestra, no todos los tipos de material ni todos los contenidos posibles.

### Estado actualizado

La generación real, auditoría de paquetes, conversión PDF y revisión de las 8 páginas renderizadas están verificadas para esta muestra. Se mantienen pendientes la prueba con múltiples fuentes extensas, la inspección de otros tipos de material y la validación de paginación en Microsoft Word. No se declara cerrada la calidad pedagógica ni disciplinar por esta prueba.


## Segunda lectura de las vistas previas generadas — 19 de diciembre de 2026

Se inspeccionaron individualmente las ocho imágenes del artefacto `17284657092`, no solo el manifiesto de conversión. Esta lectura más detallada precisa los hallazgos anteriores:

### Word (2 páginas)

- **Página 1:** la zona de producción de las dos vistas ocupa un área amplia y funcional. Los rótulos incluyen 300 mm × 150 mm y espesor 6 mm. La tabla de medidas queda en la página 2.
- **Página 2:** tabla, procedimiento y dos criterios quedan agrupados en la mitad superior; la mitad inferior queda mayormente libre. La separación entre zona de dibujo y registro de medidas obliga a cambiar de página para completar la misma tarea.
- **Hallazgo:** no se trata de un error de exportación, pero sí de una oportunidad de diseño didáctico. Conviene evaluar si la tabla de medidas puede acercarse al área de croquis sin reducir el espacio de dibujo. Si no cabe de manera legible, mantener el salto es preferible a comprimirlo.
- **Criterios Word:** permanecen como bloques consecutivos «Criterio del taller 1» y «Criterio del taller 2»; la agrupación en matriz se implementó en PowerPoint, no en Word. No afirmar que ambos formatos están agrupados.

### PowerPoint (6 diapositivas)

- **Diapositiva 1:** portada.
- **Diapositiva 2:** objetivo, presentado en dos paneles; jerarquía legible, aunque queda espacio libre considerable.
- **Diapositiva 3:** tres dimensiones en filas claramente identificables.
- **Diapositiva 4:** procedimiento en una caja amplia; legible, pero con mucho espacio sin uso.
- **Diapositiva 5:** cuatro criterios agrupados en una cuadrícula 2×2; composición clara y equilibrada.
- **Diapositiva 6:** una sola fuente de texto breve, sin URL. La tarjeta ocupa una fracción pequeña de la diapositiva. Este fixture no prueba el comportamiento de varias fuentes, enlaces extensos ni paginación de referencias.

### Auditoría OOXML y advertencias

La auditoría de los archivos recién generados informó cero errores, cero relaciones rotas y 18 partes XML verificadas en DOCX / 40 en PPTX. Informó también una advertencia en cada archivo: `No embedded media; check whether visuals were requested`. La advertencia es consistente con esta muestra: los espacios de croquis y paneles se construyen con tablas, líneas y formas editables, no con imágenes incrustadas. No debe ocultarse la advertencia ni interpretarse como fallo de paquete; sí recuerda que esta muestra no verifica la inserción de recursos gráficos rasterizados.

### Conclusión revisada

La generación real y la conversión son reproducibles y correctas para el fixture. La muestra acredita un espacio de dibujo editable y una diapositiva de criterios visualmente mejorada. No acredita el tratamiento de referencias bibliográficas extensas ni resuelve aún la fragmentación Word entre croquis y registro de medidas. Esos dos puntos quedan como próximos objetivos de diseño y deben tener una nueva prueba visual específica antes de considerarlos cerrados.


## Inspección visual adicional — ejecución 50435632007

**Artefacto:** `17288765430` · **commit inspeccionado:** `35381ef7de44f96b7afd94786ce4829c7105818a`.

La conversión con LibreOffice terminó correctamente. Se inspeccionaron las dos páginas Word y las siete diapositivas renderizadas.

### Word: hallazgos confirmados

- La tabla de registro conserva las tres filas (largo 300 mm, ancho 150 mm y espesor 6 mm) en la primera página.
- El espacio de las dos vistas queda en la segunda página. La separación entre registro y superficie de dibujo debilita la continuidad de la tarea.
- La tabla de criterios ya se agrupa bajo «Criterios de evaluación», pero el nombre de cada criterio se había reducido a la palabra genérica «Criterio».
- La fila de encabezado de la tabla de medidas se repite en la página siguiente, generando ruido visual.

### PowerPoint: hallazgos confirmados

- Las cinco referencias se conservan y son legibles, pero la distribución 4+1 deja la última diapositiva de fuentes casi vacía.
- Las URL largas se muestran completas y pueden ocupar varias líneas; son referencias sintéticas de prueba (`example.org`), no fuentes curriculares verificadas.

### Correcciones posteriores a esta inspección

En commits `01e85d9` y `d74ff03`:
- se desactivó la repetición automática de encabezados de las tablas Word de una sola instancia;
- se recupera el nombre del criterio desde el texto anterior a los dos puntos, cuando existe, en vez de repetir «Criterio»;
- las fuentes se distribuyen en grupos de hasta tres, para equilibrar una secuencia de cinco como 3+2.

Estas correcciones requieren una nueva ejecución de regresión y una nueva inspección visual antes de aceptarse.

### Límites

El fixture valida exportación de un taller controlado con datos y referencias sintéticas. La conversión LibreOffice no garantiza idéntica paginación en Microsoft Word. La ausencia de medios rasterizados en el paquete no es un fallo del fixture: el espacio de croquis se construye con tablas y elementos editables; no valida inserción de imágenes externas.


## Ajuste de composición Word — commit `eee920a`

El área de producción se reorganizó en una sola fila de dos columnas: superficie de dibujo con vista en planta y vista de canto a la izquierda; registro de largo, ancho y espesor a la derecha. La fila se marca como indivisible para evitar que el registro y las vistas se separen entre páginas. Es un cambio de composición pendiente de renderizado, no una mejora visual ya validada.

### Estado de ejecución

- El commit está en la rama del PR #123.
- El estado combinado del commit informa un check Vercel exitoso.
- No se obtuvo una ejecución nueva de GitHub Actions asociada a este commit; por tanto, no se atribuyen a esta versión los resultados de regresión anteriores.
- La descarga de repositorio desde este entorno no estuvo disponible para ejecutar localmente la suite.
- Pendiente: renderizar la versión `eee920a`, inspeccionar DOCX/PPTX completos y ejecutar `heva-regression.yml` antes de aceptar el cambio.
