# SAMMY — Release Checklist (V1)

No declarar V1 completa mientras queden casillas sin marcar abajo.
Cada casilla marcada `[x]` fue verificada funcionalmente (tests
automatizados y/o navegador real), no solo "el código parece
correcto" — ver `docs/PROGRESS.md` para el detalle de cómo se
verificó cada milestone. Actualizado al cerrar M12 — 2026-08-10.

## Identidad de marca

- [x] logo correcto (asset oficial de `Notas/1.`, sin redibujar)
- [x] slogan correcto ("Cada momento cuenta.", nunca cambiado)
- [x] icon correcto (dinosaurio + palabra SAMMY, set completo de íconos PWA)
- [x] light mode fiel a `Notas/2.` (tokens muestreados por pixel, no aproximados)
- [x] dark mode fiel a `Notas/3.` (tokens muestreados + QA visual manual en M11)
- [x] responsive (mobile-first verificado; tablet/desktop razonable vía `max-w-2xl`)

## PWA y offline

- [x] PWA installable (manifest + service worker, `tests/e2e/smoke.spec.ts`)
- [x] offline create — registrar datos sin red funciona y persiste (`tests/e2e/offline.spec.ts`, M11)
- [ ] offline sync (reconciliación al reconectar) — el pipeline (cola, backoff, idempotencia, tombstones) está completo y probado contra un transport simulado; `firestoreTransport` real no está implementado (bloqueo: sin proyecto Firebase, ver `docs/PROGRESS.md`)
- [ ] navegación dura sin red (recarga completa a una ruta ya visitada) — bug real encontrado en M11, documentado en `docs/RISKS.md`, sin corregir

## Autenticación y familia

- [ ] auth real (email/password + Google) — el adapter existe (`src/lib/firebase/`) y degrada correctamente a sesión local sin Firebase, pero nunca se verificó contra un proyecto Firebase real (bloqueo externo)
- [x] roles (owner/caregiver/viewer) — modelo completo, probado (M8); enforcement de permisos por área solo aplicado en `/family` todavía (ver `docs/PROGRESS.md`, M8-P1-a)
- [x] invitar/revocar cuidadores — funcional para "dispositivo compartido" (ADR-012); multi-dispositivo real requiere Firestore

## Funcionalidad principal

- [x] Today
- [x] Historia
- [x] Registro rápido
- [x] Sueño
- [x] Alimentación
- [x] Pañal
- [x] Extracción
- [x] Síntomas
- [x] Crecimiento (con gráfica)
- [x] Health hub
- [x] Consultas
- [x] Exámenes
- [x] Vacunas
- [x] Tratamientos (dosis siempre manual, nunca calculada por SAMMY)
- [x] Documentos (subida + almacenamiento local + `ArrayBuffer` fix de WebKit, ADR-009)
- [x] Recordatorios (Centro de Prioridades, silenciar por tipo, notificaciones locales)
- [x] Preguntas para el profesional

## IA médica asistiva

- [x] Extracción de documentos con validación Zod estricta y guardrails contra lenguaje de diagnóstico/prescripción
- [ ] Extracción con Gemini real — plumbing completa y compilando (`src/ai/providers/gemini.ts`), pero nunca ejecutada contra la API real (sin `GEMINI_API_KEY`, bloqueo externo); el proveedor mock cubre todo el flujo mientras tanto
- [x] Flujo de confirmación humana (nada se registra sin marcar explícitamente cada ítem)
- [x] Resumen para consulta (motor determinístico, sin IA)
- [x] Reportes PDF (consulta/crecimiento/seguimiento, generados 100% en el dispositivo)

## Calma

- [x] Sonidos de calma (sintetizados con Web Audio API, sin archivos de terceros)
- [x] Timer, feedback, favorito aprendido de feedback repetido
- [ ] Detector de llanto — **experimental por diseño** (sección 36 del master doc): UI, permisos, consentimiento e indicador completos; sin modelo de clasificación real integrado. Nunca se presenta como funcionando en producción — ver `docs/AI_SAFETY.md`

## Seguridad y privacidad

- [x] Reglas Firestore/Storage reales (deny-by-default, scoped por familia + rol + permiso de área) — ver M11 en `docs/PROGRESS.md`
- [ ] Reglas verificadas contra el Firebase Emulator — Java no disponible en este entorno de desarrollo (bloqueo externo); `tests/security/firestore.rules.test.ts` listo para correr en cuanto haya Java
- [x] Auditoría (`auditEvents`, productor real desde M8: cuidadores, invitaciones, permisos)
- [x] Exportar datos de la familia (`/settings/privacy`, JSON descargable)
- [x] Borrar todos los datos locales (`/settings/privacy`, confirmación en dos pasos)
- [x] Revocar cuidadores (`/family`)
- [ ] Eliminar cuenta — no aplica sin backend de cuentas real (auth local no tiene "cuenta" que eliminar más allá de borrar los datos locales, que sí está implementado arriba)
- [x] Ningún secreto en cliente (API keys de Gemini/Firebase Admin solo server-side, verificado por convención de `NEXT_PUBLIC_*`)
- [x] Sin logging de PHI/datos médicos (ver `docs/SECURITY.md`)

## Calidad

- [x] Sin errores de consola en flujos probados (verificado manualmente en Chrome + implícito en E2E, que falla ante errores no capturados)
- [x] Unit tests pasan (157)
- [x] Integration tests pasan (incluidos en los 157 — Dexie/repos/sync/reglas de permisos)
- [x] E2E pasa (60-66 tests directos según navegador, chromium + mobile-safari; 4 flaky de M5 en mobile-safari resuelven en reintento — contención de recursos preexistente en esta máquina, documentada, no una regresión)
- [x] Build de producción pasa (`next build --webpack`, ADR-001)
- [x] Manejo de errores consistente (M11: 3 catches silenciosos encontrados y corregidos, ninguno pendiente conocido)

## Despliegue

- [ ] Proyecto Firebase real creado y configurado — decisión/acción del usuario, ver `docs/DEPLOYMENT.md`
- [ ] Hosting configurado (Vercel u otro) con variables de entorno — decisión/acción del usuario, ver `docs/DEPLOYMENT.md`
- [ ] Dominio propio (opcional) — decisión con costo, del usuario
- [x] `.env.example` documenta exactamente las variables que el código lee, sin variables muertas (limpiado en M12)
- [x] README completo y actualizado (Firebase/IA reflejan el comportamiento real, no un diseño aspiracional)

## Resumen

**V1 no está completa** — quedan bloqueos externos genuinos (Firebase/
Gemini/Java sin configurar/disponible, todos documentados en
`docs/PROGRESS.md` § "Bloqueos externos") y un bug de navegación
offline sin corregir (`docs/RISKS.md`). Todo lo que no depende de una
credencial o decisión externa del usuario está implementado, probado
y verificado. Ver `docs/PROGRESS.md` para el estado exacto milestone
por milestone.
