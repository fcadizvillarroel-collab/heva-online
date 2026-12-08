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
