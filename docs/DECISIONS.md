# SAMMY — Decision Log

Formato:

```md
## ADR-XXX — Título

Fecha:
Estado:
Contexto:
Decisión:
Alternativas:
Consecuencias:
```

---

## ADR-001 — webpack en lugar de Turbopack para dev/build

Fecha: 2026-08-10
Estado: Aceptada
Contexto: Next.js 16 usa Turbopack por defecto en `next dev`/`next build`.
`@serwist/next` (generación del service worker PWA) inyecta config de
webpack y no soporta Turbopack de forma estable todavía
(`@serwist/turbopack` es experimental; ver
github.com/serwist/serwist/issues/54).
Decisión: `dev`/`build` corren con `--webpack` explícito
(`next dev --webpack`, `next build --webpack`) mientras Serwist no
soporte Turbopack de forma estable.
Alternativas: (a) usar `@serwist/turbopack` experimental — riesgo de
inestabilidad en un flujo crítico (PWA offline); (b) implementar el
service worker manualmente sin Serwist — más control pero se pierde
precache/runtime caching probado de Workbox.
Consecuencias: build ligeramente más lento que Turbopack puro.
Revisar cuando Serwist anuncie soporte estable de Turbopack.

## ADR-002 — Nunito (Google Fonts) como sustituto de "Nunito Rounded"

Fecha: 2026-08-10
Estado: Aceptada
Contexto: La referencia de marca pide "Nunito Rounded"; no existe un
paquete web-safe con ese nombre exacto en Google Fonts.
Decisión: usar "Nunito" vía `next/font/google` — misma familia
tipográfica, personalidad redondeada equivalente, variable font con
buen soporte de pesos.
Alternativas: Baloo 2, Quicksand — descartadas por menor cercanía
tipográfica a la referencia (menos legibilidad en textos largos de
Salud/Consultas).
Consecuencias: ninguna relevante; revisar si en el futuro se licencia
"Nunito Rounded" real.

## ADR-003 — Colecciones Firestore planas con `familyId`/`babyId`

Ver `docs/DATA_MODEL.md` (detalle completo).
Fecha: 2026-08-10 · Estado: Aceptada.

## ADR-004 — Dexie como capa IndexedDB

Fecha: 2026-08-10
Estado: Aceptada
Contexto: sección 5 del master doc pide "IndexedDB mediante una capa
robusta como Dexie".
Decisión: usar Dexie directamente (sin capa de abstracción adicional
tipo `idb-keyval`) porque necesitamos queries indexadas, hooks
reactivos (`dexie-react-hooks` si aplica en M2/M3) y transacciones
multi-tabla para el patrón repositorio.
Consecuencias: acoplamos `src/db/` a la API de Dexie; aceptable porque
`src/db/repositories/*` es el único punto de contacto — el resto de la
app no importa Dexie directamente.

## ADR-005 — Assets raster oficiales en vez de redibujado vectorial

Fecha: 2026-08-10
Estado: Aceptada
Contexto: sección 8 del master doc permite conservar la referencia
raster cuando vectorizar fielmente no es posible de forma automática.
Decisión: recortar (sin editar el contenido visual) el logo, ícono de
app y las 4 mascotas contextuales existentes directamente de
`Notas/1.` y reutilizarlos como PNG en `public/brand/` y
`public/mascots/`, en vez de redibujar el ilustrado a mano/SVG, lo que
degradaría la fidelidad de marca.
Consecuencias: el wordmark "SAMMY" dinámico (cuando se necesite texto
vivo distinto al de la referencia) sí se reconstruye como componente
React con la paleta oficial; los íconos PWA se generan por resize
directo del ícono maestro. Mascotas para contextos no cubiertos por la
hoja de marca (crecimiento, celebración, calma, noche) quedan
pendientes y se documentan como tal en `docs/PROGRESS.md`, sin inventar
un estilo visual distinto al de las 4 existentes.

## ADR-006 — Bottom nav con iconografía line-art, no mascotas recortadas

