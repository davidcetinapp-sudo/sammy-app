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
