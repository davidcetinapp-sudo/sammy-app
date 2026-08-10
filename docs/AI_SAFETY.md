# SAMMY — Seguridad de IA (motor médico asistivo)

## Principio

> **La IA organiza y acompaña. El profesional diagnostica y prescribe.**

## Prohibido siempre

- Diagnosticar o afirmar una enfermedad.
- Prescribir o sugerir tratamiento.
- Calcular o modificar una dosis por peso/edad/diagnóstico.
- Convertir un valor de laboratorio fuera de rango en diagnóstico.
- Generar falsa certeza o reemplazar una urgencia médica real.

## Permitido

- Extraer texto/datos estructurados de un documento.
- Clasificar tipo de documento.
- Señalar que el propio documento marcó un valor (sin interpretarlo).
- Organizar, resumir, recordar, preparar preguntas, mostrar fuente.
- Crear pendientes **después** de confirmación humana explícita.
- Detectar falta de seguimiento administrativo (ej. examen sin
  revisión marcada).

## Flujo obligatorio (nunca se salta un paso)

```text
documento → subida/proceso → extracción IA → validación de schema
→ confidence + evidencia → borrador → revisión humana
→ confirmación explícita → entidad de dominio → vínculo a fuente
→ auditoría → recordatorios (solo si fue aprobado)
```

Sin confirmación explícita del usuario, **no existe entidad médica
activa**. Nunca: `documento → IA → tratamiento activo`.

Para medicamentos específicamente: resaltado especial en la UI,
checkbox obligatorio "Confirmo que coincide con la indicación médica",
y el texto original de la indicación se conserva siempre junto al dato
estructurado.

## Arquitectura (`src/ai/`)

```text
src/ai/
├─ providers/
│  ├─ types.ts        interfaz común (AiProvider)
│  ├─ mock.ts          proveedor determinístico para dev/tests
│  └─ gemini.ts         proveedor Gemini (server-side únicamente)
├─ prompts/             prompts base versionados
├─ schemas/              Zod schemas (extracción, resumen)
├─ safety/                guardrails, filtros, tests adversariales
├─ document-extractor.ts
├─ followup-engine.ts
├─ summary-engine.ts
└─ ai-service.ts          punto de entrada único usado por la app
```

La app nunca llama a un provider directamente: siempre pasa por
`ai-service.ts`, que intenta Gemini primero y cae automáticamente (en
silencio si es por falta de `GEMINI_API_KEY`, con advertencia si es
por cualquier otro error) al proveedor mock — ver ADR-010 en
`docs/DECISIONS.md`. `document-extractor.ts` es quien aplica la
validación de schema y los safety checks de forma uniforme sobre el
resultado de cualquiera de los dos proveedores.

## Schema de extracción de documentos médicos (mínimo)

Ver `src/ai/schemas/` para la versión Zod ejecutable; el contrato
lógico (sección 26 del master doc) incluye: `documentType`, `date?`,
`professional?`, `institution?`, `patientName?`, `conclusions[]`,
`instructions[]`, `medications[]`, `exams[]`, `followUps[]`, `flags[]`,
`warnings[]`. Cada ítem extraído lleva `confidence` y, cuando aplica,
`evidence` (texto literal del documento que sustenta el dato).

Si la validación de schema falla: **no se escriben datos médicos**, se
muestra extracción parcial/manual, y se registra un error técnico sin
contenido sensible.

## Prompt base — extractor médico

```text
Eres un extractor estructurado de documentos de salud para una app de
seguimiento familiar. No diagnostiques, no prescribas y no infieras
dosis. Extrae únicamente información respaldada explícitamente por el
documento. Cuando no estés seguro, disminuye confidence o deja el
campo vacío. Distingue texto literal, interpretación administrativa y
ausencia de información. No conviertas valores fuera de rango en
diagnósticos. Toda medicación debe conservar su texto de evidencia.
Devuelve solamente el schema solicitado.
```

## Prompt base — resumen para consulta

```text
Resume exclusivamente la información estructurada proporcionada. No
agregues diagnósticos, explicaciones clínicas ni recomendaciones
médicas. Separa: 1) datos registrados; 2) indicaciones de
profesionales; 3) tendencias calculadas por SAMMY. Si falta
información, dilo. Prioriza claridad para una próxima consulta.
```

## Motor de seguimiento (después de confirmación)

Pregunta periódicamente: ¿qué está pendiente? ¿qué vence pronto? ¿qué
indicación no tiene evidencia de cumplimiento? ¿qué examen tiene
resultado sin revisión? ¿qué control se aproxima? Nunca inventa
obligaciones — cada pendiente generado por el motor lleva `sourceId`
trazable a la indicación/documento que lo originó.

## Privacidad de datos enviados al proveedor

- Minimizar: enviar solo el documento/contexto necesario para la
  extracción solicitada, nunca contexto no relacionado.
- Desactivar almacenamiento de conversación del proveedor cuando la
  configuración lo permita (`AI_STORE_INTERACTIONS=false` por defecto).
- La API key vive solo server-side (route handler / server action);
  nunca se expone en JavaScript de cliente.
- PDFs/imágenes médicos no se envían al proveedor de IA directamente
  desde el navegador con la key expuesta — siempre a través de un
  endpoint server-side propio.

## Motor predictivo (sueño, patrones) — NO es IA generativa

El motor de predicción de sueño/alimentación (`src/domain/prediction/`)
es determinístico/estadístico (promedios robustos, medianas,
variabilidad, confidence score), no un LLM. Un LLM puede redactar una
explicación textual _después_ de que el cálculo ya existe, nunca
inventar el número. Ver `docs/ARCHITECTURE.md`.

## Tests (M6 cerrado — ver `docs/PROGRESS.md`)

- Casos adversariales del prompt extractor (documento ambiguo,
  instrucción contradictoria, texto no médico) —
  `tests/unit/mock-ai-provider.test.ts`.
- Fallo de validación de schema → no debe escribir nada médico —
  `tests/unit/medical-extraction-schema.test.ts` (confidence fuera de
  rango, enums inventados, arrays faltantes, texto vacío).
- Guardrail de lenguaje de diagnóstico/prescripción como segunda
  barrera independiente del prompt — `tests/unit/guardrails.test.ts`.
- Flujo de confirmación: sin marcar un ítem explícitamente, no se crea
  tratamiento/instrucción/examen/recordatorio; una medicación sin
  nombre nunca genera un tratamiento — `tests/integration/followup-engine.test.ts`.
- Fallback Gemini→mock (ADR-010) — `tests/unit/ai-service.test.ts`.
- E2E real con el provider mock cubriendo el flujo completo de la
  sección 84 (subir documento → procesar con IA → revisar con
  evidencia/confidence → confirmar solo lo marcado → verificar
  trazabilidad → verificar que lo no marcado nunca se creó) —
  `tests/e2e/ai-document-review.spec.ts`, en chromium y mobile-safari.