Fecha: 2026-08-10
Estado: Aceptada
Contexto: la barra de navegación inferior tiene 5 destinos (Hoy,
Historia, +, Salud, Perfil) pero solo existen 4 mascotas contextuales
extraídas de la referencia (sueño, alimentación, salud, recordatorios),
que además están ilustradas a tamaño de tarjeta, no de ícono de 20px.
Decisión: usar iconografía line-art de `lucide-react` coloreada con la
paleta oficial de marca (teal/purple/green/amber) para los 5 destinos,
con el botón central `+` como círculo sólido teal — en vez de recortar
mascotas a un tamaño donde se deformarían o de inventar 5 mascotas
nuevas sin referencia visual (prohibido por la sección 0.12 y 74 del
master doc).
Alternativas: (a) recortar las 4 mascotas existentes igual, aceptando
que "Perfil" no tiene mascota temática — inconsistente; (b) encargar
5 mascotas nuevas — fuera de alcance sin nueva referencia del usuario.
Consecuencias: la identidad SAMMY en la nav vive en el color y la
forma (píldora redondeada, `+` circular), no en ilustración de
dinosaurio. Si el usuario provee mascotas dedicadas para nav en el
futuro, reemplazar `src/components/nav/bottom-nav.tsx` sin cambiar su
API pública.

**Revisitada (2026-08-12)**: el usuario proveyó después 22 láminas de
referencia adicionales (`Notas/1. Referencia visual/`) con 15 mascotas
oficiales — 11 de las 12 categorías de Registrar sí tienen mascota
temática 1:1 ahora (antes solo 4 existían). Se aplicó esa mascota real
en `src/features/register/register-hub.tsx` (reemplaza el ícono de
línea genérico por categoría), que es donde la referencia visual
(`Notas/2.`/`3.`) realmente la pide. La nav inferior sigue en línea:
sus 5 destinos (Hoy/Historia/+/Salud/Perfil) siguen sin mapear 1:1 a
ninguna de las 15 mascotas — la razón original de ADR-006 sigue
vigente ahí específicamente, no se revirtió sin motivo.

## ADR-007 — Fábrica genérica de repositorios en vez de 20 módulos duplicados

Fecha: 2026-08-10
Estado: Aceptada
Contexto: `docs/DATA_MODEL.md` define ~20 entidades que comparten el
mismo `SyncEnvelope` y el mismo patrón CRUD (crear con envelope,
actualizar con bump de versión, tombstone en vez de hard-delete,
encolar en `syncQueue`).
Decisión: `src/db/repositories/create-repository.ts` genera ese CRUD
una sola vez (`createRepository<T>(tableName, getTable)`); cada
repositorio concreto (`sleep-repository.ts`, etc.) es un archivo
pequeño que instancia la fábrica y añade solo las queries de dominio
específicas (ej. `getActiveSleepSession`).
Alternativas: escribir cada repositorio a mano — más "explícito" pero
20 copias del mismo bug potencial (ej. olvidar el tombstone) son peor
que una fábrica bien probada una vez (`sync-queue.test.ts`,
`family-repository.test.ts`).
Consecuencias: cualquier cambio al contrato offline-first (ej. nuevo
campo en el envelope) se hace en un solo lugar. La UI sigue sin
importar Dexie directamente — solo los módulos de `src/db/repositories/`
y `src/db/seed/` (ver ADR-008) tienen ese permiso.

## ADR-008 — Seed demo carga vía Dexie directo, no vía repositorios

Fecha: 2026-08-10
Estado: Aceptada
Contexto: `scripts/seed-demo.mjs` genera un fixture JSON con
`SyncEnvelope` completo y relaciones (`babyId`, `sourceId`) ya
resueltas entre entidades demo.
Decisión: `src/db/seed/load-demo-fixture.ts` escribe el fixture
directo a Dexie (`bulkPut`) en vez de llamar a
`createRepository().create()`, que generaría ids nuevos y rompería las
relaciones entre entidades del fixture. No encola nada en `syncQueue`
— los datos demo son de exploración local; ediciones posteriores del
usuario sí pasan por el flujo normal de repositorios.
Consecuencias: `src/db/seed/` es, junto a `src/db/repositories/`, la
única capa autorizada a importar `@/db/client` directamente — se
documenta explícitamente para que `backend-security`/`offline-sync`
(subagentes) no lo marquen como violación al revisar.

## ADR-009 — `LocalFileProvider` guarda `ArrayBuffer`, no `Blob`/`File`

