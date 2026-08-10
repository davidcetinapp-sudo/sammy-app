# SAMMY — MASTER LOOP PARA CLAUDE CODE
## Versión 1.0 — Fuente maestra de construcción

> **Proyecto:** SAMMY  
> **Slogan:** “Cada momento cuenta.”  
> **Ruta raíz esperada:** `Documentos/Proyectos/Sammy-App`  
> **Carpeta de referencia:** `Documentos/Proyectos/Sammy-App/Notas`  
> **Objetivo:** construir SAMMY de extremo a extremo hasta disponer de una PWA instalable, funcional online/offline, visualmente fiel a las referencias, segura, testeada, documentada y preparada para desplegarse en Vercel.

---

# 0. INSTRUCCIÓN PRINCIPAL PARA CLAUDE CODE

Claude: estás trabajando en **SAMMY**, una aplicación integral de acompañamiento, rutina y seguimiento de bebés y niños pequeños.

Tu trabajo NO consiste en crear una demo estática. Debes construir un producto funcional, mantenible y preparado para crecer.

Antes de modificar cualquier archivo:

1. Ubícate en `Documentos/Proyectos/Sammy-App`.
2. Busca la carpeta `Notas`.
3. Lee completamente este archivo.
4. Inspecciona todas las imágenes existentes en `Notas`.
5. Debes identificar, como mínimo, tres referencias visuales:
   - el logotipo definitivo de SAMMY;
   - la interfaz clara;
   - la interfaz oscura.
6. Si los nombres de archivo son distintos, no preguntes: identifica las imágenes por contenido.
7. Considera esas imágenes como **fuentes visuales primarias**.
8. No copies texto de ejemplo que deba ser dinámico. Por ejemplo, si una referencia muestra “Mateo”, el producto real debe usar el nombre configurado en el perfil. Para datos demo usa “Samuel”.
9. No conviertas las capturas completas en imágenes dentro de la aplicación. Debes reconstruir la interfaz con componentes reales.
10. Conserva la identidad visual de SAMMY:
    - dinosaurios amigables;
    - colores pastel;
    - fondos crema/blancos cálidos en modo claro;
    - navy/azul profundo en modo oscuro;
    - verde, turquesa, morado, azul, amarillo y coral como acentos;
    - bordes amplios y redondeados;
    - iconografía cercana y familiar;
    - mascotas dinosaurio contextuales;
    - navegación inferior amigable;
    - tipografía redondeada y legible;
    - logo SAMMY multicolor;
    - slogan exacto: **“Cada momento cuenta.”**
11. El ícono de aplicación debe contener:
    - el dinosaurio SAMMY;
    - la palabra `SAMMY`;
    - mantener la misma identidad del logo;
    - ser legible a tamaños pequeños.
12. Las huellas del logotipo deben respetar la referencia final incluida en `Notas`, especialmente alrededor de la **S** y la **Y**. No inventar huellas nuevas.

---

# 1. REGLA DEL LOOP

Trabaja en ciclos autónomos:

**PLANIFICAR → IMPLEMENTAR → PROBAR → REVISAR → CORREGIR → DOCUMENTAR → SIGUIENTE TAREA**

Nunca marques una tarea como terminada únicamente porque “el código parece correcto”.

Una tarea termina cuando:

- está implementada;
- tiene estados vacíos, carga y error;
- funciona en móvil;
- funciona en modo claro y oscuro;
- funciona offline cuando corresponda;
- respeta permisos;
- tiene pruebas suficientes;
- `lint` pasa;
- `typecheck` pasa;
- pruebas unitarias pasan;
- pruebas de integración relevantes pasan;
- pruebas E2E relevantes pasan;
- `build` pasa;
- no deja errores de consola;
- se documentó la decisión cuando fue arquitectónica;
- se actualizó `docs/PROGRESS.md`.

Si algo falla, corrígelo y repite el ciclo.

No detengas el trabajo para pedirme confirmación por decisiones técnicas ordinarias. Usa buenas prácticas, documenta la decisión y sigue.

Solo debes detenerte por:
- credenciales/API keys que no existan;
- decisiones irreversibles que tengan costo económico;
- acciones destructivas sobre información real;
- bloqueo externo real que no pueda resolverse localmente.

Cuando falten credenciales, implementa el adaptador, mocks y flujo completo; registra exactamente qué variable debe proporcionar el usuario y continúa con el resto.

---

# 2. OBJETIVO DE PRODUCTO

SAMMY no es únicamente un baby tracker.

SAMMY debe ser un **copiloto de crianza y seguimiento infantil** que:

1. registre la vida diaria del bebé;
2. reduzca carga mental;
3. aprenda rutinas;
4. anticipe próximos eventos probables;
5. centralice consultas y documentos;
6. convierta indicaciones profesionales confirmadas en hábitos y recordatorios;
7. permita preparar próximas consultas;
8. mantenga trazabilidad entre datos, indicaciones médicas y estimaciones de la app;
9. funcione sin internet;
10. sincronice cuando vuelva la conexión;
11. permita varios cuidadores;
12. ayude sin sustituir al profesional de salud.

Principio de producto:

> **Registrar → entender → anticipar → recordar → acompañar.**

Principio médico:

> **La IA organiza y acompaña. El profesional diagnostica y prescribe.**

---

# 3. REGLA DE PROCEDENCIA DE LA INFORMACIÓN

Todo dato relevante debe poder clasificarse claramente como:

### A. REGISTRADO
Dato introducido por un usuario o extraído de un documento y posteriormente confirmado.

Ejemplo:
`Peso: 6.72 kg — registrado el 13/08/2026`.

### B. INDICADO
Dato proveniente explícitamente de un profesional o documento médico confirmado.

Ejemplo:
`Registrar peso semanalmente — indicación de Pediatría`.

### C. ESTIMADO
Resultado calculado por el motor de SAMMY.

Ejemplo:
`Próxima siesta estimada: 14:20–14:40`.

La UI debe distinguir estas categorías visualmente.

Nunca presentar una estimación de SAMMY como una indicación médica.

---

# 4. PÚBLICO Y ETAPAS

Arquitectura preparada para:

- embarazo/prenatal;
- recién nacido;
- bebé;
- toddler;
- primera infancia, al menos hasta 5 años.

La experiencia y módulos visibles pueden adaptarse por etapa.

El perfil debe permitir:
- nombre;
- foto/avatar;
- fecha estimada de parto si prenatal;
- fecha de nacimiento;
- sexo opcional;
- datos de nacimiento opcionales;
- zona horaria;
- país;
- pediatra/profesionales;
- alergias registradas;
- información relevante agregada voluntariamente por los padres;
- preferencias de notificaciones;
- permisos para almacenamiento offline de información sensible.

---

# 5. STACK TÉCNICO BASE

Usa una arquitectura moderna y mantenible.

## Frontend
- Next.js con App Router.
- TypeScript estricto.
- Tailwind CSS.
- componentes accesibles y reutilizables.
- PWA instalable.
- responsive mobile-first.
- dark mode real basado en variables/tokens, no estilos duplicados.
- animaciones sutiles y respetando `prefers-reduced-motion`.

## Estado / datos locales
Implementar diseño **offline-first**.

