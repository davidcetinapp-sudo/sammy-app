# SAMMY — Cada momento cuenta.

SAMMY es un copiloto de crianza y seguimiento infantil: rutina, sueño,
alimentación, salud, documentos y recordatorios, pensado offline-first
y funcionando como PWA instalable. La especificación completa vive en
[`Notas/SAMMY_CLAUDE_CODE_MASTER_LOOP (1).md`](<Notas/SAMMY_CLAUDE_CODE_MASTER_LOOP (1).md>);
este README es la guía práctica para desarrollar.

## Stack

Next.js 16 (App Router, TypeScript estricto) · Tailwind CSS v4 ·
Dexie (IndexedDB) · Firebase (Auth/Firestore/Storage) · Zod ·
Serwist (PWA) · Vitest + Testing Library · Playwright.

Ver [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) para el detalle de
capas y decisiones (`docs/DECISIONS.md`).

## Requisitos

- Node.js ≥ 20 (probado con Node 25).
- npm.
- (Opcional) Firebase CLI para emulators — `npm install -g firebase-tools`
  o usar el `firebase-tools` local ya instalado como devDependency.

## Instalación

```bash
npm install
cp .env.example .env.local   # completa lo que tengas — todo funciona sin Firebase/Gemini
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000).

## Variables de entorno

Ver [`.env.example`](.env.example). Sin credenciales de Firebase o
Gemini, SAMMY sigue siendo usable: los adapters (`src/lib/firebase/`,
`src/ai/providers/`) degradan a modo local/mock en vez de fallar — ver
`docs/SECURITY.md` y `docs/AI_SAFETY.md`.

## Desarrollo

```bash
npm run dev          # servidor de desarrollo (webpack — ver ADR-001 en docs/DECISIONS.md)
npm run lint          # ESLint
npm run typecheck      # tsc (app) + tsc (service worker, tsconfig.worker.json)
npm run format          # Prettier (con orden de clases Tailwind)
```

## Tests

```bash
npm run test               # unit + integration rápidos (Vitest + jsdom + fake-indexeddb)
npm run test:integration   # solo integración (Dexie, repos)
npm run test:e2e           # Playwright (hace su propio build + levanta el server en :4173)
npm run quality             # gate completo: format→lint→typecheck→test→integration→build
npm run quality -- --e2e     # gate completo incluyendo E2E (usar antes de un release)
```

Ver [`docs/QA.md`](docs/QA.md) para la estrategia de pruebas y el
registro de quality gates.

## Firebase

El proyecto trae `firebase.json` y reglas reales deny-by-default en
`firebase/` (`firestore.rules`, `storage.rules`,
`firestore.indexes.json` — ver M11 en `docs/PROGRESS.md`). Para
desarrollar contra el emulador (requiere Java):

```bash
npx firebase emulators:start
```

Guía completa de setup para producción (Auth, Firestore, Storage,
variables de entorno) en [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).
Cloud Storage requiere un plan con facturación habilitada; sin él,
SAMMY sigue funcionando vía `LocalFileProvider` (ver
`docs/ARCHITECTURE.md`).

## IA (Gemini)

Sin `GEMINI_API_KEY`, todo el flujo de extracción/confirmación
funciona con datos simulados (proveedor mock) — no hay que configurar
nada para desarrollar. `src/ai/ai-service.ts` intenta Gemini primero y
cae al mock automáticamente si el servidor responde "no configurado"
(ADR-010, `docs/DECISIONS.md`); no existe una variable para "elegir"
proveedor a mano. Para usar Gemini real, define `GEMINI_API_KEY` (y
opcionalmente `GEMINI_MODEL`, por defecto `gemini-flash-latest`) en
`.env.local` — server-side únicamente, nunca en cliente. Reglas de
seguridad de IA médica en [`docs/AI_SAFETY.md`](docs/AI_SAFETY.md):
SAMMY nunca diagnostica, prescribe ni calcula dosis, y ningún dato
extraído se vuelve activo sin confirmación humana explícita.

## PWA

`npm run build` genera `public/sw.js` (Serwist) y
`manifest.webmanifest` con el ícono oficial de SAMMY. El service
worker está deshabilitado en `dev` (ver `next.config.ts`) para no
interferir con hot reload. `/offline` es el fallback de navegación sin
red ni caché.

## Limitaciones conocidas

Ver [`docs/RISKS.md`](docs/RISKS.md): notificaciones push en PWA/iOS,
audio en segundo plano, detector de llanto (experimental, solo con la
app en primer plano), y billing de Cloud Storage.

## Deploy a producción

Guía completa paso a paso (Firebase, Gemini, hosting, dominio) en
[`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) — requiere decisiones y
cuentas del usuario (costo real/irreversible), así que Claude Code no
las ejecuta por su cuenta. Resumen rápido para Vercel:

```bash
vercel deploy        # preview
vercel deploy --prod  # producción
```

Configura en Vercel las mismas variables de `.env.local` (excepto las
que solo tienen sentido local). Ver `docs/RELEASE_CHECKLIST.md` antes
de promover a producción.

## Seguridad

Ver [`docs/SECURITY.md`](docs/SECURITY.md): reglas Firestore/Storage
deny-by-default, ningún secreto en cliente, logging sin PHI/PII,
auditoría de operaciones críticas, exportar/eliminar datos de familia.

## Estructura del repositorio

Ver [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) para el detalle
completo de `src/`, `docs/`, `firebase/`, `scripts/` y `tests/`.

## Estado del proyecto

Ver [`docs/PROGRESS.md`](docs/PROGRESS.md) — milestone actual, backlog
completo por milestone, y bloqueos externos vigentes.