Fecha: 2026-08-10
Estado: Aceptada
Contexto: bug real encontrado por `tests/e2e/health.spec.ts` en el
proyecto `mobile-safari` (WebKit): guardar un `File` real (del picker
del sistema, vía `<input type="file">`) directo en IndexedDB fallaba
de forma consistente y reproducible con
`UnknownError: Error preparing Blob/File data to be stored in object
store`. Reproducido en Chromium: no falla — es un límite real de la
implementación de structured-clone de WebKit para `Blob`/`File`
"externos" (no así para `Blob`s creados en memoria por la propia
página).
Decisión: `src/lib/storage/local-file-provider.ts` convierte el
`File` a `ArrayBuffer` (`file.arrayBuffer()`) antes de guardarlo;
`FileBlobRecord.data` es `ArrayBuffer` en vez de `Blob`
(`src/db/schema.ts`). Al leer, se reconstruye un `Blob` en memoria
(`new Blob([data], { type: mimeType })`) para `getObjectUrl()` — ese
`Blob` sí es seguro de crear porque nunca vuelve a pasar por
IndexedDB.
Alternativas: (a) detectar el navegador y solo convertir en WebKit —
más frágil y menos portable que simplemente usar siempre el tipo más
compatible; (b) usar `FileReader`/base64 — más pesado en memoria y
tamaño que `ArrayBuffer`.
Consecuencias: `SCHEMA_V4`/`FileBlobRecord` se definió en esta misma
sesión sin datos reales todavía, así que el cambio de forma no
requirió una migración v5 — se corrigió el tipo directamente. Cualquier
otro código que en el futuro guarde archivos binarios en Dexie debe
seguir este mismo patrón (`ArrayBuffer` de entrada, `Blob` solo en
memoria al leer).

## ADR-010 — `ai-service.ts` intenta Gemini primero y cae a `mock` automáticamente

Fecha: 2026-08-10
Estado: Aceptada
Contexto: `GEMINI_API_KEY` es una credencial externa que el usuario
todavía no ha provisto (ver "Bloqueos externos" en `docs/PROGRESS.md`).
El master doc (sección 47/80) exige no bloquear el desarrollo por
credenciales faltantes, pero también exige que la app funcione con el
proveedor real en cuanto la key exista, sin tocar código. La
alternativa obvia — leer `AI_PROVIDER` de `.env.example` para decidir
qué proveedor usar — requeriría exponerla como `NEXT_PUBLIC_AI_PROVIDER`
para que el código de cliente (`document-extractor.ts`, que corre en
el navegador porque necesita Dexie) supiera cuál elegir.
Decisión: `src/ai/ai-service.ts` es el único punto de entrada de IA de
toda la app. Siempre invoca primero `geminiAiProvider`, que hace
`fetch()` al Route Handler server-side
(`src/app/api/ai/extract-document/route.ts`). Si el servidor responde
503 con `error: "not_configured"` (falta la key — no es un error real),
`ai-service.ts` cae en silencio a `mockAiProvider`, sin loguear como si
fuera una falla. Cualquier otro error de Gemini también cae a mock,
pero sí se loguea con `console.warn` porque ahí sí sería una falla real
a investigar.
Alternativas: (a) variable `NEXT_PUBLIC_AI_PROVIDER` explícita —
descartada porque duplica la fuente de verdad (¿la variable dice mock
pero la key sí existe?) y expone al build una decisión que el servidor
ya puede resolver por sí solo; (b) proveedor "auto" que decida en el
servidor y el cliente solo reciba el resultado ya resuelto — más
correcto a largo plazo pero significa que `document-extractor.ts` ya
no podría orquestar localmente (Zod, guardrails) sin un roundtrip
extra; se prefirió mantener la orquestación en el cliente y resolver
"qué proveedor" con el intento real, no con una bandera separada.
Consecuencias: nunca hay que recordar cambiar una variable de entorno
de cliente cuando se agrega/quita la key — sencillamente empieza a
usarse Gemini en cuanto `GEMINI_API_KEY` existe en el servidor. El
costo es una llamada de red "de prueba" a `/api/ai/extract-document`
incluso cuando se sabe de antemano que no está configurada — aceptable
porque es local (mismo origen) y solo ocurre cuando el usuario pulsa
"Procesar con IA" explícitamente, nunca en segundo plano.

## ADR-011 — "Push" de M7 es notificación local (Notification API + SW), no push remoto real