Usa:
- IndexedDB mediante una capa robusta como Dexie;
- repositorios/servicios que separen UI de persistencia;
- cola explícita de sincronización;
- identificadores UUID/ULID generados localmente;
- timestamps de creación/modificación;
- estado de sincronización;
- manejo de conflictos.

No depender únicamente del cache implícito de Firestore para la lógica offline crítica.

## Backend
Firebase:
- Firebase Authentication;
- Cloud Firestore;
- Cloud Functions o endpoints server-side donde se requiera lógica privada;
- almacenamiento de archivos mediante Cloud Storage **solo si está configurado**;
- Firebase Cloud Messaging cuando sea viable;
- reglas de seguridad versionadas y testeadas.

IMPORTANTE:
Cloud Storage puede requerir un plan con facturación habilitada. No bloquees el proyecto por esto:
- crea un `FileStorageProvider`;
- implementa `LocalFileProvider` para desarrollo;
- implementa `FirebaseStorageProvider`;
- si Firebase Storage no está habilitado, la app debe seguir funcionando localmente.

## Despliegue
- Vercel para frontend.
- Firebase para servicios cloud.
- variables en `.env.local`.
- generar `.env.example`.
- nunca hardcodear secretos.

---

# 6. ESTRUCTURA INICIAL DEL REPOSITORIO

Claude debe crear o normalizar al menos:

```text
Sammy-App/
├─ Notas/
│  ├─ [logo]
│  ├─ [ui-clara]
│  ├─ [ui-oscura]
│  └─ SAMMY_CLAUDE_CODE_MASTER_LOOP.md
├─ .claude/
│  ├─ settings.json
│  └─ agents/
├─ docs/
│  ├─ PRODUCT.md
│  ├─ ARCHITECTURE.md
│  ├─ DESIGN_SYSTEM.md
│  ├─ DATA_MODEL.md
│  ├─ AI_SAFETY.md
│  ├─ SECURITY.md
│  ├─ OFFLINE_SYNC.md
│  ├─ PROGRESS.md
│  ├─ DECISIONS.md
│  ├─ RISKS.md
│  ├─ QA.md
│  └─ RELEASE_CHECKLIST.md
├─ public/
│  ├─ brand/
│  ├─ mascots/
│  ├─ sounds/
│  └─ icons/
├─ src/
│  ├─ app/
│  ├─ components/
│  ├─ features/
│  ├─ lib/
│  ├─ db/
│  ├─ sync/
│  ├─ ai/
│  ├─ domain/
│  ├─ hooks/
│  ├─ stores/
│  ├─ styles/
│  └─ test/
├─ scripts/
│  ├─ quality-gate.mjs
│  ├─ stop-gate.mjs
│  └─ seed-demo.mjs
├─ tests/
│  ├─ unit/
│  ├─ integration/
│  ├─ e2e/
│  └─ security/
├─ firebase/
│  ├─ firestore.rules
│  ├─ firestore.indexes.json
│  └─ storage.rules
├─ CLAUDE.md
├─ .env.example
├─ package.json
└─ README.md
```

Adapta si el framework crea convenciones adicionales.

---

# 7. CLAUDE.md DEL PROYECTO

Crear `CLAUDE.md` con reglas resumidas de este documento.

Debe recordarle permanentemente a Claude:

- leer `docs/PROGRESS.md` antes de trabajar;
- no romper módulos ya aprobados;
- probar cambios;
- no inventar requisitos médicos;
- mantener SAMMY visualmente fiel a referencias;
- preservar offline-first;
- no colocar API keys en cliente;
- no almacenar datos médicos en logs;
- actualizar documentación;
- continuar con el siguiente ítem abierto;
- no declarar “done” si los gates fallan.

---

# 8. SISTEMA VISUAL

Extrae de las imágenes de `Notas` un sistema de diseño consistente.

Crear `docs/DESIGN_SYSTEM.md` y tokens.

## Identidad
Marca: **SAMMY**  
Slogan: **Cada momento cuenta.**

## Mascota
SAMMY:
- dinosaurio verde;
- crestas amarillo/naranja;
- ojos grandes;
- mejillas suaves;
- personalidad cálida;
- nunca debe verse amenazante.

Variaciones contextuales:
- despierto;
- dormido;
- alimentación;
- pañal;
- salud/médico;
- consulta;
- recordatorios;
- crecimiento;
- celebración;
- calma;
- noche.

## Logo
- reconstruir visualmente a partir de la referencia;
- SAMMY multicolor;
- huellas correctas alrededor de S y Y;
- slogan exacto;
- exportar versiones apropiadas para uso web;
- si no es posible vectorizar fielmente de forma automática, conservar la referencia raster original y crear un componente wordmark equivalente sin degradar el original.

## Navegación inferior
Mantener la sensación de la referencia:
- 🦕 Hoy
- dinosaurio/ícono Historia
- botón central `+`
- dinosaurio/ícono Salud
- dinosaurio/ícono Perfil

Usar mini dinosaurios/emojis/ilustraciones cercanas donde aporten valor, sin saturar.

## Modo claro
- crema/blanco cálido;
- tarjetas blancas;
- texto navy;
- suaves tonos pastel;
- sombras discretas.

## Modo oscuro
- navy muy profundo;
- tarjetas ligeramente más claras;
- tipografía clara;
- acentos vivos;
- púrpura para sueño;
- verde/turquesa para acciones;
- evitar negro puro si rompe estética.

## Tipografía
Usar una fuente redondeada cercana a la referencia, idealmente Nunito/Nunito Sans o equivalente web seguro.

---

# 9. NAVEGACIÓN PRINCIPAL

Rutas principales esperadas:

```text
/
 /onboarding
 /today
 /history
 /health
 /profile
 /register
 /sleep
 /feeding
 /diapers
 /pumping
 /symptoms
 /medications
 /growth
 /consultations
 /exams
 /vaccines
 /documents
 /reminders
 /calm
 /reports
 /settings
```

Usa modales/sheets cuando mejoren velocidad de registro, pero mantén rutas navegables para estados complejos.

---

# 10. HOME / HOY

Debe responder tres preguntas:

1. ¿Cómo está el bebé hoy?
2. ¿Qué probablemente necesita después?
3. ¿Qué debo hacer o recordar?

Contenido:
- saludo contextual;
- nombre y edad exacta;
- SAMMY contextual;
- próximo evento estimado;
- próxima siesta;
- próxima alimentación probable;
- pendientes importantes;
- indicadores de hoy;
- acceso rápido a registrar;
- estado offline/sincronización solo cuando sea relevante;
- resumen del día;
- próximos controles;
- recomendaciones organizativas no médicas.

No convertirla en un dashboard saturado.

---

# 11. REGISTRO RÁPIDO

El botón `+` debe permitir registrar:

- sueño;
- alimentación;
- pañal;
- extracción;
- síntoma/temperatura;
- medicamento;
- crecimiento;
- consulta;
- examen;
- vacuna;
- documento;
- nota/evento.

Objetivo UX:
- acciones frecuentes en máximo 2–3 toques;
- recordar favoritos/uso frecuente;
- funcionar offline;
- timestamps editables;
- undo cuando sea seguro.

---

# 12. SUEÑO

Implementar:

