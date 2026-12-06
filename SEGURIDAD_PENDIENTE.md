# HEVA · seguridad y cuotas: estado verificado y límites reales

**Corte:** 23 de noviembre de 2026 (24/11 UTC). **Fuente única:** Supabase `lpzrtfguvbxvoqufaylv` y GitHub `heva-online`. Esta hoja es el **registro canónico**, no otra aplicación ni catálogo.

## Cambios realizados directamente en Supabase

| Área | Estado comprobado |
| --- | --- |
| Currículo | **407 filas totales, 407 vigentes, 407 con aprobación en catálogo; 407 en staging**. No se importó ni cambió un OA |
| Publicación | `curriculo_publicado` tiene **RLS activo**, política `vigente = true` y **solo SELECT** para `anon` y `authenticated` |
| Staging | **RLS activo**; sin permisos directos para `anon` y `authenticated` |
| Auditoría y perfiles | **RLS activo**; se revocaron **TODOS** los privilegios directos a `anon` y `authenticated` sobre `curriculo_auditoria` y `heva_perfiles`. `service_role` conserva su acceso |
| Preparación de staging | `fn_preparar_staging_curriculo()` mantiene `SECURITY INVOKER` y tiene `search_path=pg_catalog`. Se inspeccionó su cuerpo: las referencias a tablas usan `public.`; no había triggers actuales que la invocaran |
| Piloto compartido | Tabla `heva_piloto_consumo` con RLS y función `heva_consumir_cuota_piloto(integer)`, accesible **solo por `service_role`** |
| Cuota individual | `heva_consumir_cuota_ia(uuid,integer)`, accesible **solo por `service_role`**; incremento atómico `ON CONFLICT` sobre clave única `(user_id,fecha)` |
| Aprobación atómica | `heva_aprobar_objetivo(uuid,boolean,text,uuid)`, **solo `service_role`**, valida fuente, evita duplicados, bloquea registros resueltos y escribe publicación, staging y auditoría en una transacción |

Se registraron tres migraciones: `heva_harden_admin_grants_and_staging_search_path_20261123`, `heva_quota_rpcs_service_role_only_20261123`, `heva_atomic_curriculum_approval_service_only_20261123`. Los archivos SQL históricos `docs/*_PENDIENTE.sql` se sincronizan como **referencias de migraciones aplicadas**, sin autorizar reejecución.

## Pruebas efectivas, no supuestas

- Consulta de permisos: `anon`/`authenticated` **sin SELECT/INSERT/UPDATE/DELETE/TRUNCATE** para auditoría y perfiles; servicio conserva permisos.
- Las tres RPC tienen `EXECUTE=false` para `anon` y `authenticated`, `true` para `service_role`.
- Cuota compartida: en transacción con `SET LOCAL ROLE service_role`, con límite 2, dos llamadas verdaderas y tercera falsa; se **revirtió**.
- Aprobación atómica: registro **sintético y reversible**, con estado, publicación y auditoría coherentes; `ROLLBACK` y verificación posterior de **407** OA, **407** staging, **0** auditorías del ensayo.
- Cuota individual: existencia, clave única y permisos verificados; **no hay cuentas en `auth.users` (0)**, por lo que no se pudo ejecutar un escenario completo con un usuario real. No inventar un usuario ni dar ese test como aprobado.
- Supabase Security Advisors posterior: desapareció la advertencia `function_search_path_mutable`; quedan avisos **INFO** `rls_enabled_no_policy` sobre 12 tablas privadas. En esas tablas, RLS sin política implementa denegación por defecto, no un fallo de exposición.

## Pendientes reales, acotados

1. **Activación del control de cuota:** las RPC están instaladas, pero el proyecto Vercel no tiene configuradas `HEVA_PILOT_SHARED_QUOTA` ni `HEVA_AI_REQUIRE_AUTH`. No afirmar que un límite funciona en el sitio mientras esos flags no estén habilitados y comprobados. El piloto escogido sigue sin inicio de sesión: la cuota compartida **no identifica** a diez docentes ni sustituye un control de acceso.
2. **Administración curricular:** la API canónica cambia a RPC atómica únicamente; se requiere el despliegue del commit nuevo. Actualmente hay **0 cuentas de Supabase Auth**, por lo que falta probarla en navegador con un administrador real. No dar de alta cuentas ni activar pago por defecto.
3. **Vercel:** tras la PR #71, el límite del plan Hobby impidió desplegar el siguiente commit; el último confirmado en producción fue `65cb7aed` (Review #70). Los cambios de esta rama no deben declararse publicados antes de SHA `READY`.
4. **Calidad pedagógica:** los tests DOCX/PPTX y heurísticos NO sustituyen revisión de exactitud, licencias, imágenes, tablas, legibilidad ni aprobación docente de materiales concretos.

**No es pendiente:** recuperar, extraer de PDF, reimportar o "revisar la existencia" de los 407 OA. El estado del extractor PDF es independiente del catálogo ya registrado.

Más contexto en [mapa canónico](docs/HEVA_MAPA_CANONICO_SIN_DUPLICADOS_20261123.md). Las verificaciones futuras deben tomar esta hoja como referencia y actualizarla cuando haya nueva evidencia, sin crear nuevos paneles ni registros paralelos.

## Comprobación posterior de publicación

El 26 de noviembre de 2026, el dominio principal respondió con el commit `5fb5443` en Vercel, en estado READY. La consulta verificada devolvió 407 objetivos vigentes con 407 claves distintas. Este cotejo acredita la lectura del catálogo en producción. La evidencia anterior sobre RPC y RLS sigue registrada arriba. El acceso con cuentas reales y la operación de cuotas del piloto continúan pendientes de comprobación.

