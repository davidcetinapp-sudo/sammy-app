# SAMMY — Guía de despliegue a producción

Esta guía es para el humano a cargo del proyecto — crear cuentas,
proyectos en la nube y decisiones de facturación son acciones
irreversibles/con costo real que Claude Code no ejecuta por su cuenta
(ver `CLAUDE.md`). Todo lo que sí se puede preparar sin esas
credenciales ya está hecho — esta guía es la lista de lo que falta y
cómo hacerlo.

SAMMY funciona completo en modo 100% local sin nada de esto. Esta
guía solo aplica cuando quieras: (a) sincronizar entre dispositivos
reales, (b) usar Gemini real en vez del proveedor mock, o (c)
publicar la app en un dominio real.

## 1. Firebase (opcional — sync multi-dispositivo real)

1. Crea un proyecto en [Firebase Console](https://console.firebase.google.com).
2. **Authentication** → habilita el proveedor que quieras (Email/Password,
   Google Sign-In). Sin esto, la app sigue funcionando con sesión local
   (`localStorage`), pero sin sync entre dispositivos.
3. **Firestore Database** → créala en modo producción (reglas
   restrictivas por defecto). Despliega las reglas del repo:
   ```bash
   npx firebase login
   npx firebase use --add   # selecciona tu proyecto
   npx firebase deploy --only firestore:rules,firestore:indexes
   ```
   Las reglas de `firebase/firestore.rules` están escritas y
   razonadas (ver `docs/DECISIONS.md`, buscar reglas de Firestore) pero
   **nunca se corrieron contra un proyecto real** — pruébalas primero
   con el emulador si es posible (`npx firebase emulators:start`,
   requiere Java) antes de confiar en ellas en producción.
4. **Storage** → requiere el plan Blaze (pago por uso) habilitado.
   Sin esto, SAMMY sigue guardando documentos localmente
   (`LocalFileProvider`) sin ningún cambio de código. Si lo activas:
   ```bash
   npx firebase deploy --only storage
   ```
5. **Project Settings → General → Tus apps → Web app** → copia la
   config y complétala en `.env.local` (y en las variables de entorno
   del hosting, paso 3 más abajo):
   ```
   NEXT_PUBLIC_FIREBASE_API_KEY=
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=
   NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
   NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
   NEXT_PUBLIC_FIREBASE_APP_ID=
   ```
6. **Project Settings → Service accounts** → genera una clave privada
   para el Admin SDK (server-only, nunca la subas al repo ni la pongas
   en una variable `NEXT_PUBLIC_*`):
   ```
   FIREBASE_ADMIN_PROJECT_ID=
   FIREBASE_ADMIN_CLIENT_EMAIL=
   FIREBASE_ADMIN_PRIVATE_KEY=
   ```

**Nota importante**: `src/sync/transport.ts` tiene el `firestoreTransport`
como placeholder — el pipeline de sync (cola, backoff, idempotencia,
tombstones) está completo y probado, pero la escritura real a
Firestore todavía no está implementada (bloqueo documentado en
`docs/PROGRESS.md`). Configurar Firebase aquí prepara Auth/reglas/
Storage; conectar el transport real es trabajo de código aparte.

## 2. Gemini (opcional — IA real en vez del proveedor mock)

1. Consigue una API key en [Google AI Studio](https://aistudio.google.com/apikey).
2. Agrega a `.env.local` (y a las variables del hosting):
   ```
   GEMINI_API_KEY=
   GEMINI_MODEL=gemini-2.5-flash
   ```
3. No se necesita ninguna otra configuración — `src/ai/ai-service.ts`
   detecta la key automáticamente y deja de usar el proveedor mock
   (ADR-010, `docs/DECISIONS.md`). **Nunca se verificó contra la API
   real en este entorno de desarrollo** (bloqueo externo) — probar el
   flujo completo de extracción con un documento real antes de confiar
   en producción.

## 3. Hosting (Vercel u otro)

SAMMY es una app Next.js estándar (`next build --webpack` — ver
ADR-001 para por qué `--webpack` es obligatorio, no opcional).
Cualquier hosting compatible con Next.js sirve; estos pasos son para
Vercel específicamente:

1. `npm i -g vercel` (si no lo tienes) y `vercel login`.
2. Desde la raíz del repo: `vercel link` (crea/vincula el proyecto).
3. **Build & Development Settings** en el dashboard de Vercel:
   - Build Command: `npm run build` (ya incluye `--webpack` vía
     `package.json`, no lo cambies a la config por defecto de Next).
   - Output: detección automática de Next.js está bien.
4. **Environment Variables** en el dashboard — agrega las mismas que
   en `.env.local` (pasos 1 y 2 arriba) que apliquen. Nunca pegues
   `FIREBASE_ADMIN_PRIVATE_KEY` ni `GEMINI_API_KEY` como variable
   pública — deben quedar sin marcar "Expose to client".
5. Despliega:
   ```bash
   vercel deploy         # preview
   vercel deploy --prod   # producción
   ```
6. Antes de promover a producción, revisa
   `docs/RELEASE_CHECKLIST.md` completo.

## 4. Dominio propio (opcional)

Configurar un dominio propio es una decisión con costo económico —
el usuario decide cuál comprar/usar y lo agrega en Vercel (Settings →
Domains) o el hosting elegido. `NEXT_PUBLIC_SITE_URL` no está
consumida por el código todavía (ver ADR de limpieza de
`.env.example`, M12) — si se necesita para metadata/OG tags reales,
es trabajo de código aparte, no de esta guía.

## 5. Después de desplegar

- Verifica `/manifest.webmanifest` sirve con el branding correcto
  (`tests/e2e/smoke.spec.ts` ya lo prueba localmente).
- Instala la PWA en un teléfono real (Android Chrome y iOS Safari se
  comportan distinto — probar ambos si es posible).
- Corre el checklist completo de `docs/RELEASE_CHECKLIST.md`.