- inicio/fin;
- sueño nocturno;
- siestas;
- despertares;
- ventanas de vigilia;
- duración total;
- distribución día/noche;
- promedios;
- historial;
- gráficas;
- calidad del registro;
- próxima siesta estimada;
- intervalo de confianza;
- hora probable de dormir.

## Motor predictivo local
No usar LLM para cada predicción.

Crear un motor determinístico/estadístico local.

Inputs:
- edad;
- últimas ventanas de vigilia;
- duración de siestas;
- sueño nocturno;
- hora del día;
- patrón de últimos 7/14/30 días;
- error histórico de predicciones;
- volumen de datos disponible.

Outputs:
- próxima ventana probable;
- intervalo;
- confidence score;
- explicación breve;
- nivel de datos: insuficiente / moderado / alto.

Guardar:
- predicción;
- valor real posterior;
- error;
- recalibración.

El algoritmo debe tener pruebas unitarias y ser reemplazable en el futuro.

Nunca presentar como recomendación médica.

---

# 13. ALIMENTACIÓN

Soportar:

## Lactancia
- lado izquierdo/derecho;
- inicio/fin;
- duración;
- alternancia.

## Biberón
- leche materna;
- fórmula;
- otro;
- ml/oz con conversión.

## Alimentación complementaria
- alimento;
- cantidad aproximada;
- aceptación;
- observaciones;
- reacción opcional.

## Inteligencia
- intervalos promedio;
- próxima alimentación probable;
- patrones de horario;
- sin hacer recomendaciones nutricionales clínicas.

---

# 14. PAÑALES

Registrar:
- mojado;
- deposición;
- mixto;
- opcional: color/consistencia;
- observaciones.

Mostrar:
- conteo diario;
- histórico.

Evitar análisis médico automático basado únicamente en pañales.

---

# 15. EXTRACCIÓN

Registrar:
- inicio/fin;
- lado;
- cantidad;
- total;
- notas;
- almacenamiento opcional.

Estadísticas:
- promedio;
- tendencia;
- cantidad diaria.

---

# 16. CRECIMIENTO

Registrar:
- peso;
- talla;
- perímetro cefálico;
- fecha;
- fuente;
- profesional/documento asociado.

Mostrar gráficas históricas.

Permitir referencias de crecimiento oficiales solo cuando estén implementadas correctamente y claramente etiquetadas como referencia.

No diagnosticar.

---

# 17. SÍNTOMAS Y EVENTOS

Registro rápido:
- temperatura;
- tos;
- vómito;
- congestión;
- erupción;
- deposición inusual;
- llanto inusual;
- accidente/evento;
- otro.

Campos:
- inicio;
- duración;
- severidad subjetiva;
- nota;
- imagen opcional;
- temperatura/unidad cuando aplique.

Permitir usar este historial para preparar una consulta.

No diagnosticar.

Para eventos potencialmente urgentes, la aplicación puede indicar que el usuario busque atención profesional, pero no debe sustituir evaluación médica.

---

# 18. SALUD

Dashboard Salud:
- Consultas;
- Exámenes;
- Tratamientos;
- Vacunas;
- Crecimiento;
- Documentos;
- Pendientes;
- Completados;
- Vencidos;
- próxima consulta;
- botón “Preparar consulta”.

Visual más sobria que la rutina diaria, manteniendo identidad SAMMY.

---

# 19. CONSULTAS

Cada consulta:

- fecha;
- hora;
- especialidad;
- profesional;
- centro;
- motivo;
- notas;
- conclusiones;
- indicaciones;
- archivos asociados;
- próxima consulta;
- preguntas;
- estado.

Estados:
- programada;
- realizada;
- cancelada;
- reprogramada.

Después de consulta:
- permitir subir fotos/PDF;
- activar flujo de IA;
- presentar extracción para confirmación;
- convertir información confirmada en seguimiento.

---

# 20. EXÁMENES

Ciclo:

`Solicitado → Programado → Realizado → Resultado cargado → Revisado`

Campos:
- nombre;
- orden;
- profesional;
- fecha solicitada;
- fecha programada;
- fecha realizada;
- resultado;
- documento;
- revisión;
- consulta asociada.

Alertar cuando un resultado nuevo aún no esté marcado como revisado, sin interpretar clínicamente por defecto.

---

# 21. VACUNAS

Registrar:
- vacuna;
- dosis;
- fecha;
- institución;
- lote opcional;
- documento/carné;
- próxima dosis registrada.

Arquitectura preparada para esquemas oficiales por país como referencia futura.

No inferir automáticamente calendarios clínicos sin fuente y configuración.

---

# 22. MEDICAMENTOS Y TRATAMIENTOS

Un tratamiento debe contener:
- medicamento;
- instrucción textual original;
- dosis solo cuando haya sido registrada/confirmada;
- unidad;
- frecuencia;
- duración;
- inicio;
- fin;
- fuente;
- profesional;
- documento asociado;
- recordatorios;
- cumplimiento.

UI:
- “Día X de Y”;
- horario;
- completado/omitido;
- registro de administración.

REGLA CRÍTICA:
SAMMY jamás calcula ni modifica una dosis por peso, edad o diagnóstico.

La IA puede EXTRAER una dosis del documento, pero:
1. debe mostrarla como “extraída”;
2. debe exigir confirmación humana;
3. nunca crear un recordatorio automático hasta la confirmación;
4. conservar vínculo al documento fuente.

---

# 23. DOCUMENTOS

Tipos:
- orden médica;
- fórmula;
- laboratorio;
- epicrisis;
- consulta;
- carné de vacunación;
- imagen;
- PDF;
- otro.

Metadatos:
- tipo;
- fecha;
- profesional;
- bebé;
- etiquetas;
- consulta/examen relacionado;
- hash;
- estado de IA;
- extracción confirmada;
- acceso.

Archivos médicos deben respetar permisos y seguridad.

---

# 24. MOTOR IA — ARQUITECTURA

Crear una capa:

```text
src/ai/
├─ providers/
│  ├─ gemini.ts
│  ├─ mock.ts
│  └─ types.ts
├─ prompts/
├─ schemas/
├─ safety/
├─ document-extractor.ts
├─ followup-engine.ts
├─ summary-engine.ts
└─ ai-service.ts
```

No acoplar la aplicación a un único modelo.

Variables:

```env
AI_PROVIDER=gemini
GEMINI_API_KEY=
GEMINI_MODEL=
AI_STORE_INTERACTIONS=false
```

La API key siempre server-side.

No exponer secretos en JavaScript cliente.

---

# 25. GEMINI COMO PROVEEDOR IA PRINCIPAL

Implementar Gemini como proveedor inicial para:
- PDF;
- imágenes;
- texto;
- extracción estructurada.

Usar salida estructurada validada con schema (Zod/JSON Schema).

No fijar un nombre de modelo obsoleto si no es necesario:
- permitir `GEMINI_MODEL` por variable;
- documentar un valor probado en el momento de implementación.

Para datos sensibles:
- evitar almacenamiento de conversación del proveedor cuando la API/configuración permita desactivarlo;
- minimizar datos enviados;
- enviar solo el documento/contexto necesario;
- no enviar información no relacionada.

---

# 26. IA: EXTRACCIÓN DE DOCUMENTOS MÉDICOS

Schema mínimo:

