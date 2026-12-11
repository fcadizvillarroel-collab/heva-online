# Coordinación operativa ChatGPT · Gemini · HEVA

## Estado y límites
- HEVA es el sistema de registro, ejecución, validación y exportación.
- Gemini ya es el proveedor gratuito prioritario del motor de HEVA; Groq es respaldo. OpenAI/GPT API es un proveedor opcional de pago, desactivado salvo habilitación explícita.
- ChatGPT en esta conversación o un GPT personalizado no equivale a la API de OpenAI. La API de coordinación permite conectar un GPT Action externo, pero requiere configurar una credencial y pegar el contrato OpenAPI en el GPT.
- El endpoint de revisión externa devuelve el material enriquecido; no lo guarda en Supabase. El cliente HEVA debe persistir la respuesta en el flujo de guardado existente.
- No hay sincronización automática con Google AI Studio. AI Studio debe usar las mismas instrucciones y consultar el manifiesto versionado.

## Flujo recomendado
1. HEVA crea el material con Gemini y registra proveedor/modelo/fecha.
2. HEVA ejecuta validaciones locales y revisión independiente disponible (Groq si Gemini fue autor, o Gemini si Groq fue autor), sin autoaprobar.
3. Si se solicita una auditoría externa, el docente envía el material a ChatGPT/GPT Action.
4. El GPT consulta GET /standard, aplica las 13 dimensiones y devuelve ocho criterios de revisión compatibles más hallazgos estructurados.
5. El GPT envía material y review a POST /independent-review.
6. El endpoint valida contrato y credencial, adjunta la revisión al registro de calidad y devuelve el material enriquecido.
7. HEVA debe guardar esa respuesta como una nueva versión/actualización y recalcular huella si cambia contenido. La aprobación docente permanece pendiente.

## Configuración necesaria en Vercel
Crear HEVA_CHATGPT_ACTION_TOKEN como variable de entorno en Preview y Production, con un secreto aleatorio de al menos 32 caracteres. No escribir el secreto en el repositorio, instrucciones ni conversaciones. Si no está configurado, el endpoint de envío de revisión responde 401.

## Configuración de un GPT Action
Importar CHATGPT_HEVA_ACTIONS.openapi.yaml como esquema de Actions. Configurar Authentication = API Key, tipo Bearer, y usar el mismo valor de HEVA_CHATGPT_ACTION_TOKEN. El GPT debe pedir confirmación antes de enviar el material a HEVA y debe advertir que la respuesta debe guardarse en HEVA.

## Google AI Studio
Mantener AI_STUDIO_SYSTEM_INSTRUCTIONS.md sincronizado con HEVA_MASTER_STANDARD_v1.0.md. Para trabajos fuera del generador HEVA, consultar el manifiesto público GET /api/coordination/standard. No se deben copiar claves privadas a AI Studio ni al navegador. El endpoint manifiesto solo expone criterios no secretos.

## Pruebas y aceptación
- Sin token, el envío de revisión debe fallar con 401.
- Token incorrecto debe fallar con 401.
- Ocho criterios válidos y hallazgos válidos deben devolver material con revisión externa.
- Criterios duplicados, incompletos o hallazgos inválidos deben fallar 400.
- Una revisión externa nunca modifica aprobacionDocente a aprobada.
- La respuesta del endpoint no prueba persistencia; la interfaz HEVA debe guardar explícitamente la respuesta y mostrar la revisión.
- Probar en Preview con credenciales de prueba antes de Production.

## Transferencia práctica desde la interfaz HEVA
1. Generar o abrir en HEVA un material cuya autoría registrada sea Gemini o Groq.
2. En la zona de revisión integral, usar **Exportar material para ChatGPT**. HEVA descarga un paquete JSON con el material y referencia al estándar; no incluye credenciales.
3. Adjuntar ese JSON en ChatGPT. El GPT Action consulta el estándar y, tras confirmación del docente, envía la revisión a POST /independent-review.
4. Copiar el objeto JSON completo de la respuesta del Action.
5. En HEVA, pegarlo en **Respuesta JSON de ChatGPT** y usar **Importar revisión recibida**.
6. La interfaz comprueba la estructura, procedencia y aprobación pendiente, y aplica la versión enriquecida mediante el puente de historial local. El docente debe comprobar el resultado y utilizar el flujo normal de guardado/exportación.
7. Este puente conserva la revisión en el historial local de HEVA; no afirma ni garantiza sincronización con Supabase. Si se requiere persistencia entre dispositivos, debe verificarse o implementarse el guardado remoto existente antes de declarar la tarea completa.

## Instrucción de sistema sugerida para el GPT Action
Eres revisor independiente de materiales HEVA. Primero llama getHevaStandard y aplica sus 13 dimensiones. No alteres el OA literal, el nivel, la asignatura ni la intención del docente. Devuelve exactamente los ocho criterios compatibles (alineacion, rigor, habilidades, andragogia, accesibilidad, estrategia, evaluacion, fuentes), cada uno con estado cumple/requiere_ajuste/no_verificable y fundamento. Los hallazgos deben cumplir el esquema del Action, usar evidencia y ubicación concretas, distinguir heurística de corroboración y no afirmar hechos sin fuentes. No apruebes ni marques como conforme global el material. Antes de submitIndependentReview pide confirmación del docente. Después indica que debe copiarse la respuesta completa a HEVA para importarla; no afirmes que ya quedó guardada hasta que la interfaz lo confirme.
