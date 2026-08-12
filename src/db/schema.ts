/**
 * Esquema Dexie de SAMMY (docs/DATA_MODEL.md).
 *
 * v1 (M0): families, babies — suficiente para probar la capa offline.
 * v2 (M2): resto de entidades de dominio + `syncQueue`. Dexie no
 * reescribe versiones publicadas, solo añade `db.version(N).stores()`
 * incrementales (ver `src/db/client.ts`) — nunca edites SCHEMA_V1.
 */
export interface SyncEnvelope {
  id: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  deviceId: string;
  syncStatus: "local" | "pending" | "synced" | "conflict" | "error";
  version: number;
  deletedAt?: string;
}

export type BabyStage = "prenatal" | "newborn" | "infant" | "toddler" | "early_childhood";

export interface FamilyRecord extends SyncEnvelope {
  name: string;
}

export interface BabyRecord extends SyncEnvelope {
  familyId: string;
  name: string;
  stage: BabyStage;
  birthDate?: string;
  dueDate?: string;
  timezone: string;
}

/** Índices Dexie (sintaxis "stores") para la v1 del esquema. */
export const SCHEMA_V1 = {
  families: "id, updatedAt, syncStatus",
  babies: "id, familyId, updatedAt, syncStatus",
} as const;

// ---------------------------------------------------------------------------
// v2 — entidades de dominio (M2)
// ---------------------------------------------------------------------------

/** Campo transversal de procedencia del dato (docs/PRODUCT.md, sección 3). */
export type Provenance =
  | { kind: "registered" }
  | { kind: "indicated"; sourceDocumentId: string; professional?: string }
  | { kind: "estimated"; engine: string; confidence: number };

interface BabyScoped extends SyncEnvelope {
  familyId: string;
  babyId: string;
}

export interface SleepSessionRecord extends BabyScoped {
  kind: "nap" | "night";
  startedAt: string;
  endedAt?: string;
  notes?: string;
}

export interface FeedingSessionRecord extends BabyScoped {
  method: "breastfeeding" | "bottle" | "solid";
  startedAt: string;
  endedAt?: string;
  side?: "left" | "right";
  bottleContent?: "breast_milk" | "formula" | "other";
  amountMl?: number;
  food?: string;
  notes?: string;
}

export interface DiaperEventRecord extends BabyScoped {
  occurredAt: string;
  type: "wet" | "dirty" | "mixed";
  notes?: string;
}

export interface PumpingSessionRecord extends BabyScoped {
  startedAt: string;
  endedAt?: string;
  side: "left" | "right" | "both";
  amountMl?: number;
  notes?: string;
}

export interface SymptomEventRecord extends BabyScoped {
  occurredAt: string;
  type:
    | "temperature"
    | "cough"
    | "vomit"
    | "congestion"
    | "rash"
    | "unusual_stool"
    | "unusual_crying"
    | "accident"
    | "other";
  severity?: "mild" | "moderate" | "severe";
  temperatureC?: number;
  notes?: string;
  photoDocumentId?: string;
}

export interface GrowthMeasurementRecord extends BabyScoped {
  measuredAt: string;
  weightKg?: number;
  lengthCm?: number;
  headCircumferenceCm?: number;
  provenance: Provenance;
}

export type ConsultationStatus = "scheduled" | "completed" | "cancelled" | "rescheduled";

export interface ConsultationRecord extends BabyScoped {
  scheduledAt: string;
  specialty?: string;
  professional?: string;
  center?: string;
  reason?: string;
  notes?: string;
  conclusions?: string;
  status: ConsultationStatus;
  nextConsultationAt?: string;
}

export interface MedicalInstructionRecord extends BabyScoped {
  text: string;
  type: "medication" | "exam" | "follow_up" | "measurement" | "habit" | "other";
  sourceConsultationId?: string;
  sourceDocumentId?: string;
  dueDate?: string;
  confirmedAt?: string;
}

export interface TreatmentRecord extends BabyScoped {
  medicationName: string;
  instructionText: string;
  doseText?: string;
  frequencyText?: string;
  durationText?: string;
  startedAt?: string;
  endedAt?: string;
  sourceDocumentId?: string;
  confirmedAt?: string;
}

