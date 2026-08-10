# SAMMY — Producto

> Fuente maestra: `Notas/SAMMY_CLAUDE_CODE_MASTER_LOOP (1).md`. Este
> documento resume el producto para referencia rápida del equipo/agente.

## Qué es

SAMMY no es solo un baby tracker. Es un **copiloto de crianza y
seguimiento infantil** para embarazo/prenatal, recién nacido, bebé,
toddler y primera infancia (hasta ~5 años).

Principio de producto:

> **Registrar → entender → anticipar → recordar → acompañar.**

Principio médico:

> **La IA organiza y acompaña. El profesional diagnostica y prescribe.**

## Lo que SAMMY hace

1. Registra la vida diaria del bebé (sueño, alimentación, pañales,
   extracción, síntomas, crecimiento).
2. Reduce carga mental (Centro de Prioridades, resumen diario).
3. Aprende rutinas y anticipa próximos eventos probables (motor
   predictivo local, determinístico — nunca LLM para cálculos).
4. Centraliza consultas, exámenes, tratamientos, vacunas y documentos.
5. Convierte indicaciones profesionales **confirmadas por el usuario**
   en hábitos y recordatorios — nunca automáticamente.
6. Prepara próximas consultas (resumen + preguntas guardadas).
7. Mantiene trazabilidad entre datos, indicaciones médicas y
   estimaciones propias (ver "Procedencia del dato" abajo).
8. Funciona sin internet y sincroniza al reconectar.
9. Soporta varios cuidadores con roles y permisos.
10. Ayuda sin sustituir al profesional de salud.

## Procedencia del dato (regla transversal)

Todo dato relevante se clasifica como:

- **Registrado** — introducido por un usuario o extraído de un
  documento y confirmado. Ej: `Peso: 6.72 kg — registrado el 13/08/2026`.
- **Indicado** — proviene explícitamente de un profesional/documento
  médico confirmado. Ej: `Registrar peso semanalmente — indicación de
Pediatría`.
- **Estimado** — calculado por el motor de SAMMY. Ej: `Próxima siesta
estimada: 14:20–14:40`.

La UI distingue estas tres categorías visualmente (color/etiqueta,
ver `docs/DESIGN_SYSTEM.md`). Una estimación nunca se presenta como
indicación médica.

## Marca

- Nombre: **SAMMY**. Slogan: **"Cada momento cuenta."**
- Mascota: dinosaurio verde amigable, crestas amarillo/naranja, ojos
  grandes, mejillas suaves — nunca amenazante. Variaciones
  contextuales: despierto, dormido, alimentación, pañal, salud,
  consulta, recordatorios, crecimiento, celebración, calma, noche.
- El acompañante in-app (gamificación cosmética) tiene nombre propio
  configurable por el usuario (demo: "Rex"); no es el nombre de marca.

## Público y etapas

Arquitectura preparada para prenatal → recién nacido → bebé → toddler
→ primera infancia. Los módulos visibles se adaptan por etapa (ver
`docs/DATA_MODEL.md`, perfil del bebé).

## Rutas principales

```text
/  /onboarding  /today  /history  /health  /profile  /register
/sleep  /feeding  /diapers  /pumping  /symptoms  /medications
/growth  /consultations  /exams  /vaccines  /documents  /reminders
/calm  /reports  /settings
```

## No objetivos / límites explícitos

- SAMMY no diagnostica, no prescribe, no calcula ni cambia dosis.
- SAMMY no reemplaza urgencias médicas.
- El detector de llanto y el generador de cuentos por IA son
  funciones experimentales/opcionales, nunca bloqueantes del producto
  principal.