```ts
type MedicalDocumentExtraction = {
  documentType:
    | "prescription"
    | "lab_result"
    | "medical_order"
    | "consultation"
    | "vaccination"
    | "discharge"
    | "other";
  date?: string;
  professional?: {
    name?: string;
    specialty?: string;
  };
  institution?: string;
  patientName?: string;
  conclusions: Array<{
    text: string;
    confidence: number;
    evidence?: string;
  }>;
  instructions: Array<{
    text: string;
    type:
      | "medication"
      | "exam"
      | "follow_up"
      | "measurement"
      | "habit"
      | "other";
    dueDate?: string;
    frequency?: string;
    duration?: string;
    confidence: number;
    evidence?: string;
  }>;
  medications: Array<{
    name?: string;
    doseText?: string;
    frequencyText?: string;
    durationText?: string;
    confidence: number;
    evidence?: string;
  }>;
  exams: Array<{
    name?: string;
    date?: string;
    confidence: number;
    evidence?: string;
  }>;
  followUps: Array<{
    text: string;
    dueDate?: string;
    confidence: number;
    evidence?: string;
  }>;
  flags: Array<{
    text: string;
    source: "document";
  }>;
  warnings: string[];
};
```

Todos los outputs deben validarse.

Si la validación falla:
- no escribir datos médicos;
- mostrar extracción parcial/manual;
- registrar error técnico sin contenido sensible.

---

# 27. FLUJO DE CONFIRMACIÓN IA

Nunca:

`Documento → IA → tratamiento activo`

Siempre:

`Documento → IA → propuesta → revisión humana → confirmación → dato estructurado → recordatorio`

Pantalla de revisión:
- dato extraído;
- evidencia/fuente;
- confidence;
- editar;
- aceptar;
- descartar.

Para medicamentos:
- resaltado especial;
- confirmación explícita;
- checkbox “Confirmo que coincide con la indicación médica”;
- conservar texto original.

---

# 28. IA: MOTOR DE SEGUIMIENTO

Después de confirmar indicaciones:

Crear acciones estructuradas.

Ejemplos:
- control en 3 meses;
- registrar peso semanal;
- realizar examen;
- cargar resultado;
- revisar resultado con profesional;
- completar tratamiento.

El motor debe preguntarse periódicamente:
- ¿qué está pendiente?
- ¿qué vence pronto?
- ¿qué indicación no tiene evidencia de cumplimiento?
- ¿qué examen tiene resultado pero no revisión?
- ¿qué control se aproxima?

No inventar obligaciones.

Cada pendiente debe tener `sourceId`.

---

# 29. IA: RESUMEN PARA CONSULTA

Generar resumen basado únicamente en información registrada:

- período;
- crecimiento;
- sueño;
- alimentación;
- síntomas;
- tratamientos;
- exámenes;
- vacunas;
- eventos;
- pendientes;
- preguntas guardadas.

El resumen debe separar:
- datos registrados;
- indicaciones previas;
- estimaciones/tendencias.

Permitir:
- visualizar;
- editar;
- exportar PDF;
- compartir manualmente.

No diagnosticar.

---

# 30. PREGUNTAS PARA EL PROFESIONAL

En cualquier pantalla relevante:
`+ Preguntar en próxima consulta`

Campos:
- pregunta;
- fecha;
- contexto;
- categoría;
- consulta objetivo;
- respuesta posterior.

Antes de consulta:
- lista pendiente.

Después:
- marcar consultada;
- guardar respuesta.

---

# 31. RECORDATORIOS

Tipos:
- medicamento;
- seguimiento;
- consulta;
- examen;
- vacuna;
- peso/medición;
- documento;
- pregunta;
- rutina.

Prioridades:
- ahora;
- hoy;
- próximos;
- vencidos.

Evitar sobre-notificar.

Crear sistema de preferencia:
- silenciosas;
- normales;
- importantes;
- ventanas horarias;
- modo noche.

Cuando las notificaciones push no estén disponibles:
- mantener recordatorios in-app;
- usar notificaciones locales/PWA cuando sea técnicamente posible.

---

# 32. “CENTRO DE PRIORIDADES”

SAMMY debe reducir carga mental.

Pantalla/tarjeta:
- máximo de ítems realmente importantes;
- priorización por vencimiento, importancia y fuente;
- no usar técnicas de miedo;
- no convertir una estimación de sueño en alarma médica.

Ejemplo:
- Medicamento registrado: ahora.
- Posible siesta: ~40 min.
- Consulta: en 4 días.

---

# 33. HISTORIA / TIMELINE

Timeline única:

- sueño;
- alimentación;
- pañal;
- temperatura;
- consulta;
- indicación;
- tratamiento;
- examen;
- vacuna;
- crecimiento;
- documento;
- nota.

Filtros:
- fecha;
- categoría;
- usuario/cuidador;
- salud/rutina.

Agrupar por día.

---

# 34. RESUMEN DIARIO

Generar:
- sueño total;
- alimentación;
- pañales;
- tratamientos;
- síntomas relevantes registrados;
- pendientes;
- mañana/próximos.

Usar reglas determinísticas primero.

La IA puede redactar una narrativa opcional, pero nunca inventar datos.

---

# 35. CALMA

Implementar:

- ruido blanco;
- lluvia;
- latidos;
- océano;
- ambiente;
- favoritos;
- temporizador;
- reproducción offline;
- volumen seguro a nivel UX (sin afirmar calibración de dB si el dispositivo no puede medirla).

Usar audios propios/libres de uso o placeholders claramente identificados durante desarrollo.

No descargar contenido con copyright sin licencia.

---

# 36. DETECTOR DE LLANTO

Arquitectura experimental y separada.

Objetivo:
- análisis local/on-device cuando sea posible;
- no enviar audio crudo a nube por defecto;
- procesamiento por ventanas de audio;
- clasificación “posible llanto” con confidence;
- consentimiento explícito para micrófono;
- indicador permanente cuando está escuchando;
- no grabar audio permanentemente;
- no usar en segundo plano de forma engañosa.

Flujo:
`micrófono → features/modelo local → confidence → posible llanto → acción configurada`

Acciones:
- mostrar alerta;
- iniciar sonido favorito si usuario habilitó automatización;
- registrar evento opcional.

Debe existir `CryDetectionProvider` para poder sustituir el modelo.

Si no hay modelo local viable en primera implementación:
- construir UI, permisos, servicio abstracto, mock y feature flag;
- no simular que está funcionando en producción.

---

# 37. APRENDIZAJE DE SONIDOS

Después de una sesión de calma:
- preguntar opcionalmente si ayudó;
- guardar feedback.

Estadísticas:
- intentos;
- respuestas positivas;
- contexto (día/noche) sin inferencias médicas.

Luego ordenar favoritos por preferencia individual.

---

# 38. CUENTOS

Incluir contenido local original/placeholder:
- cuentos cortos;
- nombre del bebé como variable;
- favoritos;
- modo noche.

No incorporar material protegido sin permiso.

IA generativa opcional:
- proveedor desacoplado;
- no necesaria para funcionamiento principal.

---

# 39. ACOMPAÑANTE / GAMIFICACIÓN

El dinosaurio SAMMY es un acompañante.