export interface MedicationAdministrationRecord extends BabyScoped {
  treatmentId: string;
  scheduledAt: string;
  administeredAt?: string;
  status: "pending" | "completed" | "skipped";
}

export type ExamStatus =
  "requested" | "scheduled" | "performed" | "result_loaded" | "reviewed";

export interface ExamRecord extends BabyScoped {
  name: string;
  status: ExamStatus;
  requestedAt?: string;
  scheduledAt?: string;
  performedAt?: string;
  resultDocumentId?: string;
  reviewedAt?: string;
  sourceConsultationId?: string;
}

export interface VaccinationRecord extends BabyScoped {
  vaccine: string;
  dose?: string;
  administeredAt: string;
  institution?: string;
  lot?: string;
  documentId?: string;
  nextDoseDueAt?: string;
}

export interface DocumentRecord extends BabyScoped {
  type:
    | "prescription"
    | "formula"
    | "lab_result"
    | "discharge"
    | "consultation"
    | "vaccination_card"
    | "image"
    | "pdf"
    | "other";
  fileName: string;
  storageRef: string;
  hash?: string;
  aiStatus: "not_processed" | "processing" | "extracted" | "failed";
  extractionConfirmed: boolean;
  relatedConsultationId?: string;
  relatedExamId?: string;
  tags?: string[];
}

export interface ReminderRecord extends BabyScoped {
  type:
    | "medication"
    | "follow_up"
    | "consultation"
    | "exam"
    | "vaccine"
    | "measurement"
    | "document"
    | "question"
    | "routine";
  title: string;
  dueAt: string;
  priority: "silent" | "normal" | "important";
  sourceId?: string;
  completedAt?: string;
  /** Fijado manualmente por el Owner en el Centro de Prioridades — ver `userPinnedWeight` en priority-engine.ts. */
  pinned?: boolean;
}

export interface QuestionRecord extends BabyScoped {
  question: string;
  context?: string;
  category?: string;
  targetConsultationId?: string;
  answer?: string;
  answeredAt?: string;
}

export interface PredictionRecord extends BabyScoped {
  engine: string;
  kind: "next_nap" | "next_feeding";
  predictedAt: string;
  windowStart: string;
  windowEnd: string;
  confidence: number;
  dataLevel: "insufficient" | "moderate" | "high";
  actualAt?: string;
  errorMinutes?: number;
}

export interface CalmSessionRecord extends BabyScoped {
  soundId: string;
  startedAt: string;
  endedAt?: string;
  helped?: boolean;
}

export interface AchievementRecord extends BabyScoped {
  key: string;
  unlockedAt: string;
}

export interface AuditEventRecord extends SyncEnvelope {
  familyId: string;
  action: string;
  entityType: string;
  entityId: string;
  actorId: string;
}

/** Operación encolada para sincronizar (src/sync/). */
export interface SyncQueueEntry {
  id: string;
  entityTable: string;
  entityId: string;
  operation: "create" | "update" | "delete";
  payload: unknown;
  enqueuedAt: string;
  attempts: number;
  lastAttemptAt?: string;
  lastError?: string;
  status: "pending" | "in_flight" | "failed";
}

/**
 * Evento genérico de timeline (sección 33 del master doc: "nota").
 * Fallback para lo que no tiene tabla propia — hoy solo "nota libre".
 */
export interface NoteEventRecord extends BabyScoped {
  occurredAt: string;
  text: string;
}