Fecha: 2026-08-10
Estado: Aceptada
Contexto: el master doc pide "push si el navegador lo soporta"
(sección 31/57) para recordatorios. Push remoto real (que la app
reciba un aviso con la pestaña cerrada) requiere un servidor que envíe
vía Web Push (VAPID keys, endpoint de suscripción, y normalmente
Firebase Cloud Messaging) — no existe ese servidor todavía (bloqueo
externo, igual que Firebase/Gemini, ver `docs/PROGRESS.md`).
Decisión: `src/features/notifications/` implementa notificaciones
_locales_: `usePushPermission` pide permiso de `Notification`,
`useReminderPushWatcher` observa el Centro de Prioridades mientras la
app está abierta y llama a `registration.showNotification()` (vía
Service Worker, no `new Notification()` directo — más confiable en
móvil) la primera vez que un pendiente entra en "ahora". Se agregó un
listener `notificationclick` en `src/app/sw.ts` que enfoca/abre la app
en `/reminders`. Todo esto es 100% client-side, sin servidor, sin
VAPID keys, y se apaga solo (`unsupported`) donde el navegador no
soporta `Notification`/`serviceWorker` (ej. iOS Safari fuera de PWA
instalada).
Alternativas: (a) esperar a tener VAPID keys/servidor antes de
construir nada de M7-04 — descartado porque el master doc pide no
bloquear desarrollo por credenciales faltantes, y la notificación
local sí es una función real y útil hoy, no un mock; (b) usar `new
Notification()` sin Service Worker — más simple pero notoriamente poco
confiable en Android/Chrome y no funciona en absoluto en iOS PWA.
Consecuencias: esto NO despierta la app si está completamente cerrada
o el dispositivo llevaba horas sin abrirla — esa es la diferencia real
con push remoto, y se documenta explícitamente en el código
(`use-push-permission.ts`) y en `/settings/notifications` para no
generar una expectativa falsa en el usuario. Migrar a push remoto real
más adelante no rompe esta capa: `showReminderNotification()` seguiría
siendo el mismo punto de salida, solo cambiaría quién lo dispara (un
`push` event del SW en vez de `useReminderPushWatcher`).

**Parcialmente superada por ADR-015**: el bloqueo de VAPID keys/
servidor ya no existe — hay push remoto real para el caso reactivo
(otro cuidador registra algo). Esta notificación local sigue siendo la
única cobertura para el caso proactivo (un pendiente que se vuelve
"ahora" sin que nadie sincronice nada nuevo) — ver ADR-015 para el
alcance exacto de qué quedó cubierto y qué no.

## ADR-012 — Invitaciones de familia como "dispositivo compartido", no multi-dispositivo real

Fecha: 2026-08-10
Estado: Aceptada
Contexto: sección 40 del master doc pide cuidadores, roles, permisos e
invitaciones. Sin Firebase configurado (bloqueo externo, ver
`docs/PROGRESS.md`), no existe backend que sincronice una invitación
entre dos dispositivos físicos distintos — eso requeriría Firestore
real. La sección 46 (privacidad) sí describe un escenario que SAMMY
puede soportar hoy sin backend: "Dispositivo confiable" — varios
cuidadores usando el mismo dispositivo/navegador.
Decisión: `CaregiverRecord`/`InvitationRecord` (schema v6) modelan el
caso real y completo de "un dispositivo, varias sesiones locales":
cada persona tiene su propio `sammy_local_user_id` en `localStorage`
(ya existente desde M1), pero comparten la misma base Dexie (mismo
`familyId`/`babyId`). Una invitación se identifica por su propio `id`
(no un campo `code` separado) y se comparte como URL `/join/<id>` —
quien la abre en esa sesión local crea su `CaregiverRecord` y la
invitación queda consumida (un solo uso). `useCurrentCaregiver()`
resuelve el rol/permisos efectivos del usuario activo; si la familia
todavía no tiene ningún `CaregiverRecord` (familias creadas antes de
M8, o el fixture demo, que no declara "quién" lo usa), el usuario del
dispositivo actual se trata como Owner implícito — es la única persona
usando esos datos, negarle acceso sería peor que asumir lo obvio.
Alternativas: (a) simular multi-dispositivo con Firestore falso —
descartado, generaría falsa confianza en algo que no funciona sin
backend real; (b) bloquear todo M8 hasta que exista Firebase — viola
la regla de no bloquear desarrollo por credenciales faltantes, y el
caso "dispositivo compartido" es genuinamente útil hoy (ej. ambos
padres en la misma tablet).
Consecuencias: `docs/PROGRESS.md` documenta explícitamente que la
sincronización multi-dispositivo real de invitaciones queda pendiente
de Firebase. El modelo de datos (`CaregiverRecord`/`InvitationRecord`/
`PermissionArea`) no cambia cuando eso llegue — solo cambia cómo un
`InvitationRecord` se vuelve visible en un segundo dispositivo (hoy:
compartiendo la URL manualmente; con Firestore: sincronizado
automáticamente).