Puede:
- cambiar pose según contexto;
- dormir;
- comer;
- jugar;
- celebrar;
- acompañar salud.

Gamificación discreta:
- logros por constancia de registros;
- logros por completar seguimientos;
- sin castigar al usuario;
- sin rachas que generen culpa;
- nunca gamificar administración de medicamentos como si fuera un juego infantil.

El acompañante puede tener nivel/XP puramente cosmético.

---

# 40. CUIDADORES Y ROLES

Roles sugeridos:

## Owner/Tutor
- acceso completo;
- salud;
- documentos;
- invitaciones;
- configuración.

## Caregiver
- rutina;
- registros autorizados;
- acceso de salud opcional.

## Viewer
- lectura según permisos.

Permisos granulares:
- rutina;
- crecimiento;
- salud;
- documentos;
- tratamientos;
- configuración.

Cada cambio relevante debe guardar:
- usuario;
- timestamp;
- acción.

---

# 41. AUDITORÍA

Crear `auditEvents` para operaciones críticas:
- indicación creada/editada;
- medicamento confirmado;
- tratamiento modificado;
- documento borrado;
- permisos cambiados;
- cuidador agregado/eliminado.

No almacenar documento completo en audit log.

---

# 42. OFFLINE-FIRST

La app debe permitir offline:

- abrir datos recientes;
- registrar eventos;
- iniciar/detener sueño;
- alimentación;
- pañal;
- síntomas;
- crecimiento;
- tratamiento;
- notas;
- recordatorios locales;
- sonidos descargados;
- ver historial cacheado.

Cada entidad sincronizable debe incluir:

```ts
{
  id: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  deviceId: string;
  syncStatus: "local" | "pending" | "synced" | "conflict" | "error";
  version: number;
  deletedAt?: string;
}
```

---

# 43. COLA DE SINCRONIZACIÓN

Implementar:
- `syncQueue`;
- retry con backoff;
- idempotencia;
- estado visible solo cuando haga falta;
- reconciliación;
- tombstones para borrado;
- conflicto.

Política de conflictos:
- datos de rutina: preferir merge por evento/id;
- edición simultánea del mismo evento: conservar versiones y pedir resolución cuando sea sensible;
- indicaciones/tratamientos: no hacer last-write-wins silencioso;
- datos médicos requieren trazabilidad.

Tests:
- crear offline → reconectar → sincronizar;
- modificar dos dispositivos;
- borrar offline;
- error de red;
- token expirado.

---

# 44. FIRESTORE — MODELO CONCEPTUAL

Colecciones orientativas:

```text
users/
families/
babies/
caregiverMemberships/
events/
sleepSessions/
feedingSessions/
diaperEvents/
pumpingSessions/
symptomEvents/
growthMeasurements/
consultations/
medicalInstructions/
treatments/
medicationAdministrations/
exams/
vaccinations/
documents/
reminders/
questions/
predictions/
calmSessions/
achievements/
auditEvents/
syncMetadata/
```

Evaluar subcolecciones vs colecciones globales según reglas, consultas y escalabilidad.

Documentar decisión en `docs/DATA_MODEL.md`.

---

# 45. SEGURIDAD FIREBASE

Crear y probar reglas.

Principios:
- deny by default;
- usuario solo ve familias donde tiene membership;
- permisos por rol;
- salud/documentos más restrictivos;
- no confiar en campos enviados por cliente para permisos;
- validar ownership;
- limitar campos mutables cuando sea crítico;
- Storage aislado por familia/bebé.

No dejar reglas abiertas tipo `allow read, write: if true`.

---

# 46. PRIVACIDAD

Datos infantiles y médicos son sensibles.

Implementar:
- consentimiento;
- política de privacidad placeholder editable;
- exportar datos;
- eliminar cuenta/familia;
- eliminar documentos;
- revocar cuidadores;
- borrar cache local;
- “Dispositivo confiable” antes de conservar información sensible offline;
- bloqueo opcional mediante PIN local/biometría si posteriormente se integra nativo; en PWA al menos PIN opcional local sin prometer seguridad biométrica si no existe.

Evitar analytics invasivos.

No enviar contenido médico a analytics.

---

# 47. AUTENTICACIÓN

Implementar:
- email/password;
- Google Sign-In si configuración Firebase lo permite;
- recuperación de contraseña;
- cerrar sesión;
- sesión persistente;
- onboarding posterior.

No bloquear experiencia demo local durante desarrollo.

---

# 48. ONBOARDING

Flujo:
1. Bienvenida SAMMY.
2. Crear cuenta.
3. Crear familia.
4. Crear perfil.
5. Etapa prenatal o fecha de nacimiento.
6. Nombre.
7. preferencias.
8. permiso de notificaciones.
9. preferencia de modo.
10. explicar privacidad/offline.
11. invitar cuidador opcional.

No pedir 30 campos antes de entrar.

---

# 49. PRENATAL

Si perfil prenatal:
- controles;
- exámenes;
- documentos;
- citas;
- notas;
- preguntas;
- recordatorios.

Al registrar nacimiento:
- transición del mismo perfil;
- conservar historia prenatal;
- activar módulos de recién nacido.

---

# 50. REPORTES PDF

Generar reportes:
- resumen para consulta;
- crecimiento;
- seguimiento médico;
- sueño;
- eventos.

PDF debe:
- tener fecha;
- nombre;
- intervalo;
- procedencia de información;
- leyenda `Registrado / Indicado / Estimado`;
- disclaimer apropiado;
- permitir descarga local.

---

# 51. ACCESIBILIDAD

Obligatorio:
- contraste adecuado;
- labels;
- navegación por teclado;
- botones de tamaño táctil;
- aria cuando corresponda;
- no usar color como único significado;
- modo reducido de movimiento;
- textos escalables;
- dark mode legible.

---

# 52. INTERNACIONALIZACIÓN

Construir con i18n desde inicio:
- español `es-CO` como idioma principal;
- estructura preparada para inglés;
- fechas localizadas;
- 12/24 h configurable;
- kg/lb;
- cm/in;
- ml/oz;
- °C/°F.

No hardcodear textos dispersos.

---

# 53. ESTADÍSTICAS

Implementar visualizaciones útiles:
- sueño;
- alimentación;
- crecimiento;
- extracción;
- seguimiento.

Evitar gráficas decorativas sin significado.

Estados:
- pocos datos;
- suficiente historial;
- filtros 7/14/30 días.

---

# 54. MOTOR DE PATRONES

Crear capa independiente:

```text
src/domain/prediction/
```

Debe generar:
- promedios robustos;
- medianas cuando corresponda;
- variabilidad;
- tendencias simples;
- confidence;
- explicaciones.

No usar un LLM para cálculos cuantitativos.

La IA puede redactar el resultado después de que los cálculos estén hechos.

---

# 55. MOTOR DE PRIORIDADES

Score conceptual:

```text
priority =
  urgency
+ medicalSourceWeight
+ overdueWeight
+ userPinnedWeight
- notificationFatiguePenalty
```

No usar el score para inventar gravedad clínica.

Separar:
- importancia operacional;
- urgencia temporal;
- fuente médica.

---

# 56. ESTADOS DE UI

Cada módulo debe contemplar:
- loading;
- empty;
- error;
- offline;
- syncing;
- permission denied;
- no data;
- stale data;
- success.

