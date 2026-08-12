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

**Estado real (verificado en vivo, extremo a extremo):** la
conectividad del proyecto, Firebase Auth (login/signup real), sync
bidireccional (`firestoreTransport` push + `pull-sync.ts` pull) y las
reglas de Firestore ya están implementados y confirmados funcionando
contra un proyecto real — un signup + onboarding de prueba real dejó
`families`/`babies`/`caregivers` de verdad en Firestore, y una
lectura/escritura sin autenticar fue correctamente rechazada.

**⚠️ Redeploy pendiente de reglas**: `firebase/firestore.rules` tiene
dos cambios locales sin desplegar todavía al proyecto real — mismo
comando de antes para los dos:

```bash
npx firebase deploy --only firestore:rules
```

1. Al construir `pull-sync.ts` se encontró que `invitations`
   bloqueaba su propio caso de uso (unirse a una familia desde un
   dispositivo nuevo, que por definición todavía no es miembro) —
   corregido separando `allow get`/`allow list`. Sin el redeploy,
   unirse desde un dispositivo genuinamente distinto al que creó la
   invitación seguirá fallando.
2. Al construir el push remoto real (M7-P1-a) se agregó
   `pushSubscriptions` con `allow read, write: if false` explícito —
   nunca la toca el cliente directo, solo el Admin SDK vía
   `/api/push/*` (que ignora las reglas), así que este cambio es
   defensa en profundidad, no algo que bloquee nada mientras no se
   despliegue.

Todo lo demás (sync de datos entre dispositivos que ya comparten
familia, push remoto reactivo) no depende de este redeploy.

Lo único que queda pendiente además de este redeploy es **Storage**
(paso 4, más abajo) — opcional, requiere plan de pago.

1. Crea un proyecto en [Firebase Console](https://console.firebase.google.com).
2. **Authentication** → habilita **Correo/Contraseña**. Sin esto, la
   app sigue funcionando con sesión local (`localStorage`), pero la
   pantalla `/login` que ya existe en el código no podrá autenticar a
   nadie.
3. **Firestore Database** → créala en modo producción (reglas
   restrictivas por defecto). Despliega las reglas del repo — nota:
   el Admin SDK que usa el resto de la app NO puede hacer este paso
   por sí mismo (deploy de reglas necesita permisos de proyecto más
   amplios que leer/escribir datos), así que es el único paso que
   debes correr tú mismo, con tu propia sesión:
   ```bash
   npx firebase login
   npx firebase use --add   # selecciona tu proyecto
   npx firebase deploy --only firestore:rules,firestore:indexes
   ```
   Las reglas de `firebase/firestore.rules` están escritas, razonadas
   (ver `docs/DECISIONS.md`) y ya verificadas en vivo contra el
   proyecto real (no solo el emulador, que sigue sin poder correr aquí
   por falta de Java) — confirmado que rechazan correctamente
   cualquier acceso sin autenticar.
4. **Storage** → requiere el plan Blaze (pago por uso) habilitado.
   Sin esto, SAMMY sigue guardando documentos localmente
   (`LocalFileProvider`) sin ningún cambio de código. Si activas
   Storage más adelante, despliega también sus reglas:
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

**Nota**: `src/sync/transport.ts` (push) y `src/sync/pull-sync.ts`
(pull) ya son implementaciones reales, verificadas en vivo/con Dexie
real (ver arriba) — no hace falta ningún paso de código adicional
después de completar esta guía, salvo el redeploy de reglas señalado
más arriba.

## 2. Gemini (opcional — IA real en vez del proveedor mock)

1. Consigue una API key en [Google AI Studio](https://aistudio.google.com/apikey).
2. Agrega a `.env.local` (y a las variables del hosting):
   ```
   GEMINI_API_KEY=
   GEMINI_MODEL=gemini-flash-latest
   ```
3. No se necesita ninguna otra configuración — `src/ai/ai-service.ts`
   detecta la key automáticamente y deja de usar el proveedor mock
   (ADR-010, `docs/DECISIONS.md`). **Verificado contra la API real**
   (M6-P1-a) — al probar, `gemini-2.5-flash` resultó no disponible
   para cuentas nuevas; `gemini-flash-latest` sí funciona y es más
   resistente a que Google retire un modelo específico.

## 2.1 Push remoto (VAPID) — implementado (M7-P1-a, ADR-015)

`npx web-push generate-vapid-keys` genera el par sin necesidad de
cuenta — solo un cálculo local. Ya generado y en `.env.local`:

```
NEXT_PUBLIC_VAPID_PUBLIC_KEY=
VAPID_PRIVATE_KEY=
VAPID_SUBJECT=mailto:tu-correo@ejemplo.com
```

`NEXT_PUBLIC_VAPID_PUBLIC_KEY` es pública a propósito (viaja en cada
suscripción del navegador) — `VAPID_PRIVATE_KEY` nunca debe marcarse
como variable pública en el hosting.

**Alcance real, no fingido como más de lo que es**: el servidor
(`/api/push/subscribe`, `/api/push/notify`, `src/lib/push/web-push-client.ts`)
ya existe y funciona — cuando un cuidador registra/actualiza un
recordatorio, los DEMÁS cuidadores de la familia reciben una
notificación push real, aunque tengan la app cerrada. Lo que sigue sin
existir es el caso proactivo: un recordatorio que se vuelve "ahora"
por el simple paso del tiempo, sin que nadie sincronice nada nuevo, no
genera push remoto — eso requeriría un disparador programado (Vercel
Cron o una Cloud Function agendada), que depende de la decisión de
hosting de la sección siguiente. Mientras la app esté abierta,
`useReminderPushWatcher` (ADR-011) sigue cubriendo ese caso
localmente. Ver ADR-015 en `docs/DECISIONS.md` para el detalle
completo de esta decisión.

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