## Seguimiento operativo · 6 de diciembre de 2026

Esta sección registra una comprobación posterior, sin alterar permisos, políticas, secretos ni cuotas.

- **Despliegue de prueba:** la PR #119 está abierta, con base `main` en `a814a1d` y rama `feat/agentes-educativos` en `69a5e1b`. Vercel Preview está READY; producción continúa en el commit de `main`, sin incorporar esta PR.
- **Pruebas del código de la PR:** 1.218/1.218 pruebas Node aprobadas. Chromium terminó sin errores de página; generó DOCX y PPTX reales y recorrió la interfaz en cuatro anchos. Los flujos de revisión y generación de agentes usan respuestas de IA simuladas en esta suite. No se consideran prueba de proveedores reales.
- **Catálogo en Preview:** `catalogo-publicado.json` respondió HTTP 200 con 407 registros, 407 claves únicas, 407 aprobados y ningún texto literal vacío. No se reimportó ni modificó el catálogo.
- **Módulos web:** los seis módulos JavaScript principales modificados por la PR respondieron HTTP 200. `GET /api/review` respondió 405 con indicación de usar POST, como establece el contrato de la ruta.
- **Prueba real de IA:** pendiente. El endpoint exige material con versión pedagógica 3 y pasa por `api/_ai-access.cjs`; para una prueba completa se necesita una sesión docente válida si se activa el requisito de autenticación. La suite Chromium no aporta esa evidencia.
- **Configuración de acceso/cuotas:** la auditoría previa de variables Vercel no encontró `HEVA_PILOT_SHARED_QUOTA` ni `HEVA_AI_REQUIRE_AUTH`. No se activaron: el control de cuota compartida requiere conexión funcional a Supabase y no equivale a identificar docentes; el requisito de autenticación puede bloquear solicitudes si no existen cuentas y perfiles válidos.
- **Supabase:** el proyecto HEVA aparece en el listado con estado `ACTIVE_HEALTHY`, pero las consultas de tablas y Security Advisors realizadas en esta revisión terminaron con timeout / aviso de hibernación. Por tanto, no se certifica el estado operativo actual de RLS, permisos, RPC ni cuotas a partir de esta pasada. No se ejecutó SQL de escritura ni se modificó la base.
- **Validación docente:** sigue pendiente revisar materiales concretos y aprobar exactitud disciplinar, citas, adecuación al OA y legibilidad de los archivos finales.

### Criterio de cierre

No fusionar la PR #119 ni promoverla a producción hasta completar: (1) una solicitud POST autenticada de revisión independiente con proveedor gratuito real, (2) una verificación operativa de Supabase y de las políticas de acceso/cuotas, y (3) una inspección docente de al menos un material real y sus exportaciones. Mantener la PR y Preview como entorno de prueba mientras tanto. No reconstruir los 407 OA ni crear un segundo HEVA.

## Seguimiento complementario · auditoría Vercel del 6 de diciembre de 2026

- **CI:** el check de GitHub Actions `test` para el commit `9b29407023f5449f035aa9cffc04103f2fab778b` terminó en `success`. El estado de despliegue Vercel del mismo commit también terminó en `success`.
- **Errores de ejecución:** Vercel no reportó grupos de errores de runtime en los últimos siete días; la consulta específica de `/api/review` y `/api/generate` tampoco reportó errores agrupados. Esto no sustituye una solicitud real ni descarta errores no capturados por el agrupador.
- **Variables IA:** el inventario de Vercel muestra `GEMINI_API_KEY` y `GROQ_API_KEY` asignadas a Preview y Production. Se inspeccionaron solo nombres, alcance y metadatos; no se descifraron valores. La presencia no demuestra que las claves sean válidas, que tengan cuota disponible o que una llamada responda. La prueba de revisión debe comprobar dos proveedores independientes cuando ambos estén disponibles.
- **Variables Supabase:** `HEVA_PREVIEW_SUPABASE_URL` y `HEVA_PREVIEW_SUPABASE_PUBLISHABLE_KEY` están limitadas a la rama `fix/heva-consolidacion-integral`; no están asignadas a `feat/agentes-educativos`. `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` aparecen como variables sensibles de Production. No se descifraron ni se modificaron secretos. Por ello, no se puede asumir que el Preview de la PR tenga la conexión Supabase de prueba.
- **Pruebas de acceso:** existe `tests/ai-access.test.cjs`, que cubre ausencia de sesión, perfiles no autorizados, sesiones anónimas, cuota individual, cuota compartida y errores del RPC mediante respuestas simuladas. Son pruebas unitarias de la lógica; no acreditan que las tablas, perfiles, RPC o sesiones reales de este proyecto estén operativos.

### Siguiente prueba real, sin compartir credenciales

1. Abrir el [Preview de la PR #119](https://heva-online-7qmmxih6y-fcadizvillarroel-5814-fcadizvillarroel-5814.vercel.app) y generar un material breve con el proveedor que seleccione HEVA.
2. En el mismo material, ejecutar la revisión independiente y comprobar que el revisor sea otro proveedor. Si devuelve `REVIEW_NO_INDEPENDENT_PROVIDER`, no forzar ni repetir llamadas: falta un proveedor distinto disponible o configurado.
3. Guardar el material revisado y exportar Word y PowerPoint; inspeccionar ambos archivos completos, no solo que la descarga se produzca.
4. Registrar el código HTTP, el proveedor/modelo devuelto y los errores funcionales, sin copiar tokens, cookies ni claves en GitHub.

Hasta completar esa prueba, Supabase y la revisión IA real siguen **sin certificación operativa**. No activar flags de autenticación/cuota, no fusionar la PR ni promover a producción solo por tener CI y Preview en READY.