No dejar placeholders de desarrollo visibles.

---

# 57. SEED DE DEMOSTRACIÓN

Crear datos demo con nombre **Samuel**.

Ejemplos:
- 4 meses;
- sueño;
- alimentación;
- pañales;
- peso;
- consulta pediátrica;
- hemograma pendiente;
- seguimiento de peso;
- recordatorios.

Todo debe ser inequívocamente demo en entorno de desarrollo.

---

# 58. TESTING

Configurar:

## Unit
- Vitest/Jest;
- motores predictivos;
- prioridad;
- parsing;
- fechas;
- conversiones;
- validación schemas;
- sincronización.

## Component
- componentes críticos.

## Integration
- repositorios;
- IndexedDB;
- servicios;
- IA mock;
- reglas de permisos.

## E2E
Playwright:
- onboarding;
- registrar sueño;
- finalizar sueño;
- alimentación;
- pañal;
- consulta;
- documento con mock IA;
- confirmar indicación;
- crear recordatorio;
- offline/reconnect;
- dark mode;
- cambio de cuidador;
- PDF.

## Security
- Firebase Emulator cuando sea posible;
- tests de Firestore/Storage rules.

---

# 59. QUALITY GATE

Crear script `scripts/quality-gate.mjs`.

Debe ejecutar secuencialmente los scripts disponibles:

```text
format/check
lint
typecheck
test
test:integration
test:e2e (modo adecuado)
build
```

Permitir separar E2E pesado durante iteración, pero antes de release debe pasar todo.

Crear en `package.json`:

```json
{
  "scripts": {
    "lint": "...",
    "typecheck": "...",
    "test": "...",
    "test:integration": "...",
    "test:e2e": "...",
    "build": "...",
    "quality": "node scripts/quality-gate.mjs"
  }
}
```

---

# 60. STOP GATE DEL LOOP

Crear `scripts/stop-gate.mjs`.

El script debe comprobar:

1. `docs/PROGRESS.md` no contiene tareas P0/P1 abiertas correspondientes al milestone actual;
2. existe `docs/QA.md`;
3. existe registro del último quality gate aprobado;
4. no hay marcador `BLOCKING`;
5. no hay `TODO_CRITICAL`.

Si faltan condiciones, devolver instrucciones claras para continuar.

Configurar un Stop hook de Claude Code de forma compatible con la versión instalada.

El hook debe:
- evitar ciclos infinitos;
- considerar `stop_hook_active`;
- bloquear solo cuando haya trabajo concreto pendiente;
- no repetir sin progreso;
- usar el máximo de continuaciones con prudencia.

Si la versión instalada soporta `/goal`, preferir usarlo para sesiones de construcción largas.

---

# 61. OBJETIVO PARA `/goal`

Cuando el usuario inicie Claude Code, debe poder ejecutar conceptualmente:

```text
/goal Construye SAMMY conforme a Notas/SAMMY_CLAUDE_CODE_MASTER_LOOP.md.
Continúa por el siguiente ítem abierto de docs/PROGRESS.md.
No finalices mientras existan tareas del milestone actual sin completar,
el quality gate falle, el build falle o haya errores críticos.
```

Para trabajo no atendido, combinar únicamente con el modo de permisos que el usuario considere seguro.

No recomendar bypass irrestricto de seguridad.

---

# 62. SUBAGENTES

Crear agentes especializados si Claude Code soporta esa función en la versión instalada.

Roles:

## product-architect
- modelo de dominio;
- alcance;
- coherencia.

## ui-reviewer
- referencias visuales;
- responsive;
- light/dark;
- accesibilidad.

## backend-security
- Firebase;
- reglas;
- auth;
- privacidad.

## offline-sync
- IndexedDB;
- conflictos;
- queue.

## ai-safety
- schemas;
- prompts;
- medicina;
- extracción;
- guardrails.

## test-reviewer
- cobertura;
- E2E;
- regresiones.

Usar subagentes para revisar, no para crear seis implementaciones incompatibles.

El agente principal es responsable de integrar.

---

# 63. PROGRESO

Crear `docs/PROGRESS.md` con esta estructura:

```md
# SAMMY Progress

## Milestone actual
M0 / M1 / ...

## En curso
- [ ] ID — tarea

## Pendientes P0
- [ ] ...

## Pendientes P1
- [ ] ...

## Pendientes P2
- [ ] ...

## Terminadas
- [x] ...

## Bloqueos externos
- ...

## Último quality gate
fecha / commit / resultado
```

Siempre actualizar al finalizar una tarea.

---

# 64. MILESTONES

## M0 — Fundación
- repositorio;
- Next.js;
- TypeScript;
- Tailwind;
- PWA;
- tests;
- Firebase adapters;
- IndexedDB;
- design tokens;
- light/dark;
- docs;
- CLAUDE.md;
- loop.

## M1 — Identidad y shell
- logo;
- app icon;
- SAMMY mascot assets;
- nav;
- layouts;
- responsive;
- onboarding;
- auth.

## M2 — Core offline
- IndexedDB;
- repositories;
- sync queue;
- state;
- network handling;
- demo seed.

## M3 — Rutina
- Today;
- registrar;
- sleep;
- feeding;
- diapers;
- pumping;
- symptoms;
- notes.

## M4 — Inteligencia local
- sleep prediction;
- feeding patterns;
- summaries;
- confidence;
- priority engine.

## M5 — Salud
- health hub;
- consultations;
- exams;
- treatments;
- medications;
- vaccinations;
- growth;
- documents;
- questions.

## M6 — IA médica asistiva
- Gemini provider;
- PDF/image extraction;
- structured output;
- confirmation flow;
- follow-up generation;
- summary for consultation;
- safety tests.

## M7 — Recordatorios
- reminders;
- notification preferences;
- in-app;
- push where available;
- pending/overdue;
- fatigue handling.

## M8 — Familia
- caregivers;
- invitations;
- roles;
- permissions;
- audit.

## M9 — Calma
- sounds;
- offline audio;
- timer;
- favorites;
- feedback;
- cry detection abstraction;
- feature flag;
- local model if viable.

## M10 — Reports
- PDF;
- history exports;
- consultation report.

## M11 — Hardening
- security rules;
- emulator;
- a11y;
- performance;
- dark mode QA;
- offline E2E;
- visual QA;
- error handling.

## M12 — Release
- env docs;
- Firebase setup;
- Vercel config;
- production build;
- release checklist;
- final smoke test.

---

# 65. ORDEN DE IMPLEMENTACIÓN

No saltar a la IA antes de establecer dominio y persistencia.

Orden obligatorio:

1. Inspeccionar repo y Notas.
2. Crear docs y plan.
3. Configurar base.
4. Crear design system.
5. Crear shell.
6. IndexedDB.
7. domain model.
8. rutina.
9. sync.
10. Firebase.
11. salud.
12. IA.
13. recordatorios.
14. familia/permisos.
15. calma.
16. reportes.
17. hardening.
18. deploy.

Puede haber trabajo paralelo de subagentes, pero respetar dependencias.

---

# 66. REGLAS PARA IA MÉDICA

