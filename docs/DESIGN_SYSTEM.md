# SAMMY — Sistema de Diseño

Fuente visual primaria (no copiar como screenshot, reconstruir con
componentes reales — sección 8 y 74 del master doc):

- `Notas/1. LOGOTIPO DEFINITIVO DE SAMMY..png` — hoja de marca completa.
- `Notas/2. INTERFAZ VISUAL EN MODO CLARO..png` — UI de referencia clara.
- `Notas/3. INTERFAZ VISUAL EN MODO OSCURO..png` — UI de referencia oscura.

## Identidad

Marca: **SAMMY**. Slogan exacto: **"Cada momento cuenta."**

Mascota SAMMY: dinosaurio verde, crestas amarillo/naranja, ojos
grandes, mejillas sonrosadas, personalidad cálida, nunca amenazante.
El logo lleva huellas turquesa alrededor de la S y la Y — no inventar
huellas nuevas ni deformar al dinosaurio.

## Assets extraídos (raster oficial, no vectorizados a mano)

Los siguientes PNG se recortaron directamente de la hoja de marca
(`Notas/1.`) porque redibujar el ilustrado a mano lo degradaría —
sección 8: "si no es posible vectorizar fielmente, conservar la
referencia raster original". El archivo original permanece intacto en
`Notas/`.

```text
public/brand/sammy-logo-lockup.png     lockup dino + wordmark + slogan
public/brand/sammy-app-icon-master.png ícono cuadrado maestro (fuente de public/icons/*)
public/mascots/sammy-sleep.png         SAMMY dormido (sección Sueño)
public/mascots/sammy-feeding.png       SAMMY con biberón (sección Alimentación)
public/mascots/sammy-health.png        SAMMY con bata/estetoscopio (Salud)
public/mascots/sammy-reminders.png     SAMMY con checklist (Recordatorios)
public/icons/icon-*.png, apple-touch-icon.png, favicon.ico
                                        set de íconos PWA generado desde
                                        sammy-app-icon-master.png (scripts ad-hoc)
```

El wordmark "SAMMY" en contextos que necesitan texto vivo (no un baby
name fijo) se reconstruye como componente React con las letras en los
colores de marca — nunca copiar "Mateo" u otro nombre de ejemplo de la
referencia: los datos dinámicos usan el perfil real, y el seed demo
usa **"Samuel"**.

## Paleta (oficial, tomada del swatch impreso en la referencia)

| Token            | Hex       | Uso                                     |
| ---------------- | --------- | --------------------------------------- |
| `--sammy-teal`   | `#34B6B0` | acción primaria, "Registrado"           |
| `--sammy-amber`  | `#FFC247` | alerta suave, "Indicado", recordatorios |
| `--sammy-purple` | `#8E7BE6` | sueño, "Estimado"                       |
| `--sammy-blue`   | `#509CEC` | alimentación, información               |
| `--sammy-green`  | `#7CC568` | salud, éxito                            |
| `--sammy-coral`  | `#FF707D` | síntomas, alertas                       |
| `--sammy-cream`  | `#FFF2E0` | fondo cálido / acento suave             |

Navy de texto (modo claro) muestreado de la referencia: `#0B1440`.

### Modo claro (muestreado de `Notas/2.`)

- Fondo: `#FFFBF3` (crema cálido).
- Tarjetas: `#FFFFFF`.
- Texto primario: `#0B1440` (navy). Texto secundario: `#4B5573`.
- Borde: `#ECE3D3`. Sombra: cálida y discreta (`.shadow-sammy`), nunca
  negra dura.

### Modo oscuro (muestreado de `Notas/3.`)

- Fondo: `#060F1E` (navy muy profundo, no negro puro).
- Tarjetas: `#0F1D33` (ligeramente más claras que el fondo, según
  sección 8 del master doc). Elevado/hover: `#16273F`.
- Texto primario: `#F5F1E8` (blanco cálido). Texto secundario: `#A9B4CC`.
- Acentos más vivos que en claro (ej. `--sammy-purple` → `#A594FF`)
  para mantener contraste sobre navy profundo.

Todos los tokens viven en `src/app/globals.css` (`:root` y `.dark`),
expuestos a Tailwind vía `@theme inline` — nunca dupliques un valor de
color directamente en un componente; usa las clases generadas
(`bg-surface`, `text-text-primary`, `bg-teal`, etc.).

## Procedencia del dato → color

- Registrado → `--color-registered` (teal).
- Indicado → `--color-indicated` (amber).
- Estimado → `--color-estimated` (purple).

Nunca uses solo color para transmitir esto (accesibilidad, sección
51): acompaña siempre con una etiqueta de texto ("Registrado",
"Indicado", "Estimado").

## Tipografía

Nunito (variable, `next/font/google`) como sustituto web-safe fiel de
"Nunito Rounded" indicada en la referencia — ver ADR-002.

## Radios y forma

Bordes amplios y redondeados en toda la UI: `--radius-sm` (0.625rem)
para controles pequeños, `--radius-md` (1rem) para tarjetas,
`--radius-lg` (1.5rem) para tarjetas destacadas/heroes, `--radius-pill`
para chips y el botón `+` de registro rápido.

## Navegación inferior

Cinco elementos, con mini-ilustraciones de dinosaurio (no solo
íconos de línea): 🦕 Hoy · Historia · botón central `+` (registro
rápido) · Salud · Perfil. Ver `src/components/nav/bottom-nav.tsx`
(M1).

## Mascota en contexto

Reutilizar los assets de `public/mascots/` en las secciones
correspondientes (Sueño, Alimentación, Salud, Recordatorios) en lugar
de generar nuevas ilustraciones inconsistentes (sección 74). Para
contextos sin asset propio (ej. crecimiento, celebración, calma,
noche) documentar como pendiente en `docs/PROGRESS.md` en vez de
inventar un estilo distinto.

## Estados de UI obligatorios por módulo

`loading, empty, error, offline, syncing, permission denied, no data,
stale data, success` — sección 56. Ningún módulo se considera
terminado sin contemplarlos.

## Accesibilidad

Contraste adecuado, labels, navegación por teclado, tamaño táctil,
`aria-*` donde corresponda, nunca color como único significado, modo
reducido de movimiento (`prefers-reduced-motion`, ya cableado en
`globals.css`), texto escalable, dark mode legible.