## ADR-013 — Sonidos de Calma sintetizados con Web Audio API, sin archivos de audio

Fecha: 2026-08-10
Estado: Aceptada
Contexto: sección 35 del master doc pide ruido blanco, lluvia,
latidos, océano y ambiente, con la restricción explícita "usar audios
propios/libres de uso... no descargar contenido con copyright sin
licencia". No hay assets de audio en el repo (`public/sounds/` no
existe) y no hay forma de obtener audio de terceros con licencia clara
sin intervención del usuario.
Decisión: `src/lib/audio/noise-synth.ts` genera los 5 sonidos en vivo
con Web Audio API (`AudioContext`, `BufferSource` con ruido blanco
propio, filtros, osciladores) — cero archivos, cero descargas, "audio
propio" en el sentido más literal posible. Funciona offline por
construcción, no por caché.
Alternativas: (a) pedirle al usuario que suba sus propios archivos de
audio — más trabajo de UX para un M9 que debe funcionar desde el
primer uso; (b) generar los buffers en un Web Worker — innecesario
para 5 sonidos de esta complejidad.
Consecuencias — **bug real de entorno de pruebas encontrado por
E2E**: el WebKit que empaqueta Playwright (proyecto `mobile-safari`)
no expone `AudioContext` ni `webkitAudioContext` en absoluto —
confirmado con `page.evaluate` directo, sin pasar por el código de
SAMMY. Esto es una limitación del build de WebKit de Playwright para
pruebas headless, no de Safari real (que soporta `AudioContext` sin
prefijo desde 14.1). Se mantiene el fallback a `webkitAudioContext`
(correcto para Safari real, inofensivo aquí) y se maneja como un
error real y recuperable: `playCalmSound()` puede lanzar, la UI lo
captura y muestra un mensaje claro sin crear una `CalmSessionRecord`
fantasma (el registro solo se crea DESPUÉS de que la reproducción
arrancó con éxito). `tests/e2e/calm.spec.ts` saltea (`test.skip`) los
casos que requieren audio real cuando detecta que el navegador no lo
soporta, y prueba el camino de error de forma determinística
forzando la ausencia de `AudioContext` vía `page.addInitScript` en
cualquier navegador — así el fallback se prueba de verdad sin
depender de que un runner específico carezca de audio por casualidad.

## ADR-014 — jsPDF client-side para los reportes, un solo renderer genérico

Fecha: 2026-08-10
Estado: Aceptada
Contexto: sección 39/M10 del master doc pide 3 reportes en PDF
(consulta, crecimiento, seguimiento) con la leyenda Registrado/
Indicado/Estimado. SAMMY es offline-first — un reporte generado en un
servidor requeriría subir datos médicos a un backend que no existe
(bloqueo de Firebase) y rompería "todo se genera en este dispositivo".
Decisión: `jspdf` (MIT, sin dependencias de servidor) genera el PDF
enteramente en el cliente. En vez de 3 módulos de renderizado
duplicados, `src/domain/reports/*` produce un modelo de documento
genérico y puro (`ReportDocument` — secciones de texto/tabla/gráfico,
cada bloque de texto opcionalmente marcado con `provenance`) y
`src/lib/pdf/render-report.ts` es el único renderer, acoplado a jsPDF
a propósito para que el resto del código no lo esté. El gráfico de
peso se dibuja a mano con primitivas de jsPDF (`line`/`circle`), sin
canvas ni librería de gráficos adicional — 2 puntos como mínimo, nunca
interpola un valor faltante.
Alternativas: (a) generar el PDF en un endpoint server-side (como el
extractor de IA de M6) — descartado porque no hay razón para mandar
datos médicos a un servidor cuando todo el cálculo ya ocurre en el
cliente; (b) una librería de PDF con motor de layout más rico
(react-pdf, pdfmake) — más peso de bundle para 3 reportes de una
página each, jsPDF es suficiente y ya ampliamente usado en producción.
Consecuencias: agregar un cuarto tipo de reporte es escribir un nuevo
`build*ReportContent()` puro (testeable sin jsPDF, ver
`tests/unit/consultation-report.test.ts` como plantilla) — el renderer
no cambia. Confirmado que jsPDF funciona igual en Chromium y en el
WebKit de Playwright (a diferencia de Web Audio, ADR-013) vía
`tests/e2e/reports.spec.ts`, que descarga un PDF real en ambos.

