# SAMMY — Modelo de Datos

## Envolvente offline-first (toda entidad sincronizable)

```ts
interface SyncEnvelope {
  id: string; // ULID generado en cliente (orden temporal + único)
  createdAt: string; // ISO 8601
  updatedAt: string;
  createdBy: string; // caregiverId
  deviceId: string;
  syncStatus: "local" | "pending" | "synced" | "conflict" | "error";
  version: number; // incrementa en cada escritura, usado en resolución de conflictos
  deletedAt?: string; // tombstone — nunca hard-delete en local antes de sync
}
```

Toda entidad de dominio extiende esto. Ver `docs/OFFLINE_SYNC.md` para
la cola de sincronización y política de conflictos.

## Procedencia (campo transversal)

Las entidades que pueden originarse en distintas fuentes incluyen:

```ts
type Provenance =
  | { kind: "registered"; recordedAt: string; recordedBy: string }
  | { kind: "indicated"; sourceDocumentId: string; professional?: string }
  | { kind: "estimated"; engine: string; confidence: number };
```

## Identificadores

- `familyId` — agrupa cuidadores y bebés.
- `babyId` — perfil del bebé/niño (soporta etapa prenatal → 5 años).
- `caregiverId` — usuario con membership en una familia.

## Entidades principales (Dexie tables ≈ colecciones Firestore)

| Entidad                         | Tabla Dexie                 | Colección Firestore         | Notas                                      |
| ------------------------------- | --------------------------- | --------------------------- | ------------------------------------------ |
| Usuario                         | — (via Firebase Auth)       | `users`                     | perfil mínimo, preferencias                |
| Familia                         | `families`                  | `families`                  | dueña de membership/permission             |
| Bebé                            | `babies`                    | `babies`                    | etapa, fecha nacimiento/FPP, alergias      |
| Membership                      | `caregiverMemberships`      | `caregiverMemberships`      | rol + permisos granulares                  |
| Evento genérico (nota/timeline) | `events`                    | `events`                    | fallback para timeline                     |
| Sesión de sueño                 | `sleepSessions`             | `sleepSessions`             | inicio/fin, tipo siesta/nocturno           |
| Sesión de alimentación          | `feedingSessions`           | `feedingSessions`           | lactancia/biberón/complementaria           |
| Pañal                           | `diaperEvents`              | `diaperEvents`              | mojado/deposición/mixto                    |
| Extracción                      | `pumpingSessions`           | `pumpingSessions`           | lado, cantidad                             |
| Síntoma/evento                  | `symptomEvents`             | `symptomEvents`             | temperatura, severidad subjetiva           |
| Medición de crecimiento         | `growthMeasurements`        | `growthMeasurements`        | peso/talla/PC + fuente                     |
| Consulta                        | `consultations`             | `consultations`             | estado, indicaciones, archivos             |
| Indicación médica               | `medicalInstructions`       | `medicalInstructions`       | vínculo a documento fuente                 |
| Tratamiento                     | `treatments`                | `treatments`                | medicamento, dosis solo si confirmada      |
| Administración de medicamento   | `medicationAdministrations` | `medicationAdministrations` | cumplimiento                               |
| Examen                          | `exams`                     | `exams`                     | ciclo solicitado→revisado                  |
| Vacuna                          | `vaccinations`              | `vaccinations`              | dosis, próxima dosis                       |
| Documento                       | `documents`                 | `documents`                 | metadatos + hash + estado IA               |
| Recordatorio                    | `reminders`                 | `reminders`                 | tipo, prioridad, sourceId                  |
| Pregunta para consulta          | `questions`                 | `questions`                 | respuesta posterior                        |
| Predicción                      | `predictions`               | `predictions`               | valor, error histórico, recalibración      |
| Sesión de calma                 | `calmSessions`              | `calmSessions`              | feedback de efectividad                    |
| Logro (gamificación)            | `achievements`              | `achievements`              | cosmético, sin culpa                       |
| Auditoría                       | `auditEvents`               | `auditEvents`               | solo metadata, nunca el documento completo |
| Metadata de sync                | `syncQueue` (local)         | `syncMetadata`              | cola explícita, ver OFFLINE_SYNC.md        |

## ADR-003 — Colecciones planas con `familyId`/`babyId`, no subcolecciones profundas

**Decisión**: Firestore usa colecciones de nivel superior (ej.
`sleepSessions`) con campos `familyId` y `babyId` indexados, en vez de
`families/{familyId}/babies/{babyId}/sleepSessions/{id}`.

**Motivo**: permite collection-group queries simples para el motor de
predicción/prioridad y para exportar/reportar cruzando tipos de datos,
sin recursión de subcolecciones. Las reglas de seguridad validan
`familyId` contra `caregiverMemberships` del usuario autenticado (ver
`docs/SECURITY.md`), no confían en el campo tal cual lo envía el
cliente sin verificar membership.

**Alternativa descartada**: subcolecciones anidadas por bebé —
más "natural" pero complica queries transversales (ej. "todos los
pendientes de la familia") y no aporta ventaja de seguridad real, ya
que las reglas igual deben validar membership explícitamente.

## Perfil del bebé (`babies`)

```ts
interface Baby extends SyncEnvelope {
  familyId: string;
  name: string;
  photoUrl?: string;
  stage: "prenatal" | "newborn" | "infant" | "toddler" | "early_childhood";
  dueDate?: string; // si prenatal
  birthDate?: string;
  sex?: "female" | "male" | "unspecified";
  birthDetails?: { weightKg?: number; lengthCm?: number; headCircumferenceCm?: number };
  timezone: string;
  country?: string;
  professionals?: { name: string; specialty?: string }[];
  allergies?: string[];
  notes?: string;
}
```

## Roles y permisos (`caregiverMemberships`)

```ts
type Role = "owner" | "caregiver" | "viewer";

interface Permission {
  routine: boolean;
  growth: boolean;
  health: boolean;
  documents: boolean;
  treatments: boolean;
  settings: boolean;
}
```

Ver sección 40/41 del master doc y `docs/SECURITY.md`.