export const SCHEMA_V2 = {
  sleepSessions: "id, babyId, startedAt, updatedAt, syncStatus",
  feedingSessions: "id, babyId, startedAt, updatedAt, syncStatus",
  diaperEvents: "id, babyId, occurredAt, updatedAt, syncStatus",
  pumpingSessions: "id, babyId, startedAt, updatedAt, syncStatus",
  symptomEvents: "id, babyId, occurredAt, updatedAt, syncStatus",
  growthMeasurements: "id, babyId, measuredAt, updatedAt, syncStatus",
  consultations: "id, babyId, scheduledAt, status, updatedAt, syncStatus",
  medicalInstructions: "id, babyId, dueDate, updatedAt, syncStatus",
  treatments: "id, babyId, updatedAt, syncStatus",
  medicationAdministrations:
    "id, babyId, treatmentId, scheduledAt, updatedAt, syncStatus",
  exams: "id, babyId, status, updatedAt, syncStatus",
  vaccinations: "id, babyId, administeredAt, updatedAt, syncStatus",
  documents: "id, babyId, type, aiStatus, updatedAt, syncStatus",
  reminders: "id, babyId, dueAt, priority, completedAt, updatedAt, syncStatus",
  questions: "id, babyId, answeredAt, updatedAt, syncStatus",
  predictions: "id, babyId, kind, predictedAt, updatedAt, syncStatus",
  calmSessions: "id, babyId, startedAt, updatedAt, syncStatus",
  achievements: "id, babyId, key, updatedAt, syncStatus",
  auditEvents: "id, familyId, entityType, entityId, createdAt",
  syncQueue: "id, entityTable, status, enqueuedAt",
} as const;

/** v3 (M3) — se añade después de publicar v2; nunca editar SCHEMA_V2. */
export const SCHEMA_V3 = {
  events: "id, babyId, occurredAt, updatedAt, syncStatus",
} as const;

/**
 * Archivo local para `LocalFileProvider` (docs/ARCHITECTURE.md,
 * "Providers desacoplados"). Solo contiene el archivo en sí — los
 * metadatos médicos viven en `documents` (tabla de dominio, v2), que
 * referencia esto por `storageRef`. Separado para no duplicar bytes
 * pesados en cada `bulkPut`/sync de metadatos.
 *
 * Se guarda como `ArrayBuffer`, no como `Blob`/`File` directo: WebKit
 * (Safari) puede fallar al clonar un `Blob`/`File` real (originado en
 * el picker del sistema) al escribirlo en IndexedDB — "UnknownError:
 * Error preparing Blob/File data to be stored in object store",
 * reproducido en `tests/e2e/health.spec.ts`. `ArrayBuffer` es el tipo
 * estructurado-clonable más compatible entre navegadores; el `Blob`
 * se reconstruye al leer (`local-file-provider.ts`).
 */
export interface FileBlobRecord {
  id: string;
  data: ArrayBuffer;
  mimeType: string;
  fileName: string;
  createdAt: string;
}

/** v4 (M5) — almacenamiento local de archivos para Documentos. */
export const SCHEMA_V4 = {
  fileBlobs: "id, createdAt",
} as const;

/**
 * Preferencia de notificación por bebé + tipo de recordatorio
 * (sección 31/57 del master doc: "evitar sobre-notificar", "silenciar
 * por tipo"). `inApp=false` es lo que `priority-engine`/`/reminders`
 * usan para excluir un tipo del Centro de Prioridades; `push` controla
 * si además se intenta una notificación local del navegador (ver
 * `docs/DECISIONS.md`, ADR-011 — no hay push remoto real sin VAPID
 * keys/servidor, bloqueo externo documentado en `docs/PROGRESS.md`).
 * Sin preferencia guardada, todo está habilitado por defecto — nunca
 * silenciado a menos que el usuario lo pida.
 */
export interface NotificationPreferenceRecord extends SyncEnvelope {
  familyId: string;
  babyId: string;
  type: ReminderRecord["type"];
  inApp: boolean;
  push: boolean;
}

/** v5 (M7) — preferencias de notificación. */
export const SCHEMA_V5 = {
  notificationPreferences: "id, babyId, type, [babyId+type], updatedAt, syncStatus",
} as const;

// ---------------------------------------------------------------------------
// v6 (M8) — cuidadores, invitaciones, roles y permisos (sección 40 del master doc)
// ---------------------------------------------------------------------------

export type CaregiverRole = "owner" | "caregiver" | "viewer";

/** Las 6 áreas de permiso granular definidas en la sección 40 del master doc. */
export type PermissionArea =
  "routine" | "growth" | "health" | "documents" | "treatments" | "settings";