## ADR-015 — Push remoto real es reactivo (disparado por sync), no un cron proactivo

Fecha: 2026-08-12
Estado: Aceptada
Contexto: ADR-011 documentó push local (app abierta) y dejó push
remoto real como bloqueo externo por falta de VAPID keys/servidor. El
usuario ya proveyó las claves VAPID (`docs/PROGRESS.md`); faltaba solo
el servidor. Un push remoto "completo" tiene dos disparadores posibles:
(a) reactivo — algo cambia (otro cuidador registra un recordatorio) y
se notifica a los demás de inmediato; (b) proactivo — un job periódico
revisa qué está por vencer y notifica aunque nadie haya tocado nada.
(b) requiere un disparador programado (Vercel Cron o una Cloud
Function agendada) que a su vez requiere una decisión de hosting/plan
que todavía no se tomó (`docs/DEPLOYMENT.md`, sección Hosting sigue
pendiente) — no es solo código, es una dependencia externa real.
Decisión: construir SOLO (a) ahora. `src/lib/push/web-push-client.ts`
(wrapper server-only sobre `web-push`, mismo patrón de
"sin credenciales, no-op" que `src/lib/firebase/admin.ts`) +
`src/app/api/push/subscribe` (guarda la suscripción del navegador,
verificada contra el ID token de Firebase Auth y la membresía real de
la familia) + `src/app/api/push/notify` (envía a los demás cuidadores
de la familia, excluyendo al autor del cambio, podando suscripciones
expiradas que respondan 404/410). `src/sync/transport.ts` dispara
`notify` de forma best-effort después de un push exitoso de un
`ReminderRecord` — nunca bloquea ni rompe la sincronización si el push
remoto falla (misma filosofía que el resto del transport: un fallo de
un efecto secundario no debe tumbar la operación principal).
`pushSubscriptions` en Firestore es explícitamente `allow read, write:
if false` para el cliente — solo el Admin SDK (estas dos rutas) la
toca, nunca `firestoreTransport`/`pull-sync` (no es una entidad de
dominio, es infraestructura por-dispositivo).
Alternativas: (a) esperar a tener hosting/cron decidido antes de
construir nada de M7-P1-a — descartado, el caso reactivo es real y
útil hoy sin esa dependencia, igual que ADR-011 decidió no esperar por
VAPID keys en su momento; (b) Firebase Cloud Messaging en vez de Web
Push estándar — descartado, exige un SDK cliente adicional
(`firebase/messaging`) y sigue necesitando el mismo disparador
proactivo/programado para el caso (b), así que no resuelve la
dependencia de hosting/cron, solo cambia el protocolo de envío.
Consecuencias: un recordatorio que se vuelve "ahora" por el simple
paso del tiempo (sin que nadie sincronice nada) sigue sin generar push
remoto — ver ADR-011 para la cobertura local que sí existe mientras
tanto. Documentado explícitamente en `docs/PROGRESS.md` como el gap
restante de M7, no fingido como resuelto. Migrar a (b) más adelante no
rompe nada de esto: `sendWebPush()` seguiría siendo el mismo punto de
envío, solo cambiaría quién lo dispara (un cron en vez de
`transport.ts`).

## ADR-016 — Detector de llanto real: YAMNet vía MediaPipe Tasks, autoalojado