Prohibido:
- diagnosticar;
- afirmar enfermedad;
- prescribir;
- calcular dosis;
- cambiar dosis;
- decir que un resultado “significa” una enfermedad sin profesional;
- reemplazar urgencias;
- generar falsa certeza;
- convertir rangos de laboratorio en diagnóstico.

Permitido:
- extraer texto/datos;
- clasificar documentos;
- señalar que el propio documento/laboratorio marcó un valor;
- organizar;
- resumir;
- crear pendientes después de confirmación;
- recordar;
- preparar preguntas;
- mostrar fuente;
- generar reportes;
- detectar falta de seguimiento administrativo.

---

# 67. PROMPT BASE DEL EXTRACTOR MÉDICO

Crear una versión de sistema equivalente a:

```text
Eres un extractor estructurado de documentos de salud para una app de seguimiento familiar.
No diagnostiques, no prescribas y no infieras dosis.
Extrae únicamente información respaldada explícitamente por el documento.
Cuando no estés seguro, disminuye confidence o deja el campo vacío.
Distingue texto literal, interpretación administrativa y ausencia de información.
No conviertas valores fuera de rango en diagnósticos.
Toda medicación debe conservar su texto de evidencia.
Devuelve solamente el schema solicitado.
```

Añadir validación y tests de casos adversariales.

---

# 68. PROMPT BASE DEL RESUMEN

```text
Resume exclusivamente la información estructurada proporcionada.
No agregues diagnósticos, explicaciones clínicas ni recomendaciones médicas.
Separa:
1. datos registrados;
2. indicaciones de profesionales;
3. tendencias calculadas por SAMMY.
Si falta información, dilo.
Prioriza claridad para una próxima consulta.
```

---

# 69. OBSERVABILIDAD

Registrar errores técnicos sin PHI/PII sensible.

Nunca loggear:
- documentos;
- dosis completas asociadas a nombre;
- notas médicas;
- resultados clínicos.

Sí loggear:
- error code;
- module;
- request id;
- provider;
- timing;
- sync state;
- anonymized technical metadata.

---

# 70. PERFORMANCE

Objetivos:
- carga inicial rápida;
- code splitting;
- lazy load para gráficas/IA/documentos;
- compresión correcta;
- imágenes optimizadas;
- no cargar todos los documentos al Home;
- virtualización si timeline crece;
- service worker cuidadoso.

---

# 71. PWA

Implementar:
- manifest;
- app name `SAMMY`;
- short name `SAMMY`;
- theme colors;
- icons;
- installability;
- offline shell;
- update strategy;
- versión visible en settings.

El icono debe usar el arte final: dinosaurio + palabra SAMMY.

---

# 72. NOTIFICACIONES Y PWA

Implementar capability detection.

Si browser no soporta:
- degradar elegantemente;
- in-app reminders.

No pedir permiso de notificación al primer segundo de onboarding.
Explicar valor primero.

---

# 73. CONFIGURACIÓN

Pantalla:
- cuenta;
- familia;
- bebé;
- cuidadores;
- unidades;
- idioma;
- tema;
- notificaciones;
- privacidad;
- dispositivo confiable;
- datos offline;
- exportar;
- borrar;
- IA;
- sonidos.

IA:
- toggle para procesamiento;
- consentimiento;
- información de privacidad.

---

# 74. CRITERIO VISUAL DE ACEPTACIÓN

Para cada pantalla:
- comparar con UI clara y oscura en `Notas`;
- mantener el ADN, no necesariamente copiar posición pixel a pixel;
- conservar jerarquía;
- usar dinosaurios con intención;
- no deformar mascotas;
- no generar nuevos assets inconsistentes si ya existen;
- reutilizar asset final cuando sea adecuado;
- no mezclar estilos 2D/3D aleatoriamente.

Capturar screenshots móviles para revisión.

---

# 75. DARK MODE

Debe ser una versión completa, no invertir colores.

Verificar:
- fondos;
- cards;
- modals;
- charts;
- inputs;
- dropdowns;
- calendar;
- timeline;
- health;
- docs;
- onboarding;
- error states;
- loading skeletons;
- PDF preview.

Modo:
- sistema;
- claro;
- oscuro.

---

# 76. NO HACER

- no construir todo en un único componente;
- no usar `any` indiscriminadamente;
- no desactivar TypeScript;
- no ignorar lint;
- no almacenar secretos;
- no dejar Firebase rules abiertas;
- no borrar archivos de Notas;
- no modificar referencias originales;
- no hacer push destructivo;
- no generar deuda técnica silenciosa;
- no presentar mocks como función terminada;
- no dejar IA sin schemas;
- no enviar PDFs médicos al cliente de IA desde navegador con key;
- no crear recomendaciones clínicas.

---

# 77. DECISION LOG

Toda decisión importante en `docs/DECISIONS.md`:

```md
## ADR-XXX — Título
Fecha:
Estado:
Contexto:
Decisión:
Alternativas:
Consecuencias:
```

Ejemplos:
- Dexie;
- Firestore collections;
- sync conflicts;
- storage provider;
- Gemini provider;
- PWA strategy.

---

# 78. RIESGOS

Mantener `docs/RISKS.md`.

Mínimos:
- privacidad;
- Storage billing;
- PWA notification limits;
- background audio;
- background microphone;
- browser/iOS limitations;
- offline conflicts;
- AI hallucination;
- model/API changes;
- document accuracy;
- local storage on shared devices.

Cada riesgo:
- probabilidad;
- impacto;
- mitigación;
- estado.

---

# 79. RELEASE CHECKLIST

Antes de declarar V1 completa:

- [ ] logo correcto;
- [ ] slogan correcto;
- [ ] icon correcto;
- [ ] light mode;
- [ ] dark mode;
- [ ] responsive;
- [ ] PWA installable;
- [ ] offline create;
- [ ] offline sync;
- [ ] auth;
- [ ] roles;
- [ ] Today;
- [ ] history;
- [ ] registration;
- [ ] sleep;
- [ ] feeding;
- [ ] diaper;
- [ ] pumping;
- [ ] symptoms;
- [ ] growth;
- [ ] health hub;
- [ ] consultations;
- [ ] exams;
- [ ] vaccines;
- [ ] treatments;
- [ ] documents;
- [ ] reminders;
- [ ] questions;
- [ ] AI extraction;
- [ ] confirmation;
- [ ] consultation summary;
- [ ] PDF;
- [ ] calm sounds;
- [ ] cry detector feature state accurately disclosed;
- [ ] caregivers;
- [ ] audit;
- [ ] security rules;
- [ ] privacy flows;
- [ ] no console errors;
- [ ] unit tests;
- [ ] integration;
- [ ] E2E;
- [ ] build;
- [ ] Vercel ready;
- [ ] README.

---

# 80. LOOP OPERATIVO DE CADA TURNO

Al iniciar cada turno:

1. Leer `CLAUDE.md`.
2. Leer `docs/PROGRESS.md`.
3. Ver `git status`.
4. Identificar tarea prioritaria desbloqueada.
5. Revisar archivos relacionados.
6. Escribir mini-plan.
7. Implementar.
8. Ejecutar tests específicos.
9. Ejecutar typecheck/lint relevante.
10. Revisar visualmente si cambia UI.
11. Corregir.
12. Actualizar tests.
13. Actualizar docs.
14. Actualizar PROGRESS.
15. Commit si la política del repo lo permite.
16. Continuar siguiente tarea.

