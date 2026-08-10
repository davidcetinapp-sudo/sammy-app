@AGENTS.md

# SAMMY — Guía para Claude Code

SAMMY es un copiloto de crianza y seguimiento infantil (PWA offline-first).
La especificación completa vive en `Notas/SAMMY_CLAUDE_CODE_MASTER_LOOP (1).md`
(93 secciones) — este archivo es un resumen operativo, no la reemplaza.
Si hay conflicto entre este archivo y el master doc, **gana el master doc**.

Slogan oficial: **"Cada momento cuenta."** No lo cambies. No sustituyas al
dinosaurio SAMMY por otra mascota. No inventes otro logotipo.

## Antes de trabajar, en cada turno

1. Lee `docs/PROGRESS.md` — ahí está el milestone actual y la tarea
   prioritaria desbloqueada.
2. Corre `git status` para saber qué hay a medio terminar.
3. No rompas módulos ya marcados como terminados en `docs/PROGRESS.md`.
4. Sigue el orden de milestones (`docs/PROGRESS.md` → sección "Milestones").
   No saltes a IA (M6) sin dominio/persistencia sólidos (M0–M2).

## Reglas duras (no negociables)

- **Offline-first real**: toda entidad sincronizable sigue el shape de
  `docs/DATA_MODEL.md` (`id, createdAt, updatedAt, createdBy, deviceId,
syncStatus, version, deletedAt?`). Nunca dependas solo del caché
  implícito de Firestore para lógica offline crítica.
- **Procedencia del dato**: todo dato mostrado es _Registrado_,
  _Indicado_ o _Estimado_ (sección 3 del master doc) y la UI debe
  distinguirlo visualmente. Nunca presentes una estimación de SAMMY
  como indicación médica.
- **IA médica nunca escribe directo**: `documento → IA → propuesta →
revisión humana → confirmación explícita → entidad de dominio →
recordatorio`. Sin confirmación no hay entidad médica activa. Ver
  `docs/AI_SAFETY.md`.
- **SAMMY jamás calcula ni modifica una dosis** por peso, edad o
  diagnóstico. La IA puede _extraer_ una dosis del documento, marcada
  como extraída, con evidencia y requiriendo confirmación.
- **No secretos en cliente.** API keys de IA y credenciales admin de
  Firebase solo server-side. `.env.example` documenta las variables,
  nunca valores reales.
- **No datos médicos/PHI en logs.** Ver `docs/SECURITY.md` para qué sí
  y qué no se puede loggear.
- **No Firestore/Storage rules abiertas** (`allow read, write: if true`
  está prohibido). Deny by default.
- **Identidad visual fiel** a `Notas/1.`, `Notas/2.`, `Notas/3.`: paleta,
  dinosaurios, huellas en la S/Y del logo, tipografía Nunito. No
  deformar mascotas, no mezclar estilos 2D/3D, no usar screenshots
  completos como UI (reconstruir con componentes reales).
- **No borrar ni modificar** los archivos originales de `Notas/`.

## Definición de "terminado" para cualquier tarea

Implementada + estados loading/empty/error + funciona en móvil + light
y dark + offline cuando aplique + permisos respetados + tests
suficientes + `lint`, `typecheck`, `test`, `build` pasan + sin errores
de consola + decisión arquitectónica documentada si aplica + `docs/PROGRESS.md`
actualizado. "El código parece correcto" no es terminado.

## Loop de trabajo

`PLANIFICAR → IMPLEMENTAR → PROBAR → REVISAR → CORREGIR → DOCUMENTAR →
ACTUALIZAR PROGRESS → SIGUIENTE TAREA`, sin esperar confirmación del
usuario. Solo detenerse por: credenciales/API keys inexistentes,
decisiones irreversibles con costo económico, o bloqueo externo real.
Si falta una credencial: implementar adapter + mock + registrar el
bloqueo en `docs/PROGRESS.md` y seguir con el resto.

## Comandos

```bash
npm run dev              # servidor de desarrollo (webpack — ver ADR-001)
npm run lint              # ESLint
npm run typecheck         # tsc (app) + tsc (service worker)
npm run test               # unit (Vitest)
npm run test:integration   # integración (Dexie, repos, IA mock)
npm run test:e2e           # Playwright
npm run build               # build de producción
npm run quality             # corre todo el quality gate en secuencia
npm run seed:demo           # genera fixture demo con "Samuel"
```

## Mapa de documentación

- `docs/PRODUCT.md` — qué es SAMMY y principios de producto.
- `docs/ARCHITECTURE.md` — stack, capas, decisiones estructurales.
- `docs/DESIGN_SYSTEM.md` — tokens, paleta, mascota, componentes.
- `docs/DATA_MODEL.md` — entidades, colecciones Firestore, Dexie.
- `docs/AI_SAFETY.md` — reglas del motor de IA médica.
- `docs/SECURITY.md` — auth, reglas Firebase, logging, secretos.
- `docs/OFFLINE_SYNC.md` — IndexedDB, cola de sync, conflictos.
- `docs/DECISIONS.md` — ADRs.
- `docs/RISKS.md` — riesgos y mitigación.
- `docs/QA.md` — estado de pruebas y último quality gate.
- `docs/RELEASE_CHECKLIST.md` — checklist previo a V1.
- `docs/PROGRESS.md` — **fuente de verdad del estado actual**.