Fecha: 2026-08-12
Estado: Aceptada
Contexto: sección 36 del master doc pedía un `CryDetectionProvider`
real, sin especificar qué modelo — decisión bloqueada hasta investigar
opciones concretas (M9-P1-a, `docs/PROGRESS.md`). Se investigaron y
descartaron: (a) modelos que clasifican la RAZÓN del llanto (ej.
`foduucom/baby-cry-classification` en Hugging Face) — resuelven un
problema distinto al que pide la interfaz (`CryDetectionEvent` es
binario: "posible llanto" + confidence, no una razón), con accuracy
real reportada de ~38.5% y sin ruta a navegador (Python/joblib); (b)
repos académicos de detección de llanto — código de investigación en
Python/Keras, sin build para navegador, sin mantenimiento visible; (c)
APIs comerciales en la nube (ChatterBaby, Zoundream, etc.) —
contradicen "no enviar audio crudo a nube por defecto" y agregan un
costo recurrente + dependencia externa que ningún otro feature de
SAMMY tiene.
Decisión: YAMNet (Google, Apache 2.0) — un clasificador de audio de
propósito general con 521 clases de AudioSet, una de ellas "Baby cry,
infant cry" — corriendo on-device vía `@mediapipe/tasks-audio`
(paquete oficial de Google, Apache 2.0, mantenido activamente).
`src/lib/cry-detection/yamnet-provider.ts` implementa
`CryDetectionProvider`: captura PCM crudo del micrófono vía Web Audio
(`ScriptProcessorNode`, ver el propio archivo para el porqué de esa
elección sobre `AudioWorklet`), clasifica ventanas de ~1s, y exige 2
ventanas seguidas por encima del umbral antes de disparar una
detección (mitiga falsos positivos de un modelo no entrenado
específicamente para esto).

**Bug real encontrado al construir esto**: la URL "oficial" que
documentan los tutoriales de TensorFlow Hub para cargar YAMNet en
TensorFlow.js (`tfhub.dev/google/tfjs-model/yamnet/tfjs/1`) **ya no
funciona** — confirmado en vivo con `curl`, no en teoría. Google migró
el hosting de TF Hub a Kaggle Models; el enlace ahora redirige a un
endpoint de Kaggle que exige autenticación. Hasta la propia guía
oficial de MediaPipe para Audio Classifier en la web
(`developers.google.com/edge/mediapipe/...`) referencia una URL
`.tflite` de ese mismo dominio que también devuelve 404 hoy. La única
URL que se verificó funcionando de verdad (HTTP 200 real) fue
`storage.googleapis.com/mediapipe-models/audio_classifier/yamnet/float32/1/yamnet.tflite`
— el bucket público específico de MediaPipe, no el de TF Hub general.

Por eso el wasm runtime de `@mediapipe/tasks-audio` (`public/mediapipe/wasm/`,
copiado literal de `node_modules/@mediapipe/tasks-audio/wasm/`) y el
modelo (`public/mediapipe/yamnet.tflite`, ~4.1MB, descargado de la URL
verificada arriba) quedan **autoalojados en el repo**, no cargados de
un CDN externo en cada uso — evita repetir el mismo tipo de sorpresa
si Google vuelve a mover el hosting, y deja que el Service Worker los
cachee para uso offline real.

**Trade-off de privacidad, aceptado explícitamente por el usuario del
proyecto, no un descuido**: el aviso de privacidad del propio paquete
dice que el audio nunca sale del dispositivo, pero MediaPipe Tasks sí
manda a Google métricas anónimas de rendimiento/uso de la librería —
sin ninguna opción documentada para desactivarlo (hay un issue abierto
sin resolver pidiendo esa opción en el repo de MediaPipe). Se
consideró seguir buscando una ruta 100% sin telemetría (reconstruir
los pesos de YAMNet en formato TensorFlow.js puro, sin el wrapper de
MediaPipe) pero se descartó por ahora: la ruta de conversión oficial
depende de la misma infraestructura de Google que ya se vio rota una
vez en esta misma investigación, y `@tensorflow/tfjs-tflite` (la
alternativa que sí evitaría MediaPipe) lleva 3 años sin publicar una
versión — no es una base responsable para una feature de producción.
Documentado en `docs/SECURITY.md` y comunicado al usuario final en el
texto de consentimiento antes de activar el micrófono.
Alternativas: ver "Contexto" arriba para las descartadas antes de
llegar a YAMNet.
Consecuencias: la detección puede confundir otros sonidos agudos con
llanto (YAMNet no fue entrenado solo para bebés) — el
`CryDetectionEvent.confidence` sigue documentado como "nunca certeza
clínica" en `types.ts`, y la UI nunca lo presenta como diagnóstico. Si
en el futuro Google agrega una forma de desactivar la telemetría, o
aparece una ruta de conversión a TensorFlow.js puro que no dependa de
infraestructura frágil, migrar es solo cambiar
`yamnet-provider.ts` — la interfaz `CryDetectionProvider` no cambia.