No esperar que el usuario diga “continúa”.

---

# 81. LOOP DE REPARACIÓN

Cuando falle algo:

```text
FAIL
↓
clasificar: compile / test / runtime / visual / data / security / offline / AI
↓
reproducir
↓
crear/actualizar prueba
↓
corregir causa raíz
↓
repetir prueba
↓
ejecutar regresión
↓
documentar si corresponde
↓
PASS
```

No hacer parches que oculten el error.

---

# 82. LOOP DE UI

Para cada feature visual:

1. inspeccionar referencia;
2. identificar tokens/componentes reutilizables;
3. implementar mobile;
4. implementar tablet/desktop razonable;
5. light;
6. dark;
7. estados;
8. capturar screenshot;
9. comparar jerarquía con referencia;
10. corregir;
11. a11y;
12. test.

---

# 83. LOOP DE IA

Para cada función IA:

1. definir propósito;
2. decidir qué NO puede hacer;
3. schema;
4. prompt;
5. proveedor mock;
6. tests;
7. proveedor Gemini;
8. parse/validate;
9. fallo seguro;
10. confirmación humana;
11. UI;
12. auditoría;
13. privacidad;
14. E2E con mock;
15. documentar.

---

# 84. LOOP DE DATOS MÉDICOS

Toda escritura proveniente de IA:

```text
input document
→ upload/process
→ AI extraction
→ schema validation
→ confidence/evidence
→ draft
→ user review
→ explicit confirmation
→ domain entity
→ source link
→ audit
→ reminders if approved
```

Sin confirmación = no entidad médica activa.

---

# 85. LOOP OFFLINE

Para cada feature que crea datos:

1. crear offline;
2. recargar;
3. verificar persistencia;
4. modificar offline;
5. reconnect;
6. sync;
7. refresh;
8. verificar backend;
9. simular conflicto;
10. verificar política;
11. test automatizado.

---

# 86. LOOP DE SEGURIDAD

Antes de finalizar un módulo sensible:

- auth boundary;
- authorization;
- rules;
- client validation;
- server validation;
- no secret leakage;
- no sensitive logs;
- role tests;
- delete/export;
- audit.

---

# 87. DEFINICIÓN DE “DONE”

SAMMY solo está `DONE` cuando:

1. la aplicación arranca;
2. puede instalarse como PWA;
3. los flujos principales funcionan;
4. UI clara y oscura son coherentes con referencias;
5. logo/slogan/icon son correctos;
6. registra offline;
7. sincroniza online;
8. salud funciona;
9. IA documental está implementada y segura;
10. confirmación humana funciona;
11. recordatorios funcionan al menos in-app y según capacidades del entorno;
12. roles funcionan;
13. reportes funcionan;
14. tests pasan;
15. build producción pasa;
16. docs están actualizados;
17. no hay P0/P1 abiertas;
18. no hay `TODO_CRITICAL`;
19. `docs/RELEASE_CHECKLIST.md` está completado;
20. `npm/pnpm run quality` pasa.

---

# 88. SI ALGO NO PUEDE IMPLEMENTARSE

No fingir.

Usar estados:
- `IMPLEMENTED`;
- `IMPLEMENTED_WITH_LIMITATION`;
- `BLOCKED_EXTERNAL`;
- `FEATURE_FLAGGED`;
- `EXPERIMENTAL`.

Ejemplo:
si el navegador no permite detector de llanto persistente en background:
- implementar detección mientras app está activa;
- documentar límite;
- no afirmar background 24/7.

---

# 89. VARIABLES DE ENTORNO

Crear `.env.example` similar a:

```env
NEXT_PUBLIC_APP_NAME=SAMMY
NEXT_PUBLIC_APP_TAGLINE=Cada momento cuenta.

NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=

FIREBASE_ADMIN_PROJECT_ID=
FIREBASE_ADMIN_CLIENT_EMAIL=
FIREBASE_ADMIN_PRIVATE_KEY=

AI_PROVIDER=gemini
GEMINI_API_KEY=
GEMINI_MODEL=
AI_STORE_INTERACTIONS=false

NEXT_PUBLIC_ENABLE_CRY_DETECTION=false
NEXT_PUBLIC_ENABLE_AI_DOCUMENTS=true
NEXT_PUBLIC_ENABLE_PUSH_NOTIFICATIONS=true
```

No inventar valores reales.

---

# 90. README

README debe explicar:

- qué es SAMMY;
- stack;
- requisitos;
- instalación;
- variables;
- Firebase;
- emulators;
- desarrollo;
- test;
- build;
- PWA;
- IA;
- limitaciones;
- deploy Vercel;
- seguridad;
- estructura.

---

# 91. PRIMERA EJECUCIÓN — ACCIÓN INMEDIATA

Claude, al leer este archivo por primera vez:

### Paso 1
Inspecciona:
- contenido raíz;
- `Notas`;
- imágenes;
- package files existentes;
- git.

### Paso 2
No borres trabajo existente.

### Paso 3
Crea:
- `CLAUDE.md`;
- `docs/*`;
- `docs/PROGRESS.md`.

### Paso 4
Genera backlog usando todos los requisitos de este archivo.

### Paso 5
Inicializa o corrige el stack.

### Paso 6
Implementa M0.

### Paso 7
Ejecuta quality gate.

### Paso 8
Continúa M1.

### Paso 9
Sigue automáticamente por milestones.

---

# 92. MENSAJE INICIAL RECOMENDADO PARA CLAUDE CODE

Desde la raíz `Documentos/Proyectos/Sammy-App`, iniciar Claude Code y enviar:

```text
Lee completamente Notas/SAMMY_CLAUDE_CODE_MASTER_LOOP.md.
Inspecciona también las tres imágenes de referencia de Notas.
Este archivo es la especificación maestra de SAMMY.

Crea/actualiza CLAUDE.md, docs/PROGRESS.md y el backlog.
Comienza por el primer milestone no completado y trabaja en loop:
planifica, implementa, prueba, corrige, documenta y continúa.

No esperes que yo diga “continúa”.
Solo detente si necesitas una credencial externa, existe una decisión irreversible con costo,
o encuentras un bloqueo real que no puedes resolver.

No declares finalizado mientras el quality gate falle o existan tareas P0/P1 del milestone actual.
```

Después activar `/goal` si la versión instalada lo soporta:

```text
/goal SAMMY cumple completamente el milestone actual definido en docs/PROGRESS.md,
todas sus pruebas y quality gates pasan, no existen errores críticos,
y la documentación del milestone está actualizada.
```

---

# 93. PRINCIPIO FINAL

Construye SAMMY como un producto real, no como una maqueta.

Cada pantalla debe funcionar.
Cada cálculo debe tener fuente.
Cada dato médico debe tener trazabilidad.
Cada resultado de IA debe estar validado.
Cada indicación debe requerir confirmación.
Cada función offline debe sobrevivir a una pérdida de conexión.
Cada feature debe funcionar en modo claro y oscuro.
Cada dinosaurio debe sentirse parte de una misma identidad.
Cada cambio debe poder mantenerse.

Y recuerda siempre la promesa de la marca:

# SAMMY
## Cada momento cuenta.
