# SAMMY Progress

> Fuente de verdad del estado del proyecto. Actualizar al terminar
> cada tarea (sección 63/80 del master doc). Leer antes de trabajar.

## Milestone actual

**Ninguno — M0 a M12 cerrados.** Los 13 milestones del master doc
están implementados, probados y documentados. SAMMY es una app
completa y funcional en modo 100% local, y desde esta ronda también
tiene Gemini real y Firebase Auth + sync bidireccional (push Y pull)
verificados contra credenciales reales del usuario (ver "Backlog de
credenciales reales (cerrado)"). **No se declara "V1 completa"**:
`docs/RELEASE_CHECKLIST.md` tiene casillas sin marcar a propósito
(reglas de Firestore actualizadas localmente pero pendientes de un
nuevo `firebase deploy` del usuario, Storage sin desplegar, UI de
resolución manual de conflictos sin construir) hasta que el usuario
haga el último paso que le corresponde y se decida invertir en el
resto del backlog P2.

## En curso

- Ninguna tarea en curso. El backlog P1 accionable (sin bloqueo externo) se cerró completo — ver "Backlog P1 post-M12 (cerrado)". Lo que queda en "Pendientes P1" son bloqueos genuinos de credenciales/entorno; retomarlos en cuanto el usuario provea lo correspondiente. Pendientes P2 sigue disponible como siguiente trabajo no bloqueante.

## Pendientes P0

- Ninguno. Todos los P0 de M0–M12 están cerrados (ver "Terminadas" de cada milestone abajo).

## Pendientes P1

El usuario proveyó credenciales reales (Gemini, Firebase, VAPID),
referencias visuales para las mascotas faltantes, y desplegó las
reglas de Firestore/Storage él mismo (`firebase login` +
`firebase deploy`) — ver "Backlog de credenciales reales (cerrado)"
abajo para el detalle completo, incluyendo la verificación end-to-end
real de sync (push) contra el proyecto ya en producción. Quedan:

- [x] M7-P1-a — **Push remoto real, implementado (ADR-015)**: cuando un cuidador registra/actualiza un recordatorio, los DEMÁS cuidadores de la familia reciben push real aunque tengan la app cerrada. Ver "Terminadas" abajo para el detalle completo. Alcance que queda sin cerrar (documentado, no fingido): el caso PROACTIVO (un recordatorio que se vuelve "ahora" sin que nadie sincronice nada) sigue sin push remoto — requeriría un cron, bloqueado en la decisión de hosting (Pendientes P2)
- [ ] M8-P1-b — **Redeploy pendiente**: push Y pull están implementados y probados (`src/sync/transport.ts` + `src/sync/pull-sync.ts`, ver "Terminadas" abajo). Al construir pull-sync se encontró que `firebase/firestore.rules` bloqueaba el propio flujo de unirse a una familia desde un dispositivo nuevo (`invitations` solo permitía lectura a quien YA era miembro — quien se une por definición todavía no lo es). Se corrigió el archivo de reglas (`allow get` para cualquier usuario autenticado con el enlace exacto, `allow list` sigue exigiendo membresía), pero **necesita el mismo paso manual que la vez anterior** — `firebase deploy --only firestore:rules` — para que tome efecto en el proyecto real; el archivo local ya lo tiene, el desplegado en producción todavía no. El mismo redeploy también lleva la regla nueva de `pushSubscriptions` (M7-P1-a)
- [x] M9-P1-a — **Modelo real de clasificación de llanto, implementado (ADR-016)**: `CryDetectionProvider` ahora usa YAMNet on-device vía `@mediapipe/tasks-audio`, no un mock. Ver "Terminadas" abajo para el detalle completo, incluyendo el bug real de hosting encontrado (URLs de TF Hub rotas por la migración a Kaggle) y el trade-off de privacidad aceptado (telemetría anónima de MediaPipe, nunca el audio).

## Pendientes P2

- [ ] Gap residual de M11-P1-a (ver "Terminadas"): servir el documento REAL ya cacheado en una recarga offline (en vez de caer al fallback `/offline`, que sí siempre funciona) sigue siendo intermitente en el entorno de pruebas local (Playwright + Chromium en Windows) — causa exacta no identificada pese a instrumentación directa dentro del propio Service Worker. No bloquea nada (el usuario nunca ve un error roto, en el peor caso ve la pantalla de "Sin conexión" en vez del contenido exacto que ya había visitado) pero queda documentado para retomar si aparece una forma de depurar el Service Worker con más profundidad
- [ ] Reglas verificadas contra el Firebase Emulator local (Java no disponible en este entorno) — ya no es crítico: las reglas están verificadas contra el proyecto real en producción (ver abajo), pero correrlas también contra el emulador daría una red de seguridad adicional antes de cambios futuros a `firestore.rules`
- [ ] Push remoto PROACTIVO (M7-P1-a, resto): un recordatorio que se vuelve "ahora" por el simple paso del tiempo, sin que nadie sincronice nada nuevo, no genera push remoto todavía (ver ADR-015) — requeriría un disparador programado (Vercel Cron o Cloud Function agendada), que depende de la decisión de hosting en `docs/DEPLOYMENT.md` (sección 3, sin decidir). El caso reactivo (algo cambia → se avisa) ya está cerrado

## Terminadas

- [x] M0-01 — `git init`, `.gitignore`, commit inicial preservando `Notas/`
- [x] M0-02 — Scaffold Next.js 16 App Router + TypeScript estricto + Tailwind v4 (`src/`, alias `@/*`)
- [x] M0-03 — Estructura de carpetas completa (`docs/`, `public/{brand,mascots,sounds,icons}/`, `src/{app,components,features,lib,db,sync,ai,domain,hooks,stores,styles,test}/`, `scripts/`, `tests/{unit,integration,e2e,security}/`, `firebase/`)
- [x] M0-04 — Assets de marca extraídos de `Notas/1.` sin degradar el original (logo lockup, ícono maestro, 4 mascotas contextuales) + set completo de íconos PWA generado
- [x] M0-05 — Design tokens claro/oscuro muestreados de `Notas/2.`/`Notas/3.` en `src/app/globals.css` (`@theme inline`, Tailwind v4)
- [x] M0-06 — PWA base: `manifest.ts`, `sw.ts` (Serwist), `/offline` fallback, registro de service worker, `next.config.ts` (ADR-001: webpack en vez de Turbopack)
- [x] M0-07 — `tsconfig.json` estricto (+`noUncheckedIndexedAccess`) y `tsconfig.worker.json` para el service worker
- [x] M0-08 — Infra de testing: Vitest (+jsdom+fake-indexeddb+Testing Library), Playwright, Prettier
- [x] M0-DOCS — `CLAUDE.md` y los 11 documentos de `docs/*` (`PRODUCT`, `ARCHITECTURE`, `DESIGN_SYSTEM`, `DATA_MODEL`, `AI_SAFETY`, `SECURITY`, `OFFLINE_SYNC`, `DECISIONS`, `RISKS`, `QA`, `RELEASE_CHECKLIST`, este archivo)
- [x] M0-09 — Reglas Firestore/Storage placeholder deny-by-default (`firebase/firestore.rules`, `firebase/storage.rules`, `firebase/firestore.indexes.json`, `firebase.json`) + adapters `src/lib/firebase/{client,admin,config}.ts` (degradan a null sin credenciales)
- [x] M0-10 — `scripts/quality-gate.mjs` (format:check→lint→typecheck→test→test:integration→build, `--e2e` opcional) y registra el resultado en `docs/QA.md`
- [x] M0-11 — `scripts/stop-gate.mjs` + `scripts/stop-hook.mjs` + Stop hook en `.claude/settings.json` (respeta `stop_hook_active`, probado con pipe-test manual — **el usuario debe abrir `/hooks` una vez o reiniciar** para que el watcher recargue `.claude/settings.json`, creado después de iniciar esta sesión)
- [x] M0-12 — Primer smoke test unit (`tests/unit/firebase-config.test.ts`), integration (`tests/integration/db-client.test.ts`) y E2E (`tests/e2e/smoke.spec.ts`) — 4/4 unit+integration en verde
- [x] M0-13 — Dexie skeleton v1 (`src/db/schema.ts`, `src/db/client.ts`) con tests de integración reales (fake-indexeddb)
- [x] M0-14 — Subagentes (`.claude/agents/*`): product-architect, ui-reviewer, backend-security, offline-sync, ai-safety, test-reviewer
- [x] M0-15 — README.md real (reemplazado el de create-next-app)
- [x] M0-16 — `scripts/seed-demo.mjs` genera fixture demo con "Samuel" (v1: family+baby; se expande en M2)
- [x] Verificación manual: `npm run typecheck`, `npm run lint`, `npm run build` pasan; `npm run dev` sirve `/`, `/manifest.webmanifest`, `/offline` correctamente
- [x] M1-01 — Wordmark "SAMMY" (`src/components/brand/wordmark.tsx`) + bottom nav (`src/components/nav/bottom-nav.tsx`, ADR-006: iconografía line-art en vez de mascotas recortadas)
- [x] M1-02 — Layout `(app)` responsive (mobile-first, `max-w-lg`/`md:max-w-2xl`, safe-area insets)
- [x] M1-03 — Rutas `/today /history /health /profile /register /register/[category] /settings` navegables con estados vacíos honestos (no placeholders de desarrollo)
- [x] M1-04 — Onboarding completo (`src/features/onboarding/onboarding-wizard.tsx`): bienvenida → bebé/etapa → preferencias → privacidad/offline → confirmación, escribe Family+Baby reales en Dexie
- [x] M1-05 — `AuthProvider` (`src/features/auth/auth-context.tsx`): Firebase Auth real si está configurado, o sesión local persistida en `localStorage` sin bloquear el modo demo
- [x] M1-06 — Toggle de tema real (sistema/claro/oscuro) en `/settings` vía `next-themes`, persistente entre recargas
- [x] M1-07 — E2E de shell (`tests/e2e/onboarding-shell.spec.ts`): onboarding completo → `/today` → navegación por los 5 destinos del bottom nav, en chromium y mobile-safari
- [x] M1-08 — Repositorios iniciales `src/db/repositories/{family,baby}-repository.ts` + `src/db/envelope.ts` (ULID, deviceId) — base que M2 extiende a todas las entidades
- [x] Verificación manual en navegador real (Chrome, claude-in-chrome): onboarding → Hoy con "Samuel" → Historia/Salud/Perfil/Registrar → modo oscuro fiel a `Notas/3.` → recarga completa conserva perfil y tema (offline-first confirmado)
- [x] `npm run quality -- --e2e` PASS completo (format, lint, typecheck, unit, integration, E2E ×2 navegadores, build) — 2026-08-10
- [x] M2-01 — Esquema Dexie v2 completo (`src/db/schema.ts`): 19 entidades de dominio + `syncQueue`, migración incremental desde v1
- [x] M2-02 — Fábrica de repositorios (`create-repository.ts`, ADR-007) + 11 repositorios concretos (family, baby, sleep, feeding, diaper, pumping, symptom, growth, consultation, exam, reminder)
- [x] M2-03 — `syncQueue` con backoff exponencial puro (`src/sync/backoff.ts`), idempotencia (delete-on-sync) y tombstones (`deletedAt`, nunca hard-delete) en `src/sync/`
- [x] M2-04 — `useOnlineStatus` (`useSyncExternalStore`) + `SyncManager` dispara `processSyncQueue()` al reconectar; `isSyncAvailable()` evita marcar "failed" cuando simplemente no hay backend
- [x] M2-05 — `scripts/seed-demo.mjs` expandido: sueño, alimentación, pañales, peso, consulta pediátrica, examen (hemograma) y recordatorios para "Samuel"; `src/db/seed/load-demo-fixture.ts` (ADR-008) + botón "Usar datos demo" real en onboarding
- [x] M2-06 — Tests de integración: creación→cola→pending, sync exitoso, error de red con backoff respetado, fallo permanente sin reintento infinito (`sync-queue.test.ts`), CRUD+tombstone+enqueue (`family-repository.test.ts`). Conflicto multi-dispositivo y token expirado quedan documentados como pendientes hasta que exista `firestoreTransport` real (ver Pendientes P2)
- [x] `predev`/`prebuild`/`postinstall` regeneran el fixture demo automáticamente (el JSON generado no se versiona)
- [x] Verificación manual en navegador real: "Usar datos demo" desde onboarding → `/today` muestra "Samuel · 4 meses · Día 122" calculado correctamente desde el fixture
- [x] `npm run quality -- --e2e` PASS completo tras M2 — 2026-08-10
- [x] M3-01 — Today real: banner de sesión de sueño activa + "Última alimentación" + estadísticas reales "Hoy hasta ahora" (sueño/alimentaciones/pañales/extracción), calculadas por `src/domain/timeline/today-stats.ts` (puro, testeado)
- [x] M3-02 — Formularios de registro rápido reales: `/register/{sleep,feeding,diaper,pumping,symptom,note}` (rutas estáticas que ganan sobre el fallback `[category]` — `medication/growth/consultation/exam/vaccine/document` siguen en el placeholder hasta M5/M6)
- [x] M3-03 — Sesión de sueño activa: iniciar siesta/nocturno, tarjeta "Durmiendo — toca para finalizar" en `/today` y `/register/sleep`, timer que se actualiza cada 30s
- [x] M3-04 — Historia/timeline real (`src/domain/timeline/`, puro y testeado): merge de 6 fuentes, agrupado por día local, 7 chips de filtro
- [x] M3-05 — Undo real (no solo prometido): cada formulario muestra confirmación con "Deshacer" que borra el registro recién creado antes de salir. Timestamps editables/backfill quedan pendientes (P1) — hoy los formularios registran "ahora mismo"
- [x] `src/db/schema.ts` v3: tabla `events` (nota/evento genérico) + `note-repository.ts`
- [x] **Bug real encontrado y corregido**: `useLiveQuery` no distingue "cargando" de "resuelto a `undefined`" — cuando el querier podía devolver `undefined` como resultado válido ("sin sesión activa"), la UI se quedaba en el skeleton de carga para siempre. Corregido centralizando la consulta en `src/features/sleep/use-active-sleep-session.ts`, que resuelve a `null` (no `undefined`) cuando no hay sesión. Encontrado navegando la app real en Chrome, no solo por los tests.
- [x] E2E nuevo (`tests/e2e/quick-register.spec.ts`): registrar pañal → aparece en Historia; iniciar/finalizar sueño reflejado en Today e Historia; deshacer elimina el registro
- [x] `playwright.config.ts`: workers limitados a 4 + 1 reintento local (mitiga flakiness de webkit bajo contención de recursos, ver `docs/RISKS.md`)
- [x] Verificación manual en navegador real: registrar sueño (con undo), ver banner activo en Today, finalizar sueño, ver todo reflejado en Historia con filtros funcionando
- [x] `npm run quality -- --e2e` PASS completo tras M3 (12/12 E2E en chromium + mobile-safari) — 2026-08-10
- [x] M4-01 — Motor de predicción de sueño (`src/domain/prediction/sleep.ts`): ventanas de vigilia medianas, duración típica por tipo (siesta/nocturno) para predecir hora de despertar cuando hay sesión activa, confidence + dataLevel + explicación, descarta huecos absurdos (>18h) y predicciones obsoletas
- [x] M4-02 — Patrones de alimentación (`src/domain/prediction/feeding.ts`): intervalo mediano entre tomas, misma disciplina de descarte de huecos/obsolescencia
- [x] `src/domain/prediction/stats.ts`: mediana, rango intercuartílico y confidence compartidos — testeados aparte (14 tests)
- [x] M4-03 — Motor de prioridades (`src/domain/priority/priority-engine.ts`, sección 55): urgencia + peso por fuente médica + peso por vencimiento + prioridad declarada, con `userPinnedWeight`/`notificationFatiguePenalty` explícitamente en 0 hasta M7/M8 (documentado en el código, no fingido)
- [x] M4-04 — Resumen diario determinístico (`src/domain/summary/daily-summary.ts`) que separa Registrado/Indicado/Estimado — motor listo y testeado; superficie de UI dedicada queda pendiente (ver Pendientes P1)
- [x] M4-05 — `/today` conectado a datos reales: tarjeta "Próximo" muestra la predicción de sueño real con badge "Estimado"; "Última alimentación" muestra la predicción de próxima toma; "Importante hoy" muestra los recordatorios reales priorizados con etiqueta "Indicado" cuando vienen de una fuente médica y píldora de urgencia (Ahora/Hoy/Próximo/Vencido)
- [x] Fixture demo enriquecido (`scripts/seed-demo.mjs`): más sesiones de sueño/alimentación para que las predicciones tengan datos suficientes desde el primer uso de "Usar datos demo"
- [x] 24 tests unitarios nuevos para los motores de M4 (stats, sleep, feeding, priority, daily-summary) — 69 tests totales en el proyecto
- [x] Verificación manual en navegador real: "Próximo" muestra "Siesta estimada: 12:36 p.m. – 01:06 p.m." con badge morado "Estimado" y confianza calculada; "Importante hoy" muestra "Realizar hemograma" (Indicado, Hoy) y "Registrar peso semanalmente" (Indicado, Próximo) desde los recordatorios reales del fixture
- [x] `npm run quality -- --e2e` PASS completo tras M4 — 2026-08-10
- [x] M5-01 — Health hub real (`/health`): 6 tiles navegables (ya no deshabilitados), "Seguimiento" con conteos reales, "Próxima consulta" + "Preparar consulta", contador de preguntas pendientes
- [x] M5-02 — Consultas: crear + listar con estado (programada/completada/cancelada/reprogramada), motivo, conclusiones
- [x] M5-03 — Exámenes: ciclo completo solicitado→programado→realizado→resultado cargado→revisado con botón de avance y alerta visual de "pendiente de revisión"
- [x] M5-04 (parcial) — Tratamientos: creación manual con texto de indicación + dosis/frecuencia/duración tal como fueron dadas — SAMMY nunca calcula. Administración diaria/cumplimiento ("Día X de Y") queda como P1 (repositorio listo, sin UI)
- [x] M5-05 — Vacunas: registro + lista
- [x] M5-06 — Crecimiento: formulario + `GrowthChart` (SVG propio siguiendo el skill de dataviz: marca fina, etiqueta directa, tooltip por punto, sin dual-axis) con selector de métrica (peso/talla/perímetro cefálico)
- [x] M5-07 (parcial) — Documentos: subida real con `LocalFileProvider`, metadatos, previsualización de imágenes, descarga — hash de archivo queda como P1
- [x] M5-08 — Preguntas para el profesional: crear + lista de pendientes/respondidas
- [x] Categorías de registro rápido de M1 (growth/consultation/exam/vaccine/document/medication) ahora redirigen a los formularios reales de M5 en vez del placeholder
- [x] `FileStorageProvider`/`LocalFileProvider` (docs/ARCHITECTURE.md, sección 5/23 del master doc) implementado sobre IndexedDB
- [x] **Bug real encontrado y corregido** (ADR-009): WebKit fallaba al guardar un `File` real en IndexedDB (`UnknownError: Error preparing Blob/File data...`) — reproducido de forma consistente por `tests/e2e/health.spec.ts` en el proyecto `mobile-safari`, invisible en Chromium. `LocalFileProvider` ahora guarda `ArrayBuffer` en vez de `Blob`/`File` directo
- [x] `playwright.config.ts`: workers serializados a 1 en local tras diagnosticar que el paralelismo alto causaba carreras de hidratación en React bajo esta máquina — ver `docs/RISKS.md`
- [x] 3 tests de integración nuevos (`health-repositories.test.ts`) + 8 E2E nuevos (`health.spec.ts`) — 72 unit+integration, 28 E2E en 2 navegadores
- [x] Verificación manual en navegador real: recorrido completo del hub de Salud, gráfica de crecimiento con datos del fixture, consulta próxima con "Preparar consulta"
- [x] `npm run quality -- --e2e` PASS completo tras M5 (28/28 E2E) — 2026-08-10
- [x] M6-01 — `src/ai/providers/types.ts` + `mock.ts`: interfaz `AiProvider` desacoplada y proveedor mock determinístico (extrae medicamentos/exámenes por regex, sin llamada externa)
- [x] M6-02 — Schema Zod `medicalDocumentExtractionSchema` (sección 26 del master doc): documentType/instructionType cerrados por enum, confidence acotado a [0,1], toda salida de un proveedor se rechaza si no valida antes de tocar el dominio
- [x] `src/ai/safety/guardrails.ts`: segunda barrera determinística (regex) contra lenguaje de diagnóstico/prescripción, independiente del prompt — defensa en profundidad si el modelo alucina contra sus propias instrucciones
- [x] M6-03 — `document-extractor.ts`: Documento → proveedor → validación Zod → borrador; nunca escribe en tablas de dominio. Sin OCR propio: texto plano se lee directo, imágenes/PDF se envían como bytes (`fileBase64`) para que el modelo multimodal los lea
- [x] M6-07 — Proveedor Gemini real (`@google/genai`, Route Handler server-side `src/app/api/ai/extract-document/route.ts`, cliente `src/ai/providers/gemini.ts`) — la API key nunca sale del servidor. **ADR-010**: `ai-service.ts` intenta Gemini primero y cae automáticamente (y en silencio si es por falta de key) al proveedor mock, así el desarrollo nunca queda bloqueado por la credencial faltante
- [x] M6-04 — UI de revisión/confirmación humana (`src/features/ai/extraction-review.tsx` + `/health/documents/[id]`): cada ítem nace sin marcar (nadie se registra sin acción explícita), es editable, muestra evidencia+confidence, y la sección de medicamentos está marcada como "confirmación obligatoria"
- [x] M6-05 — `followup-engine.ts`: crea `MedicalInstructionRecord`/`TreatmentRecord`/`ExamRecord`/`ReminderRecord` solo a partir de lo que el usuario ya aceptó, todos con `sourceDocumentId`/`sourceId` trazable de vuelta al documento
- [x] M6-06 — `summary-engine.ts`: `buildConsultationSummary` reutiliza el patrón de `daily-summary.ts` (M4) — separa registrado/indicado(tratamientos activos, instrucciones y exámenes pendientes)/síntomas notables, sin ningún llamado a IA (reglas determinísticas primero, sección 34 del master doc)
- [x] M6-08 — Tests adversariales: schema Zod rechaza confidence fuera de rango, tipos inventados y arrays faltantes (`medical-extraction-schema.test.ts`); guardrails detectan lenguaje de diagnóstico/prescripción en 3 campos distintos (`guardrails.test.ts`); mock provider nunca inventa datos sobre texto no médico o vacío (`mock-ai-provider.test.ts`); `followup-engine.test.ts` (6 casos, integración con fake-indexeddb) prueba que solo se crea lo explícitamente confirmado; `ai-service.test.ts` prueba el fallback silencioso; E2E real (`tests/e2e/ai-document-review.spec.ts`, chromium+mobile-safari) sube un documento, procesa con IA, confirma solo el medicamento y verifica que el examen no marcado nunca se creó
- [x] Documento detalle (`/health/documents/[id]`, nueva ruta) aloja "Procesar con IA" + la UI de revisión; la lista de documentos ahora enlaza a cada detalle y muestra el estado de IA (`Sin procesar/Procesando/Extraído/Falló`)
- [x] `medical-instruction-repository.ts` nuevo (la tabla `medicalInstructions` existía en el schema desde M2 pero no tenía repositorio propio)
- [x] Verificación con `npm run quality -- --e2e`: format, lint, typecheck, 103 unit+integration (20 archivos), 32 E2E (chromium+mobile-safari, 4 flaky de M5 en mobile-safari pasaron en el reintento — contención preexistente documentada en `playwright.config.ts`, no una regresión de M6), build — todo en verde
- [x] `npm run quality -- --e2e` PASS completo tras M6 — 2026-08-10
- [x] M7-02 — `/reminders`: Centro de Prioridades completo, agrupado Vencidos/Ahora/Hoy/Próximos (`priority-engine.ts` de M4 reutilizado sin cambios de contrato), con acción de completar por ítem
- [x] `src/db/schema.ts` v5: tabla `notificationPreferences` (babyId+type→inApp/push) + `notification-preference-repository.ts` (upsert, default "todo habilitado" sin preferencia guardada)
- [x] M7-01 — `/settings/notifications`: toggle "En la app"/"Aviso" por cada uno de los 9 tipos de recordatorio
- [x] `usePrioritizedReminders` ahora excluye los tipos con `inApp: false` — silenciar es de verdad, no solo bajar de posición
- [x] `priority-engine.ts`: `notificationFatiguePenalty` implementado de verdad (antes en 0/`TODO(M7)`) — dentro de un lote, repetir el mismo `type` penaliza a partir del segundo ítem (tope -6), el más urgente de cada tipo nunca se penaliza
- [x] M7-03 — Ícono de campana en `/today` enlaza a `/reminders` con badge de conteo (vencidos+ahora); "Importante hoy" gana enlace "Ver todos"
- [x] M7-04 — Notificaciones locales (ADR-011): `usePushPermission` (permiso del navegador, patrón `useSyncExternalStore` como `useHasMounted` para evitar mismatch de hidratación), `useReminderPushWatcher` (dispara `showReminderNotification` la primera vez que un pendiente entra en "ahora", respetando la preferencia `push` por tipo), listener `notificationclick` en `src/app/sw.ts`. Feature-flagged por `NEXT_PUBLIC_ENABLE_PUSH_NOTIFICATIONS`, degrada a "unsupported" sin romper nada donde no hay soporte. Esto NO es push remoto real — ver "Bloqueos externos"
- [x] Refactor: `UrgencyPill`/`URGENCY_LABEL` extraídos a `src/features/priority/urgency-pill.tsx` (antes duplicados solo en `/today`, ahora compartidos con `/reminders`)
- [x] `medical-instruction-repository.ts` ya cubierto en M6; sin pendientes nuevos de repositorios en M7
- [x] Tests: 4 casos nuevos de fatigue penalty en `priority-engine.test.ts`, `notification-preference-repository.test.ts` (5 casos de integración), `tests/e2e/reminders.spec.ts` (4 E2E reales: lista agrupada, completar, silenciar por tipo, defaults) en chromium + mobile-safari
- [x] `npm run quality -- --e2e` PASS completo tras M7 (111 unit+integration, 40 E2E) — 2026-08-10
- [x] M8-01 — `src/db/schema.ts` v6: `CaregiverRecord`/`InvitationRecord` (roles owner/caregiver/viewer, `PermissionMap` de 6 áreas — sección 40 del master doc) + `caregiver-repository.ts`/`invitation-repository.ts`
- [x] `src/domain/permissions/permission-model.ts`: `defaultPermissionsForRole`/`hasPermission` puro y testeado — owner siempre todo, caregiver ve+edita lo concedido, viewer solo ve lo concedido, nunca edita
- [x] M8-02 — Invitaciones reales por enlace de un solo uso (`/family/invite` → `/join/[id]`) — ADR-012: modelo "dispositivo compartido" (varias sesiones locales, misma base Dexie), documentado explícitamente como no-multi-dispositivo hasta que exista Firestore
- [x] Onboarding crea automáticamente el `CaregiverRecord` Owner de quien crea la familia; `useCurrentCaregiver()` trata como Owner implícito a familias sin ningún `CaregiverRecord` todavía (datos demo, familias pre-M8)
- [x] M8-03 (parcial) — Roles y permisos granulares definidos y aplicados en `/family` (invitar/revocar es Owner-only); el modelo de datos soporta las 6 áreas de la sección 40 pero el enforcement por pantalla en el resto de la app (M3/M5/M6) queda pendiente — ver M8-P1-a
- [x] M8-04 — `audit-repository.ts`: primer productor real de `auditEvents` (tabla existía desde M2 sin uso) — registra creación de familia/cuidador, invitaciones creadas, cuidadores agregados/eliminados; nunca guarda el contenido completo, solo la referencia
- [x] `/family`: lista de cuidadores + invitaciones pendientes + revocar acceso (Owner-only); `/profile` enlaza con conteo real en vez del placeholder "llega en M8"
- [x] M8-05 — Tests: 11 casos unitarios/integración (`permission-model.test.ts`, `family-repositories.test.ts`) + 4 E2E reales (`tests/e2e/family.spec.ts`, chromium + mobile-safari): el creador es Owner, invitar→unirse concede acceso, una invitación no se puede reusar, el Owner puede revocar acceso
- [x] **Bug real encontrado y corregido durante los E2E**: el mensaje tras unirse exitosamente reutilizaba el mismo título ("Invitación usada") que el caso de reintento de una invitación ya usada — confuso para quien se acaba de unir por primera vez. Separado en dos estados distintos (`joined` → "¡Listo!" / `invitation.usedAt` → "Invitación usada")
- [x] `npm run quality -- --e2e` PASS completo tras M8 (128 unit+integration, 48 E2E) — 2026-08-10
- [x] M9-01 — `src/lib/audio/noise-synth.ts`: 5 sonidos (ruido blanco, lluvia, latidos, océano, ambiente) sintetizados en vivo con Web Audio API — cero archivos de terceros, funciona offline por diseño, no por caché (sección 35 del master doc)
- [x] `src/domain/calm/sound-library.ts` + `calm-repository.ts` (`calmSessions` existía desde M2 sin repositorio propio)
- [x] M9-02 — `/calm`: reproductor con timer en vivo, selector de duración (continuo/5/15/30 min) con auto-stop
- [x] M9-03 — Feedback "¿te ayudó?" al detener una sesión, ligado a `CalmSessionRecord.helped`
- [x] `src/domain/calm/favorite-ranking.ts`: "aprendizaje de sonidos" (sección 37) — badge "Favorito" calculado por proporción de feedback positivo, nunca antes de tener al menos 2 respuestas (nunca inventa una preferencia de un solo dato)
- [x] M9-04 — `CryDetectionProvider` (`src/lib/cry-detection/`): interfaz desacoplada + `mock-provider.ts` que pide permiso de micrófono real pero nunca analiza audio (sección 36: "no simular que está funcionando en producción"), `/calm/cry-detection` con consentimiento, indicador de escucha permanente, acción "reproducir favorito"/"registrar evento", todo gateado por `NEXT_PUBLIC_ENABLE_CRY_DETECTION`
- [x] **Bug real de entorno de pruebas encontrado y corregido (ADR-013)**: el WebKit que empaqueta Playwright no expone `AudioContext` en absoluto (confirmado con `page.evaluate` directo) — no es un bug de Safari real. `playCalmSound()` ahora lanza un error capturable en vez de fallar en silencio; la UI lo muestra sin crear una `CalmSessionRecord` fantasma; el registro solo se crea después de que la reproducción arrancó con éxito
- [x] M9-05 — Tests: 8 unit/integración (`favorite-ranking.test.ts`, `calm-repository.test.ts`, `cry-detection-mock-provider.test.ts`) + 6 E2E reales (`tests/e2e/calm.spec.ts`: reproducir con timer, favorito por feedback repetido, degradación sin Web Audio forzada de forma determinística, detector de llanto deshabilitado sin flag) — 2 tests se saltan (`test.skip`, no fallan) en mobile-safari por la limitación de entorno ya documentada
- [x] `/today`: tarjeta "Calma" (icono, no mascota inventada — sección 0.12/74 del master doc, ADR-006) enlaza a `/calm`
- [x] `npm run quality -- --e2e` PASS completo tras M9 (139 unit+integration, 46 E2E ejecutados + 2 skip documentado) — 2026-08-10
- [x] M10-01/02/03 — `src/domain/reports/*`: modelo `ReportDocument` genérico (texto/tabla/gráfico, `provenance` opcional) + 3 builders puros (`consultation-report.ts` reutiliza `summary-engine.ts` de M6 sin recalcular nada, `growth-report.ts`, `followup-report.ts`)
- [x] `src/lib/pdf/render-report.ts` (ADR-014): único renderer jsPDF para los 3 reportes — 100% client-side, nunca sube datos médicos a un servidor
- [x] M10-04 — Leyenda Registrado/Indicado/Estimado dibujada en el PDF (no solo en pantalla) cuando el reporte la necesita; el reporte de crecimiento la omite honestamente porque solo contiene datos registrados
- [x] `/health/reports`: 3 tarjetas con descarga real (`jsPDF.save()`); tile "Reportes" agregado al hub de Salud
- [x] M10-05 — Tests: 18 unit (3 builders + smoke del renderer con texto/tabla/gráfico/salto de página) + 4 E2E reales que descargan un PDF de verdad y verifican el archivo (`tests/e2e/reports.spec.ts`, chromium + mobile-safari)
- [x] `npm run quality -- --e2e` PASS completo tras M10 (157 unit+integration, 58 E2E + 2 skip documentado) — 2026-08-10
- [x] M11-01 — `firebase/firestore.rules`/`firebase/storage.rules` reescritas de placeholder deny-all a reglas reales: membership vía `caregivers/{familyId}_{userId}` (ID determinístico), `hasAreaAccess()` espejo exacto de `permission-model.ts`, cada colección de dominio scoped a su área de permiso (routine/growth/health/documents), auditoría de solo lectura para el cliente. Gap documentado explícitamente en el propio archivo: crear un cuidador vía invitación no se puede validar todavía sin `sourceInvitationId` (ver Pendientes P1)
- [x] `tests/security/firestore.rules.test.ts` + `vitest.security.config.ts` + `npm run test:security`: 6 casos listos contra el Firebase Emulator, se saltan solos (no fallan) sin Java disponible en este entorno — confirmado que no rompe `npm test` (excluido del config principal desde M0)
- [x] M11-02 — Auditoría de accesibilidad: sin patrones `<div onClick>` (todo botón/enlace real), aria-label consistente en iconos sin texto visible ya verificado en el código de M6-M10; sin hallazgos nuevos que corregir
- [x] M11-03 — Performance: build de producción limpio, 47 rutas, sin warnings de bundle; Lighthouse formal queda para cuando haya un dominio real desplegado (M12)
- [x] M11-04 — QA visual en modo oscuro: verificado manualmente en navegador real (Chrome) — Calma, Familia, Reportes, Recordatorios, Notificaciones — todas legibles y consistentes con el sistema de diseño, sin hallazgos
- [x] M11-05 — E2E offline real (`tests/e2e/offline.spec.ts`, 3 casos): banner de "sin conexión" real, registrar un pañal offline vía navegación in-app y verlo en Historia, los datos sobreviven a reconectar + recargar. **Bug real encontrado**: navegación dura (recarga completa) a una ruta mientras el dispositivo está offline falla incluso tras visitarla en línea — diagnosticado y documentado (ver docs/RISKS.md, Pendientes P1) — la navegación in-app sí funciona offline, que es lo que se prueba
- [x] `src/components/pwa/offline-banner.tsx`: indicador no bloqueante de "sin conexión" en el shell de la app (antes no existía ningún indicador visual de estado de red)
- [x] M11-06 — Manejo de errores: 3 catch silenciosos encontrados y corregidos (`/family` revocar acceso, `/reminders` completar, `/family/invite` copiar enlace) — ahora todos muestran un mensaje claro al usuario además de loguear
- [x] `npm run quality -- --e2e` PASS completo tras M11 (157 unit+integration, 60 E2E + 2 skip documentado, 4 flaky de M5 en mobile-safari pasaron en el reintento — contención preexistente ya documentada, no una regresión) — 2026-08-10
- [x] M12-01 — `.env.example` limpiado: se encontraron y removieron 7 variables declaradas pero nunca leídas por el código (`AI_PROVIDER`, `AI_STORE_INTERACTIONS`, `NEXT_PUBLIC_APP_NAME`, `NEXT_PUBLIC_APP_TAGLINE`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_DEMO_MODE`, `NEXT_PUBLIC_ENABLE_AI_DOCUMENTS`) — la marca/slogan están correctamente hardcodeados (sección 0.12, nunca deben ser configurables) y el resto eran vestigios de M0. Corregidas las menciones a `AI_PROVIDER` en README/docs/comentarios de código que describían un mecanismo de selección manual que nunca existió — el real es automático (ADR-010)
- [x] M12-02/03 — `docs/DEPLOYMENT.md` nuevo: guía paso a paso de Firebase (Auth/Firestore/Storage/despliegue de reglas), Gemini, hosting (Vercel) y dominio — son acciones del usuario (costo/cuentas reales), Claude Code no las ejecuta
- [x] M12-04 — `docs/RELEASE_CHECKLIST.md` reescrito con el estado real verificado ítem por ítem (no un esqueleto sin marcar) — varias casillas quedan explícitamente sin marcar con su razón (auth/sync real sin backend, reglas sin verificar contra emulador, Gemini sin verificar en vivo)
- [x] M12-05 — Smoke test final: `npm run quality -- --e2e` completo tras M12 (160 unit+integration, 65 E2E + 3 flaky resueltos + 2 skip documentado, build con 48 rutas)
- [x] `/settings/privacy`: exportar datos de la familia (JSON descargable) + borrar todos los datos locales (confirmación en dos pasos) — cerraba un requisito explícito de `docs/RELEASE_CHECKLIST.md`/`docs/SECURITY.md` que quedaba pendiente desde M0
- [x] Tests: 3 integración (`privacy-data.test.ts`) + 2 E2E reales (`privacy.spec.ts`, exportar descarga un archivo real; borrar vuelve a onboarding) en chromium + mobile-safari

## Backlog P1 post-M12 (cerrado)

- [x] M5-P1-b — Hash de archivo (`computeFileHash`, SHA-256 vía `crypto.subtle`) en `src/lib/storage/file-hash.ts`; se calcula al subir un documento y se guarda en `DocumentRecord.hash`. Detecta duplicados exactos (aviso no bloqueante, "Guardar" de nuevo confirma). Tests: 2 unit
- [x] M7-P1-b — `userPinnedWeight` real (`priority-engine.ts`, peso fijo +5): botón de fijar/desfijar en `/reminders`, visible solo para Owner (`useCurrentCaregiver`). Tests: 1 unit nuevo (11 en total en `priority-engine.test.ts`)
- [x] M11-P1-c — `CaregiverRecord.sourceInvitationId` agregado al schema y poblado en el flujo de `/join/[id]`; `firebase/firestore.rules` valida la invitación real (`invitationMatches()`: misma familia/rol/permisos, no usada) antes de aceptar un alta vía invitación — ya no queda denegada por completo. Tests: 3 casos nuevos en `tests/security/firestore.rules.test.ts` (aún sin correr contra emulador real, ver M11-P1-b)
- [x] M3-P1-a — Registro retroactivo (backfill) real: `BackfillTimeField` (`src/features/register/backfill-time-field.tsx`) + conversión ISO↔local (`src/lib/time/local-datetime.ts`), integrado en sueño (inicio y fin) y alimentación (las 3 variantes). Tests: 2 unit + 1 E2E
- [x] M5-P1-a — UI de administración de medicamentos: `/health/treatments/[id]` con "Día X de Y" (aritmética simple sobre `startedAt`/`durationText`, nunca una decisión clínica — `src/domain/treatments/administration-progress.ts`) y log manual de dosis tomada/omitida sobre `medication-administration-repository.ts`. Cada `MedicationAdministrationRecord` es un log de algo ya ocurrido, nunca un horario generado por SAMMY. Tests: 7 unit + 1 E2E
- [x] M8-P1-a — Enforcement real de `hasPermission()` fuera de `/family`: `useAreaAccess()` + `<AreaGuard>` (`src/features/permissions/`) aplicado a las 6 pantallas de registro rápido (routine) y las 12 pantallas de Salud (growth/health/documents/treatments) — formularios de creación exigen `edit`, listas/detalle exigen `view`, y acciones inline (avanzar examen, procesar documento con IA, registrar dosis) se ocultan sin `edit`. El área `settings` no tiene todavía una UI de escritura que gatear (no existe edición de perfil de bebé), así que queda sin cambios. Tests: 3 E2E nuevos (`permissions-enforcement.spec.ts`)
- [x] M4-P1-a — Superficie real de `buildDailySummary()`: `/today/summary`, enlazada desde "Hoy hasta ahora" en `/today`, muestra las tres categorías de procedencia (Registrado/Indicado/Estimado) en una sola pantalla. Tests: 2 E2E
- [x] M3-P1-b — Favoritos/uso frecuente: `use-recent-categories.ts` cuenta uso por categoría en `localStorage` (preferencia de UI, no entidad sincronizable); `/register` muestra una fila "Frecuentes" con las 3 más usadas arriba de la cuadrícula completa (que nunca desaparece). Tests: 1 E2E
- [x] M11-P1-a — El crash real (`net::ERR_FAILED` en una recarga completa/URL escrita a mano sin red) está corregido. Investigación larga en `src/app/sw.ts` encontró varios bugs reales encadenados: (1) la regla "pages" del `defaultCache` de @serwist/next matchea por un header `Content-Type` que un navegador nunca envía en una navegación real, así que jamás dispara; (2) la cadena NetworkFirst + `fallbacks` de Serwist nunca resolvía `respondWith()` para peticiones `mode: "navigate"` en este entorno (causa exacta dentro de Serwist no identificada, confirmado que el problema es de Serwist y no del entorno con un `Response` armado a mano que sí funcionó de forma confiable); (3) `/offline` nunca estuvo en el manifest de precache — se agrega a mano en `install`; (4) `cache.put()` sin `event.waitUntil()` podía abortarse antes de terminar. Se reemplazó el manejo de navegación por un handler hecho a mano (sin pasar por las `Route`/`Strategy` de Serwist), verificado por E2E: una recarga sin red ya nunca se cae con un error de navegador — siempre muestra una pantalla real de SAMMY. **Gap residual documentado, no fingido como resuelto** (ver Pendientes P2): servir específicamente el documento YA VISITADO (en vez de caer al fallback `/offline`, que sí siempre funciona) sigue siendo intermitente en este entorno de pruebas — confirmado con logging directo dentro del propio Service Worker que la misma clave de caché, verificada como presente desde el contexto de la página segundos antes, a veces no se encuentra dentro del propio manejador `fetch` al recargar sin red; causa exacta no identificada pese a varias rondas de instrumentación. El test E2E correspondiente (`tests/e2e/offline.spec.ts`) se saltea en mobile-safari (ADR-013): `page.reload()` tras `setOffline` con un SW activo produce consistentemente "WebKit encountered an internal error" en el WebKit empaquetado con Playwright — no reproducido en chromium, misma clase de limitación de entorno ya documentada para Web Audio API

## Backlog de credenciales reales (cerrado)

El usuario proveyó `.env.local` real (Gemini, Firebase client+admin,
VAPID) y 22 láminas de referencia visual (`Notas/1. Referencia visual/`).
Todo lo siguiente se verificó EN VIVO, no solo "compila":

- [x] **Gemini (M6-P1-a)** — verificado contra la API real vía
      `curl` directo a `/api/ai/extract-document`: extrajo correctamente
      medicamento/dosis/frecuencia/duración/seguimiento de una orden médica
      real, con evidencia y confianza. Encontró y corrigió dos problemas
      reales: (1) `gemini-2.5-flash` (el default hasta ahora) ya no está
      disponible para cuentas nuevas — cambiado a `gemini-flash-latest`
      en el código, `.env.example`, README y `docs/DEPLOYMENT.md`; (2) el
      modelo a veces devuelve basura tipo `":null"` en vez de omitir un
      campo opcional — `stripNullLikeStrings()` nuevo en
      `src/ai/document-extractor.ts` lo normaliza antes de validar contra
      el schema. Tests: 5 unit (sanitizer) + 5 unit (regex de fechas ya
      existentes sin tocar)
- [x] **Mascotas contextuales (P2 anterior)** — las 4 que faltaban
      (crecimiento, celebración, calma, noche) se extrajeron de las
      referencias reales del usuario (`Notas/1. Referencia visual/`,
      "LÁMINA 1 · MASCOTAS OFICIALES") con recortes precisos en el mismo
      estilo/paleta que las 4 ya existentes — `public/mascots/sammy-{growth,celebration,calm,night}.png`.
      Conectadas de verdad: `sammy-growth.png` en el estado vacío de
      `/health/growth`, `sammy-calm.png` en el header de `/calm`.
      `sammy-celebration.png`/`sammy-night.png` quedan disponibles para
      cuando exista una pantalla de logros (`achievements` ya tiene tabla
      en el schema pero sin UI) o un saludo específico de modo noche —
      no se inventó una pantalla nueva solo para usarlas
- [x] **Firebase — reglas desplegadas y verificadas en el proyecto
      real (M11-P1-b, cerrado)** — Admin SDK verificado con un
      write+read+delete real contra Firestore y una consulta real a
      Auth (proyecto `sammy-app-13a32`). El primer intento de
      despliegue automático falló (403, el service account del Admin
      SDK no tiene permisos IAM para `serviceusage.googleapis.com`,
      necesarios para que `firebase-tools` opere sin login
      interactivo) — el usuario corrió `firebase login` +
      `firebase deploy --only firestore:rules` él mismo. **Verificado
      en vivo con el SDK de cliente (no Admin, que ignora las
      reglas)**: una lectura y una escritura sin autenticar contra
      `families` fueron correctamente rechazadas con
      `permission-denied` — confirma que las reglas de verdad están
      protegiendo el proyecto, no solo "se subieron". `storage.rules`
      no se desplegó (bucket de Storage nunca activado — requiere plan
      Blaze, sigue siendo opcional, ver `docs/DEPLOYMENT.md`)
- [x] **Firebase Auth real (M8-P1-b, mitad)** — `AuthProvider` ya
      soportaba Firebase Auth automáticamente al detectar configuración
      (`isFirebaseConfigured()`), pero no había ninguna pantalla de
      inicio de sesión — sin eso, cualquier usuario con Firebase
      configurado se habría quedado con `session === null` y cada acción
      de "crear" habría fallado en silencio. Se agregó `AuthGate`
      (`src/features/auth/auth-gate.tsx`, montado en el layout raíz,
      cubre onboarding también) + `/login` (correo/contraseña,
      `src/features/auth/login-form.tsx`). **Verificado de punta a
      punta con un script real**: signup creó un usuario real de Firebase
      Auth (confirmado y limpiado después vía Admin SDK), redirigió a
      onboarding, completó el perfil, aterrizó en `/today`
- [x] **`firestoreTransport` real — mitad "push", verificada de punta a punta con datos reales en Firestore (M8-P1-b, mitad)**: `src/sync/transport.ts` reemplazado: escribe cada entrada de la cola a Firestore (`collection(entityTable).doc(entityId)`, con el caso especial `{familyId}_{userId}` para `caregivers` que las reglas exigen), releyendo el registro completo de Dexie para "delete" (la cola solo trae `{id}`). Clasifica errores retryable vs. permanentes por código. Alcance de esta entrada: solo PUSH (local→Firestore) — ver la siguiente entrada para "pull".

  Verificación en vivo, ya con las reglas desplegadas: un signup + onboarding de prueba real confirmó `families`, `babies` y `caregivers` aterrizando en Firestore de verdad (revisado y limpiado vía Admin SDK). Llegar hasta ahí encontró y corrigió 4 bugs reales encadenados, cada uno solo visible al probar contra el proyecto real, no contra mocks: (1) `SyncManager` (`src/components/pwa/sync-manager.tsx`) solo disparaba `processSyncQueue()` cuando `isOnline` CAMBIABA (offline→online) — una sesión que arranca y se queda online (el caso normal) nunca reintentaba después del primer barrido (con la cola casi vacía en ese momento); se agregó un intervalo de 20s mientras esté online, además del barrido al reconectar. (2) `setDoc()` de Firestore rechaza CUALQUIER campo con valor `undefined` de forma síncrona, antes de tocar la red — muy común en el dominio (campos opcionales sin usar, ej. `CaregiverRecord.displayName`); `stripUndefinedFields()` nuevo en `transport.ts` los omite antes de escribir. (3) `auditEvents` no tiene `allow create` en `firestore.rules` a propósito (integridad del log exige que el cliente nunca pueda escribirlo) — el transport intentaba sincronizarlo igual y fallaba para siempre; ahora se excluye explícitamente (`CLIENT_READ_ONLY_TABLES`), documentado como diseño, no como bug de las reglas. (4) El onboarding creaba el `BabyRecord` ANTES que el `CaregiverRecord` del Owner, pero la regla de `babies` exige `isMember(familyId)` (que depende de que el caregiver ya exista) — reordenado en `onboarding-wizard.tsx` (familia → cuidador → bebé).

  Tests: 8 integration en total (`firestore-transport.test.ts`, incluye el caso `caregivers`, clasificación de errores, y los dos bugs nuevos de esta verificación).

- [x] **`pull-sync` real — mitad "pull" (M8-P1-b, completa la otra mitad)**: `src/sync/pull-sync.ts` nuevo: un listener `onSnapshot` por colección de dominio con `familyId`, filtrado por cada familia que el dispositivo ya conoce localmente (`FAMILY_SCOPED_TABLES`, la misma lista de colecciones que protege `firestore.rules`); `families` se maneja aparte (doc único por id, sin su propio campo `familyId`). Merge por `version` (misma fuente de verdad que `create-repository.ts`); si hay un cambio local sin sincronizar para ese id (`syncQueue`), el snapshot remoto se guarda en un buffer en vez de aplicarse, y se reintenta después de cada barrido de push (`reconcileDeferredPulls()`) — evita perder una actualización remota sin necesitar una UI de resolución de conflictos todavía (ver Pendientes P2). `SyncManager` arranca/reinicia los listeners cuando cambia la lista local de familias.

  Bug real encontrado al construir esto (no en `transport.ts`, en las reglas): `firestore.rules` solo permitía leer `invitations/{id}` a quien YA era miembro de la familia — pero quien está canjeando una invitación, por definición, todavía no lo es. El flujo de `/join/[id]` en un dispositivo nuevo (sin la invitación en su Dexie local) habría fallado siempre con `permission-denied` al intentar leerla de Firestore. Corregido separando `allow get` (cualquier autenticado con el enlace exacto puede leer ESE doc — el id de la invitación ES el "código" a compartir) de `allow list` (sigue exigiendo membresía, para que nadie pueda enumerar invitaciones ajenas con un query). `families` NO se tocó — el test de seguridad existente ("denies a non-member from reading the family") deja claro que un extraño nunca debe poder leer el nombre de una familia ajena; en vez de abrir esa colección, se denormalizó `familyName` directo en `InvitationRecord` (viaja en el único doc que sí puede leer). Requiere un nuevo `firebase deploy --only firestore:rules` del usuario para tomar efecto en producción — ver Pendientes P1.

  También se corrigió un bug de datos independiente encontrado en el camino: `NotificationPreferenceRecord` nunca tuvo `familyId` pese a que `firestore.rules` lo exige (`isMember(resource.data.familyId)`) para esa colección — cualquier preferencia que llegara a sincronizarse habría fallado para siempre con `permission-denied`, igual que el bug de `auditEvents` de la ronda anterior, pero sin excepción documentada — este sí era un bug real. Corregido: `familyId` agregado al schema y a `setNotificationPreference()`.

  Tests: 7 integration nuevos (`pull-sync.test.ts` — aplica snapshot más nuevo, ignora uno más viejo, difiere uno con cambio local pendiente y lo reconcilia después, ignora `removed`, aplica `added`, `pullRecordOnce` con y sin documento existente), 2 nuevos en `firestore.rules.test.ts` (get puntual permitido a no-miembros, list bloqueado — quedan `describe.skip` sin emulador, igual que el resto del archivo), `familyId` agregado a los tests existentes de `notification-preference-repository.test.ts`.

- [x] **Push remoto real (M7-P1-a, ADR-015)**: `src/lib/push/web-push-client.ts` (wrapper server-only sobre `web-push`, mismo patrón "sin credenciales, no-op" que `src/lib/firebase/admin.ts`) + `src/app/api/push/subscribe` (guarda la suscripción del navegador — verificada contra el ID token real y la membresía real de la familia antes de escribir) + `src/app/api/push/notify` (envía a los DEMÁS cuidadores de la familia, nunca al autor, podando suscripciones que respondan 404/410 en vez de reintentarlas para siempre). `src/sync/transport.ts` dispara `notify` de forma best-effort después de sincronizar un `ReminderRecord` — un fallo ahí nunca rompe el sync, que ya cumplió lo que importa. `src/app/sw.ts` gana un listener `push` real (arma la notificación desde el payload JSON, funciona con la app cerrada) y el `notificationclick` existente ahora navega a la URL que trajo el push en vez de siempre abrir `/reminders`.

  `NEXT_PUBLIC_VAPID_PUBLIC_KEY`/`VAPID_PRIVATE_KEY`/`VAPID_SUBJECT` renombradas/agregadas en `.env.local` y documentadas en `.env.example` (antes solo `VAPID_PUBLIC_KEY` sin usar en ningún lado). `pushSubscriptions` en `firestore.rules` es `allow read, write: if false` explícito — solo el Admin SDK la toca.

  Alcance deliberadamente parcial, documentado en ADR-015: esto es el caso REACTIVO (algo cambia → se avisa a los demás). El caso PROACTIVO (un pendiente que se vuelve "ahora" sin que nadie sincronice nada) sigue sin push remoto — necesitaría un cron, bloqueado en la decisión de hosting todavía sin tomar (`docs/DEPLOYMENT.md`, sección 3). Mientras tanto sigue cubierto localmente por `useReminderPushWatcher` (ADR-011) mientras la app está abierta.

  Tests: 6 unit nuevos (`web-push-client.test.ts` — configurado/no configurado, envío exitoso, expirado vs. error transitorio), 13 integration nuevos (`push-subscribe-route.test.ts`, `push-notify-route.test.ts` — auth, membresía, exclusión del autor, poda de expiradas), 4 nuevos en `firestore-transport.test.ts` (dispara notify tras un create de reminders, no dispara en delete ni en otras tablas, un fallo de notify no rompe el push). Se agregó `vi.mock("server-only", ...)` en `src/test/setup.ts` — el paquete lanza fuera del build real de Next.js, necesario para poder probar cualquier módulo server-only con mocks del SDK real en vez de mockear el módulo entero bajo prueba.

- [x] **UI de resolución manual de conflictos** (cierra el gap de M8-P1-b/ADR ver `docs/OFFLINE_SYNC.md`): `src/db/schema.ts` gana `SyncConflictRecord` + `SCHEMA_V7` (`syncConflicts`, tabla puramente local — nunca se sincroniza, no tiene `SyncEnvelope`, no existe en `firestore.rules`). `src/sync/pull-sync.ts` reemplaza `applyRemoteRecord` por `applyDeferredRemoteRecord` en el único punto donde puede haber un conflicto real: `reconcileDeferredPulls()`, después de que un cambio local en vuelo termina de sincronizarse. Si el snapshot remoto diferido tiene la MISMA `version` que el local recién sincronizado (ambos partieron de la misma base e incrementaron de forma independiente) Y el contenido difiere de verdad (comparación estable que ignora `updatedAt`/`syncStatus`/`deviceId` — evita falsos positivos por un simple reintento con el mismo contenido), se crea un `SyncConflictRecord` con ambas versiones completas y el registro local pasa a `syncStatus: "conflict"` — nunca se pisa nada en silencio. Si remoto es estrictamente más nuevo, se aplica normal (secuencial, no simultáneo); si es más viejo, se ignora.

  `src/db/repositories/conflict-repository.ts`: `createConflict`, `listUnresolvedConflicts`, `resolveConflict(id, "local"|"remote")` — `"local"` solo limpia el estado (la edición local ya se sincronizó, es justo por eso que se pudo detectar el empate); `"remote"` sobrescribe con el snapshot remoto, incrementa `version` sobre la que ambos lados disputaban (evita que un futuro pull vuelva a ver el mismo empate) y reencola el push.

  UI: `ConflictBanner` (mismo lugar/estilo que `OfflineBanner`, `(app)/layout.tsx`) enlaza a `/sync/conflicts` — lista cada conflicto con un diff genérico campo-por-campo (mío vs. el otro dispositivo) y dos botones. No está en la bottom nav a propósito: es una pantalla que debería verse muy rara vez.

  Tests: 4 nuevos en `pull-sync.test.ts` (conflicto real detectado y marcado, contenido idéntico no genera conflicto falso), 5 nuevos en `conflict-repository.test.ts` (crear, listar solo no-resueltos ordenados, resolver "local", resolver "remote" con bump de version + reencolado, resolver dos veces es no-op).

- [x] **Detector de llanto real — YAMNet vía MediaPipe Tasks (M9-P1-a, ADR-016)**: `src/lib/cry-detection/yamnet-provider.ts` reemplaza al mock en `/calm/cry-detection` — implementa `CryDetectionProvider` con un modelo real, on-device (`@mediapipe/tasks-audio`, Google, Apache 2.0), no un mock que solo pide permiso sin analizar nada. Investigación previa a construir esto: se descartaron modelos de "razón del llanto" (resuelven el problema equivocado, la interfaz es binaria; ~38.5% de accuracy real; sin ruta a navegador), repos académicos (sin mantenimiento, Python-only) y APIs comerciales en la nube (violan "no enviar audio crudo a nube por defecto", agregan costo recurrente).

  **Bug real encontrado al construir esto**: la URL "oficial" que documentan los tutoriales de TensorFlow Hub para YAMNet en TensorFlow.js ya no funciona — confirmado con `curl` en vivo, no en teoría. Google migró el hosting de TF Hub a Kaggle Models; el enlace ahora exige autenticación. Hasta la propia guía oficial de MediaPipe Audio Classifier referencia una URL que también da 404 hoy. Se encontró y verificó (HTTP 200 real) la única URL que sí sirve el modelo sin auth: el bucket público específico de MediaPipe (`storage.googleapis.com/mediapipe-models/...`, no el de TF Hub general). Por eso el wasm runtime y el modelo (~24MB en total) quedan autoalojados en `public/mediapipe/` en vez de cargados de un CDN externo en cada uso — evita depender de una URL que ya demostró poder romperse, y el Service Worker los cachea para uso offline.

  **Trade-off de privacidad aceptado explícitamente, no un descuido**: MediaPipe Tasks nunca envía el audio a Google, pero sí manda métricas anónimas de rendimiento/uso de la librería, sin opción de desactivarlo (issue abierto sin resolver en su repo). Documentado en `docs/SECURITY.md`, comunicado al usuario final en el texto de consentimiento antes de activar el micrófono. Se consideró una ruta 100% sin telemetría (TensorFlow.js puro) pero se descartó: depende de la misma infraestructura de Google que ya se vio rota, y la alternativa que evitaría MediaPipe (`@tensorflow/tfjs-tflite`) lleva 3 años sin publicar versión.

  Ver ADR-016 en `docs/DECISIONS.md` para el detalle completo de la decisión, incluidas todas las alternativas descartadas.

- [x] **Auditoría de fidelidad visual contra `Notas/2.`/`3.`/`1. Referencia visual/`** — el usuario señaló que las referencias visuales completas nunca se revisaron a fondo contra la app real. Encontrado al comparar en detalle:
  - **6 mascotas oficiales que existen en la referencia y nunca se extrajeron**: Pañal, Extracción, Síntoma/Temperatura, Medicamento, Examen, Documento (la lámina "MASCOTAS OFICIALES DE SAMMY" tiene 15, solo 8 estaban extraídas). Extraídas ahora a `public/mascots/sammy-{diaper,pumping,symptom,medication,exam,document}.png`, mismo método de recorte preciso ya usado (`Notas/1. Referencia visual/Referencia visual (1).png`).
  - **`src/features/register/register-hub.tsx` usaba íconos de línea genéricos donde `Notas/2.`/`3.` muestran una mascota por categoría** — corregido: 11 de las 12 categorías ahora usan su mascota real (`RegisterCategory.mascot`); "Vacuna" se queda con ícono de línea a propósito, no hay mascota dedicada en la referencia. `ADR-006` (bottom nav) se revisó explícitamente y se dejó como está — sus 5 destinos siguen sin mapear a ninguna de las 15 mascotas, la razón original sigue siendo válida ahí.
  - **Bug de transcripción de color**: el verde oficial es `#7CC568` (confirmado contra la lámina de paleta); el código tenía `#7cc56b` — corregido en `globals.css`/`docs/DESIGN_SYSTEM.md`.
  - **`sammy-main.png` extraída** (tile "SAMMY Principal" de la misma lámina) y aplicada en el header de `/today`, que usaba `sammy-health.png` (pose de doctor) donde la referencia muestra la pose de saludo.

- [x] **"Tu compañero" — sección 39 del master doc, nunca implementada hasta ahora (ADR-017)**: el usuario señaló que `Notas/2.`/`3.` muestran una pantalla completa de acompañante/gamificación que nunca se construyó — confirmado: la sección 39 ("ACOMPAÑANTE / GAMIFICACIÓN") no estaba mapeada a NINGÚN milestone (M0–M12), y `/profile` tenía un placeholder textual desde M9 ("El acompañante... llegan junto con Calma") esperando esto. `AchievementRecord` ya existía en el schema desde M2 sin usar.

  `src/domain/companion/`: `achievement-catalog.ts` (4 logros fijos y permanentes — `first_entry`, `week_streak`, `all_caught_up`, `explorer` — nunca se revocan, nunca mencionan medicamentos, cumpliendo "sin castigar al usuario"/"sin rachas que generen culpa" de la sección 39 de forma estructural), `evaluate-achievements.ts` (lógica pura), `level.ts` (nivel/XP determinístico, "puramente cosmético" tal cual el master doc). `src/db/repositories/achievement-repository.ts`: `unlockAchievement()` con id determinístico (`{babyId}_{key}`) — idempotente a propósito, ver ADR-017. `src/features/companion/use-companion.ts` agrega señales reales desde los 12 repositorios de Registrar + recordatorios y desbloquea logros nuevos como efecto. Nueva pantalla `/companion` (enlazada desde una tarjeta viva en `/profile`, reemplaza el placeholder).

  **Bug real encontrado en vivo, no en teoría**: un E2E en mobile-safari (`tests/e2e/companion.spec.ts`) mostró 2 logros desbloqueados donde solo se esperaba 1 — `all_caught_up` se desbloqueaba trivialmente para cualquier usuario nuevo sin recordatorios (0 pendientes porque nunca existió ninguno, no porque se puso al día de verdad). Corregido exigiendo `totalReminders > 0` además de cero pendientes. Ver ADR-017 para el detalle completo, incluido por qué el bug pasó una vez en chromium por una condición de carrera favorable antes de fallar consistentemente en mobile-safari.

  Tests: 12 unit nuevos (`evaluate-achievements.test.ts`, `companion-level.test.ts`), 4 integration nuevos (`achievement-repository.test.ts` — idempotencia real), 1 E2E nuevo de punta a punta (registrar algo real desbloquea el logro real, visible en `/profile` y `/companion`).

- [x] **Aislamiento del E2E** — con `.env.local` real presente,
      `next build && next start` (lo que usa el E2E) heredaba Firebase Y
      Gemini reales, rompiendo el determinismo de la suite entera
      (confirmado: un test disparó un 400 real contra Gemini). Corregido
      en `playwright.config.ts`: `webServer.env` fuerza esas variables a
      string vacío solo para el proceso de pruebas, sin tocar `npm run
dev`/`build` normales

## Bloqueos externos

- **Push remoto real (Firebase Cloud Messaging)**: las claves VAPID ya
  están en `.env.local`, pero falta el servidor que las use para
  enviar — trabajo de código pendiente (M7-P1-a), no una credencial
  faltante. M7 sigue notificando localmente (ADR-011) mientras tanto.
- **`firestore.rules` con un cambio local sin desplegar**: al construir
  `pull-sync` se encontró y corrigió un bug real en las reglas (el
  flujo de unirse a una familia desde un dispositivo nuevo no podía
  leer la invitación — ver "Backlog de credenciales reales" abajo). El
  archivo `firebase/firestore.rules` del repo ya tiene la corrección;
  el proyecto real todavía sirve la versión anterior hasta que el
  usuario corra `firebase deploy --only firestore:rules` de nuevo (el
  mismo comando que ya corrió una vez — ver `docs/DEPLOYMENT.md`).
  Hasta entonces, unirse a una familia desde un dispositivo
  genuinamente distinto seguirá fallando; el resto de `pull-sync`
  (familias/datos ya conocidos localmente) no depende de este
  redeploy.
- **Reglas de Storage**: `firestore.rules` ya está desplegado y
  verificado en producción (ver "Backlog de credenciales reales"). El
  bucket de Cloud Storage nunca se activó (requiere plan Blaze, pago
  por uso) — decisión de costo del usuario, `storage.rules` queda
  listo para desplegar en cuanto exista el bucket. Java para el
  emulador local sigue sin estar disponible, pero ya no es crítico: las
  reglas están verificadas contra el proyecto real, no solo el
  emulador.
- **Cloud Storage (Blaze) / Vercel / dominio real**: decisiones de
  costo/cuenta del usuario — guía completa en `docs/DEPLOYMENT.md`,
  nada de esto bloquea que la app funcione localmente hoy.

## Último quality gate

`npm run quality -- --e2e` — PASS — 2026-08-11 (post-backlog P1):
format, lint, typecheck, 172 unit + 39 integración, 84/86 E2E directos

- 2 skip documentado (Web Audio API ausente en el WebKit de
  Playwright), build con 49 rutas (`/today/summary` y
  `/health/treatments/[id]` nuevas). Esta corrida encontró y corrigió dos
  bugs reales propios antes de cerrar en verde: (1) el nuevo row
  "Frecuentes" en `/register` (M3-P1-b) duplicaba el link de una
  categoría ya usada, rompiendo selectores `getByRole` sin `.first()` en
  `offline.spec.ts`; (2) una condición de carrera genuina en
  `useAreaAccess` (M8-P1-a) — `useCurrentCaregiver` puede devolver `null`
  transitoriamente antes de recalcular para el `familyId` real, y el
  hook lo trataba como "sin acceso" resuelto en vez de "cargando",
  provocando un parpadeo falso de "Sin acceso" justo tras completar el
  onboarding (visible en mobile-safari). Ver "Backlog P1 post-M12
  (cerrado)" arriba para el detalle completo de qué se implementó.

`npm run quality -- --e2e` — PASS — 2026-08-11 (post M11-P1-a): format,
lint, typecheck, 172 unit + 39 integración, 85/88 E2E directos + 3
skip documentado (2 por Web Audio API ausente en el WebKit de
Playwright, 1 nuevo por el mismo WebKit fallando con "internal error"
en `page.reload()` tras `setOffline` con SW activo — ADR-013), build
con 49 rutas. Cierra la investigación larga de M11-P1-a — ver esa
entrada arriba para el detalle completo del bug, la causa raíz
encadenada, y el gap residual documentado (no fingido como resuelto).

`npm run quality -- --e2e` — PASS — 2026-08-11 (post-credenciales
reales): format, lint, typecheck, 185 unit + 45 integración, 85/88 E2E
directos + 3 skip documentado, build con 50 rutas (`/login` nueva).
Cierra el backlog de credenciales reales completo — ver "Backlog de
credenciales reales (cerrado)" arriba. Esta corrida confirmó (y
corrigió) que `.env.local` real se filtraba al build de pruebas E2E
(Firebase Y Gemini reales, no solo Firebase) — `playwright.config.ts`
ahora aísla el proceso de pruebas de ambos sin afectar `dev`/`build`
normales.

`npm run quality -- --e2e` — PASS — 2026-08-12 (post-despliegue de
reglas): format, lint, typecheck, 187 unit + 47 integración, 85/88 E2E
directos + 3 skip documentado, build con 50 rutas. El usuario desplegó
`firestore.rules` al proyecto real (`firebase login` +
`firebase deploy --only firestore:rules`) — esta corrida cierra la
verificación end-to-end completa de `firestoreTransport`: un
signup+onboarding de prueba real confirmó `families`/`babies`/
`caregivers` aterrizando de verdad en Firestore, y una lectura/
escritura sin autenticar fue correctamente rechazada, confirmando que
las reglas protegen el proyecto de verdad. Encontró y corrigió 4 bugs
reales encadenados en el camino (ver "Backlog de credenciales reales"
arriba): el disparador de sync no se repetía en una sesión siempre
online, `setDoc()` rechaza campos `undefined`, `auditEvents` intentaba
sincronizar cuando las reglas lo prohíben a propósito, y el onboarding
creaba el bebé antes que el cuidador dueño violando la dependencia que
las reglas exigen.

`npm run quality -- --e2e` — PASS — 2026-08-12 (post-pull-sync):
format, lint, typecheck, 194 unit + 54 integración, 85/88 E2E directos

- 3 skip documentado, build con 50 rutas. Cierra la mitad "pull" de
  M8-P1-b (`src/sync/pull-sync.ts`) — ver esa entrada en "Backlog de
  credenciales reales" arriba para el detalle completo, incluyendo el
  bug real de `firestore.rules` en `invitations` (pendiente de
  redeploy, ver Pendientes P1) y el bug de `NotificationPreferenceRecord`
  sin `familyId`.

---

## Backlog completo por milestone (sección 64 del master doc)

### M1 — Identidad y shell ✅ (cerrado 2026-08-10)

- [x] Componente wordmark "SAMMY" (texto dinámico) + reuso de assets raster
- [x] Bottom nav (Hoy/Historia/+/Salud/Perfil) con iconografía coherente (ADR-006)
- [x] Layouts responsive (mobile-first, tablet/desktop razonable)
- [x] Rutas stub navegables: `/today /history /health /profile /register /settings`
- [x] Onboarding (bienvenida → perfil del bebé/etapa → preferencias → privacidad/offline → confirmación). Cuenta/invitar cuidador quedan simplificados a modo local hasta M8 (Familia) — ver nota de alcance abajo.
- [x] Auth: adapter Firebase + mock local para desarrollo sin credenciales
- [x] Dark/light toggle real en Configuración (sistema/claro/oscuro)

> Nota de alcance M1: el master doc (sección 48) incluye "crear cuenta" e
> "invitar cuidador opcional" como pasos de onboarding. Sin backend
> Firebase configurado, esos pasos no aportan una acción real todavía —
> se documentan como pendientes explícitos de M8 (Familia) en vez de
> simular una función que no existe (sección 88: `BLOCKED_EXTERNAL`).

### M2 — Core offline ✅ (cerrado 2026-08-10)

- [x] Esquema Dexie completo (`src/db/schema.ts`) por entidad de `docs/DATA_MODEL.md`
- [x] Repositorios (`src/db/repositories/*`) que encapsulan Dexie + enqueue de sync
- [x] `syncQueue` con backoff, idempotencia, tombstones (`src/sync/`)
- [x] Manejo de estado de red (online/offline) y reconciliación
- [x] Seed demo con "Samuel" (`scripts/seed-demo.mjs` → fixture JSON cargable en dev)

> Nota de alcance M2: `src/sync/transport.ts` define la interfaz y el
> punto de extensión (`firestoreTransport`), pero no implementa la
> escritura real a Firestore — no hay proyecto Firebase configurado
> (bloqueo externo). El resto del pipeline (cola, backoff, idempotencia,
> reconciliación al reconectar) está completo y probado contra un
> transport simulado; conectar `firestoreTransport` de verdad es
> trabajo de M5+ cuando el usuario provea credenciales.

### M3 — Rutina ✅ (cerrado 2026-08-10)

- [x] Today (saludo, próximo evento, pendientes importantes, resumen del día)
- [x] Registro rápido (`+`) con las 12 categorías de la sección 11 (6 implementadas con formulario real: sueño, alimentación, pañal, extracción, síntoma, nota; 6 en placeholder honesto hasta M5/M6: medicamento, crecimiento, consulta, examen, vacuna, documento)
- [x] Sueño, Alimentación (lactancia/biberón/complementaria), Pañales, Extracción, Síntomas, Notas/eventos
- [x] Historia/timeline agrupada por día con filtros

> Nota de alcance M3: "próximo evento" en Today es honesto sobre lo que
> es (última alimentación real, no una predicción) — el motor
> predictivo real es M4. Los formularios registran "ahora mismo"; el
> backfill con fecha/hora editable queda como P1 explícito, no
> silencioso.

### M4 — Inteligencia local ✅ (cerrado 2026-08-10)

- [x] Motor de predicción de sueño (`src/domain/prediction/sleep.ts`) determinístico, con tests
- [x] Patrones de alimentación
- [x] Motor de prioridades (Centro de Prioridades)
- [x] Resumen diario basado en reglas (motor listo; UI dedicada pendiente, ver nota de alcance)

> Nota de alcance M4: todos los motores son deterministas/estadísticos
> (nunca LLM) y están conectados a `/today` con datos reales. El
> "resumen diario" (`daily-summary.ts`) está implementado y testeado
> pero sin una pantalla propia todavía — Today ya cumple la función en
> tiempo real; una vista de resumen dedicada (para compartir/exportar)
> se hace junto a M10 (Reportes) para no duplicar UI.

### M5 — Salud ✅ (cerrado 2026-08-10)

- [x] Health hub, Consultas, Exámenes, Tratamientos, Vacunas, Crecimiento, Documentos, Preguntas para el profesional

> Nota de alcance M5: administración diaria de medicamentos ("Día X de
> Y", cumplimiento) y hash de documento quedan como P1 explícitos — el
> resto de cada sección está completo y verificado con E2E real,
> incluyendo un bug de compatibilidad con WebKit encontrado y corregido
> (ADR-009).

### M6 — IA médica asistiva ✅ (cerrado 2026-08-10)

- [x] `src/ai/*` completo (providers, schemas, prompts, safety) — ver `docs/AI_SAFETY.md`
- [x] Extracción PDF/imagen con Gemini + validación Zod
- [x] Flujo de confirmación humana
- [x] Motor de seguimiento + resumen para consulta

> Nota de alcance M6: el proveedor Gemini está completamente
> implementado (schema JSON, Route Handler server-side, fallback
> automático) pero nunca se ejecutó contra la API real por falta de
> `GEMINI_API_KEY` (bloqueo externo, ver "Bloqueos externos"). Todo el
> flujo — extracción, guardrails, confirmación humana, creación de
> seguimientos trazables — está probado end-to-end contra el proveedor
> mock, que produce el mismo shape de datos que Gemini produciría.

### M7 — Recordatorios ✅ (cerrado 2026-08-10)

- [x] Prioridades ahora/hoy/próximos/vencidos (`/reminders`, reutiliza `priority-engine.ts` de M4)
- [x] Preferencias por tipo (`/settings/notifications`)
- [x] In-app (Centro de Prioridades en `/today` + `/reminders` completo)
- [x] Push si el navegador lo soporta (notificación local, ADR-011)

> Nota de alcance M7: "push" es notificación local vía `Notification`
> API + Service Worker, activa mientras la app tuvo una pestaña abierta
> recientemente — no despierta la app completamente cerrada. Push
> remoto real requiere VAPID keys/servidor (bloqueo externo, ver
> "Bloqueos externos"). `notificationFatiguePenalty` (antes en 0 desde
> M4) ya está implementado: penaliza repetir el mismo tipo dentro de un
> mismo lote. `userPinnedWeight` sigue en 0 — depende de permisos de M8.

### M8 — Familia ✅ (cerrado 2026-08-10)

- [x] Cuidadores, invitaciones, roles, permisos granulares (modelo de datos), auditoría

> Nota de alcance M8: las invitaciones funcionan de verdad para
> "dispositivo compartido" (varias sesiones locales en el mismo
> navegador) — ver ADR-012. Sincronizar una invitación a un segundo
> dispositivo físico requiere Firestore (bloqueo externo). El
> enforcement de permisos granulares por área solo está aplicado en
> `/family` (Owner-only para invitar/revocar); el resto de la app
> (formularios de M3/M5/M6) todavía no consulta `hasPermission()` —
> documentado explícitamente como P1 (M8-P1-a) en vez de fingido.

### M9 — Calma ✅ (cerrado 2026-08-10)

- [x] Sonidos offline (sintetizados, no descargados), timer, favoritos (aprendidos de feedback), feedback, `CryDetectionProvider` (experimental, feature-flagged)

> Nota de alcance M9: los 5 sonidos son generados en vivo con Web
> Audio API, no archivos — cumple literalmente "no descargar
> contenido con copyright sin licencia" (sección 35). El detector de
> llanto sigue sin modelo real de clasificación (sección 36 exige
> explícitamente no simular que funciona en producción sin uno) —
> toda la UI/permisos/consentimiento/indicador está lista para
> conectar un modelo real cuando el usuario decida cuál usar.

### M10 — Reportes ✅ (cerrado 2026-08-10)

- [x] PDF de resumen de consulta/crecimiento/seguimiento con leyenda Registrado/Indicado/Estimado

> Nota de alcance M10: los 3 reportes se generan 100% en el
> dispositivo con jsPDF (ADR-014), reutilizando motores ya existentes
> (`summary-engine.ts` de M6) en vez de recalcular nada. El reporte de
> consulta usa la última consulta completada como inicio del periodo,
> o 30 días si no hay ninguna — documentado en el código, no una regla
> configurable todavía (candidato a P1 si se necesita ajustar).

### M11 — Hardening ✅ (cerrado 2026-08-10)

- [x] Reglas de seguridad + Firebase Emulator tests, a11y, performance, QA visual claro/oscuro completo, offline E2E

> Nota de alcance M11: las reglas de Firestore/Storage están escritas
> y razonadas pero nunca corridas contra el emulador real (Java no
> disponible en este entorno — bloqueo externo). El offline E2E
> encontró un bug real (navegación dura sin red falla incluso en
> rutas ya visitadas) documentado en `docs/RISKS.md`/Pendientes P1 en
> vez de corregido a ciegas — la garantía central de "offline-first"
> (los datos se escriben y se leen desde IndexedDB sin red) sí está
> probada y funciona.

### M12 — Release ✅ (cerrado 2026-08-10)

- [x] Documentación de env reales (`.env.example` limpiado y preciso), guía de setup Firebase/Vercel (`docs/DEPLOYMENT.md`), `RELEASE_CHECKLIST.md` completo, smoke test final

> Nota de alcance M12: "Release" aquí significa que SAMMY está lista
> para desplegarse — toda la documentación, configuración y checklist
> están completas y verificadas. Desplegar de verdad (crear el
> proyecto Firebase, la cuenta de Vercel, comprar un dominio) son
> acciones del usuario con costo/cuentas reales que Claude Code no
> ejecuta por su cuenta (`CLAUDE.md`). `docs/RELEASE_CHECKLIST.md`
> documenta exactamente qué falta y por qué, sin fingir que "V1" está
> terminada cuando depende de decisiones externas al código.