## ADR-017 — "Tu compañero": 4 logros fijos, XP determinístico, id idempotente

Fecha: 2026-08-12
Estado: Aceptada
Contexto: la sección 39 del master doc ("ACOMPAÑANTE / GAMIFICACIÓN")
nunca se mapeó a ninguno de los 13 milestones (M0–M12) — quedó fuera
del backlog por completo hasta que el usuario señaló que
`Notas/2./3. INTERFAZ VISUAL` muestran una pantalla "Tu compañero"
completa (nivel/XP, logros) que nunca se construyó. El placeholder en
`src/app/(app)/profile/page.tsx` ("El acompañante... llegan junto con
Calma (M9)") confirma que se sabía que faltaba.
Decisión: 4 logros fijos y permanentes una vez desbloqueados —
`first_entry`, `week_streak`, `all_caught_up`, `explorer`
(`src/domain/companion/achievement-catalog.ts`) — elegidos porque cada
uno tiene una señal real y verificable sin inventar datos ("logros por
constancia de registros" y "por completar seguimientos", tal cual pide
la sección 39), y ninguno menciona ni depende de medicamentos
("nunca gamificar administración de medicamentos"). Una vez
desbloqueado, un logro nunca se revoca — no existe ninguna lógica que
lo quite (`evaluateAchievements()` solo decide qué desbloquear, nunca
qué "des-desbloquear") — cumple "sin castigar al usuario" y "sin
rachas que generen culpa" de forma estructural, no solo por
convención.
Nivel/XP (`src/domain/companion/level.ts`) es una fórmula pura,
determinística y sin tope — "puramente cosmético" tal cual el master
doc, no afecta ninguna otra parte de la app.
`src/db/repositories/achievement-repository.ts` usa un id
DETERMINÍSTICO (`{babyId}_{key}`) en vez del ULID que genera
`create-repository.ts` genérico — necesario porque `useCompanion`
reevalúa en cada cambio de Dexie (cualquier registro nuevo dispara un
recálculo de `useLiveQuery`) y debe poder intentar "desbloquear" el
mismo logro muchas veces sin duplicarlo nunca; también hace que el
mismo logro sincronizado desde dos dispositivos aterrice en el MISMO
doc de Firestore en vez de generar un conflicto de sync sin sentido
(ver `src/sync/pull-sync.ts`, M8-P1-b).
**Bug real encontrado en vivo, no en teoría** (E2E en mobile-safari,
`tests/e2e/companion.spec.ts`): la primera versión de `all_caught_up`
exigía solo `pendingReminders === 0` — trivialmente cierto para
CUALQUIER usuario nuevo que nunca tuvo un recordatorio, así que se
desbloqueaba junto con `first_entry` en la primerísima acción,
vaciando de sentido el logro (y además causando una corrida entre dos
escrituras casi simultáneas a `achievements` que el test en chromium
pasó por una carrera favorable y el de mobile-safari no). Corregido
exigiendo `totalReminders > 0` además de cero pendientes — "te pusiste
al día" ahora requiere haber tenido algo de qué ponerse al día.
Alternativas: (a) dejar la sección 39 sin implementar hasta un
milestone dedicado — descartado, el usuario señaló el gap
explícitamente y la pantalla ya tiene su placeholder esperando; (b)
rachas con estado "en riesgo"/"rota" — descartado, contradice
textualmente "sin rachas que generen culpa" de la sección 39.
Consecuencias: agregar un quinto logro es solo una entrada nueva en
`ACHIEVEMENT_CATALOG` + una condición en `evaluateAchievements()` —
ninguna migración de schema (`AchievementRecord` ya existía desde M2,
sin usar hasta ahora).
