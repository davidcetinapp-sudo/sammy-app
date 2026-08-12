import Dexie, { type EntityTable } from "dexie";
import {
  SCHEMA_V1,
  SCHEMA_V2,
  SCHEMA_V3,
  SCHEMA_V4,
  SCHEMA_V5,
  SCHEMA_V6,
  SCHEMA_V7,
} from "./schema";
import type {
  BabyRecord,
  FamilyRecord,
  SleepSessionRecord,
  FeedingSessionRecord,
  DiaperEventRecord,
  PumpingSessionRecord,
  SymptomEventRecord,
  GrowthMeasurementRecord,
  ConsultationRecord,
  MedicalInstructionRecord,
  TreatmentRecord,
  MedicationAdministrationRecord,
  ExamRecord,
  VaccinationRecord,
  DocumentRecord,
  ReminderRecord,
  QuestionRecord,
  PredictionRecord,
  CalmSessionRecord,
  AchievementRecord,
  AuditEventRecord,
  SyncQueueEntry,
  NoteEventRecord,
  FileBlobRecord,
  NotificationPreferenceRecord,
  CaregiverRecord,
  InvitationRecord,
  SyncConflictRecord,
} from "./schema";

/**
 * Instancia única de la base local de SAMMY. Nadie fuera de
 * `src/db/repositories/*` y `src/sync/*` debería importar esto
 * directamente — ver docs/ARCHITECTURE.md, capa `db/`.
 */
export class SammyDatabase extends Dexie {
  families!: EntityTable<FamilyRecord, "id">;
  babies!: EntityTable<BabyRecord, "id">;

  sleepSessions!: EntityTable<SleepSessionRecord, "id">;
  feedingSessions!: EntityTable<FeedingSessionRecord, "id">;
  diaperEvents!: EntityTable<DiaperEventRecord, "id">;
  pumpingSessions!: EntityTable<PumpingSessionRecord, "id">;
  symptomEvents!: EntityTable<SymptomEventRecord, "id">;
  growthMeasurements!: EntityTable<GrowthMeasurementRecord, "id">;
  consultations!: EntityTable<ConsultationRecord, "id">;
  medicalInstructions!: EntityTable<MedicalInstructionRecord, "id">;
  treatments!: EntityTable<TreatmentRecord, "id">;
  medicationAdministrations!: EntityTable<MedicationAdministrationRecord, "id">;
  exams!: EntityTable<ExamRecord, "id">;
  vaccinations!: EntityTable<VaccinationRecord, "id">;
  documents!: EntityTable<DocumentRecord, "id">;
  reminders!: EntityTable<ReminderRecord, "id">;
  questions!: EntityTable<QuestionRecord, "id">;
  predictions!: EntityTable<PredictionRecord, "id">;
  calmSessions!: EntityTable<CalmSessionRecord, "id">;
  achievements!: EntityTable<AchievementRecord, "id">;
  auditEvents!: EntityTable<AuditEventRecord, "id">;
  syncQueue!: EntityTable<SyncQueueEntry, "id">;
  events!: EntityTable<NoteEventRecord, "id">;
  fileBlobs!: EntityTable<FileBlobRecord, "id">;
  notificationPreferences!: EntityTable<NotificationPreferenceRecord, "id">;
  caregivers!: EntityTable<CaregiverRecord, "id">;
  invitations!: EntityTable<InvitationRecord, "id">;
  syncConflicts!: EntityTable<SyncConflictRecord, "id">;

  constructor(name = "sammy-db") {
    super(name);
    this.version(1).stores(SCHEMA_V1);
    this.version(2).stores(SCHEMA_V2);
    this.version(3).stores(SCHEMA_V3);
    this.version(4).stores(SCHEMA_V4);
    this.version(5).stores(SCHEMA_V5);
    this.version(6).stores(SCHEMA_V6);
    this.version(7).stores(SCHEMA_V7);
  }
}

let instance: SammyDatabase | null = null;

/** Singleton lazy — evita abrir la DB en entornos sin IndexedDB (SSR). */
export function getDb(): SammyDatabase {
  if (!instance) {
    instance = new SammyDatabase();
  }
  return instance;
}