export type PermissionMap = Record<PermissionArea, boolean>;

/**
 * Un miembro de la familia con acceso a los datos de un bebé. `owner`
 * tiene acceso total siempre (no editable); `caregiver`/`viewer` están
 * acotados por `permissions` — ver `src/domain/permissions/permission-model.ts`
 * para la semántica exacta (view vs. edit) y `hasPermission()`.
 * `invitedBy` es quien generó la invitación que este registro
 * confirmó — distinto de `SyncEnvelope.createdBy`, que aquí es el
 * propio usuario invitado (es él quien crea su registro al aceptar).
 */
export interface CaregiverRecord extends SyncEnvelope {
  familyId: string;
  userId: string;
  displayName?: string;
  role: CaregiverRole;
  permissions: PermissionMap;
  invitedBy?: string;
  /**
   * `InvitationRecord.id` que originó este cuidador — ausente solo
   * para el Owner fundador (creado al crear la familia, sin
   * invitación). Requerido por `firebase/firestore.rules` para
   * validar que un alta por invitación corresponde a una invitación
   * real, no expirada/usada, con el mismo `role`/`permissions` — ver
   * M11-P1-c en docs/PROGRESS.md.
   */
  sourceInvitationId?: string;
}

/**
 * Invitación de un solo uso, identificada por su propio `id` (el
 * "código" a compartir es la URL `/join/<id>`, no un campo separado —
 * evita duplicar una clave que ya es única). `SyncEnvelope.createdBy`
 * es quien invitó.
 */
export interface InvitationRecord extends SyncEnvelope {
  familyId: string;
  /**
   * Nombre de la familia, copiado al crear la invitación. Denormalizado
   * a propósito: `firebase/firestore.rules` solo permite leer
   * `families/{familyId}` a quien YA es miembro (ver el test "denies a
   * non-member from reading the family" en
   * `tests/security/firestore.rules.test.ts`) — quien todavía no se ha
   * unido no puede leer ese doc para mostrar el nombre en `/join/[id]`,
   * así que viaja aquí, en el único doc que sí puede leer por tener el
   * enlace (`allow get` en `invitations`, distinto de `allow list`).
   */
  familyName: string;
  role: CaregiverRole;
  permissions: PermissionMap;
  expiresAt?: string;
  usedAt?: string;
  usedByUserId?: string;
}

export const SCHEMA_V6 = {
  caregivers: "id, familyId, userId, [familyId+userId], updatedAt, syncStatus",
  invitations: "id, familyId, usedAt, updatedAt, syncStatus",
} as const;

// ---------------------------------------------------------------------------
// v7 — resolución de conflictos de sync (docs/OFFLINE_SYNC.md, "Política de
// conflictos"). Cierra el gap que `src/sync/pull-sync.ts` dejó documentado
// desde M8-P1-b: dos dispositivos editando el MISMO registro casi al mismo
// tiempo (misma `version` de origen, contenido distinto) ya no pierde la
// versión más vieja en silencio — se guarda para que el usuario elija.
// ---------------------------------------------------------------------------

/**
 * Puramente local — NUNCA se sincroniza a Firestore (no tiene
 * `SyncEnvelope`, no hay tabla `conflicts` en `firestore.rules`, y
 * `pull-sync.ts`/`transport.ts` no la tocan). Es un aviso para ESTE
 * dispositivo sobre un registro cuya versión remota entró en pugna con
 * una edición local — resolverlo decide qué contenido gana, no algo
 * que otro dispositivo necesite ver.
 */
export interface SyncConflictRecord {
  id: string;
  entityTable: string;
  entityId: string;
  /** `version` que ambos lados produjeron de forma independiente desde la misma base. */
  version: number;
  localSnapshot: Record<string, unknown>;
  remoteSnapshot: Record<string, unknown>;
  detectedAt: string;
  resolvedAt?: string;
  resolution?: "local" | "remote";
}

export const SCHEMA_V7 = {
  syncConflicts: "id, entityTable, entityId, resolvedAt, detectedAt",
} as const;
