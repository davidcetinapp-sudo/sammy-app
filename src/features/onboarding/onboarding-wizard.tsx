"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useTheme } from "next-themes";
import { useAuth } from "@/features/auth/auth-context";
import { createFamily } from "@/db/repositories/family-repository";
import { createBaby } from "@/db/repositories/baby-repository";
import { createCaregiver } from "@/db/repositories/caregiver-repository";
import { logAuditEvent } from "@/db/repositories/audit-repository";
import { defaultPermissionsForRole } from "@/domain/permissions/permission-model";
import { loadDemoFixture } from "@/db/seed/load-demo-fixture";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import { cn } from "@/lib/cn";
import type { BabyRecord } from "@/db/schema";

type Stage = BabyRecord["stage"];

interface WizardData {
  babyName: string;
  stage: Stage;
  birthDate: string;
  dueDate: string;
  timezone: string;
  themePreference: "system" | "light" | "dark";
}

const STAGE_OPTIONS: { value: Stage; label: string }[] = [
  { value: "prenatal", label: "Estoy embarazada / prenatal" },
  { value: "newborn", label: "Recién nacido" },
  { value: "infant", label: "Bebé" },
  { value: "toddler", label: "Toddler" },
  { value: "early_childhood", label: "Primera infancia" },
];

const STEP_COUNT = 5;

function detectTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Bogota";
  } catch {
    return "America/Bogota";
  }
}

/**
 * Onboarding de SAMMY (sección 48 del master doc). Condensado a lo
 * esencial para no "pedir 30 campos antes de entrar": nombre + etapa,
 * preferencias, privacidad/offline, confirmación. Al terminar, crea la
 * familia y el perfil del bebé directamente en Dexie (offline-first
 * desde el primer segundo — no depende de Firebase).
 */
export function OnboardingWizard() {
  const router = useRouter();
  const { session } = useAuth();
  const { setTheme } = useTheme();
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<WizardData>({
    babyName: "",
    stage: "infant",
    birthDate: "",
    dueDate: "",
    timezone: detectTimezone(),
    themePreference: "system",
  });

  const canAdvanceFromBabyStep =
    data.babyName.trim().length > 0 &&
    (data.stage !== "prenatal" ? data.birthDate.length > 0 : data.dueDate.length > 0);

  async function handleFinish() {
    if (!session) return;
    setSubmitting(true);
    setError(null);
    try {
      const family = await createFamily(
        `Familia de ${data.babyName.trim()}`,
        session.uid,
      );
      // Quien crea la familia es su Owner (sección 40 del master doc)
      // — sin esto, /family no tendría ningún CaregiverRecord real
      // hasta la primera invitación. Se crea ANTES que el bebé a
      // propósito (bug real encontrado en verificación en vivo de
      // M8-P1-b): `firebase/firestore.rules` exige que exista un
      // CaregiverRecord del usuario para poder crear un `babies/*`
      // (`isMember(...)`) — la cola de sync procesa en el orden en que
      // se encolan las entradas, así que si el bebé se creaba primero,
      // su sync a Firestore llegaba a fallar con permission-denied
      // (no reintentable) antes de que el caregiver existiera del lado
      // del servidor, y se quedaba atascado para siempre.
      const caregiver = await createCaregiver(
        {
          familyId: family.id,
          userId: session.uid,
          displayName: session.displayName ?? undefined,
          role: "owner",
          permissions: defaultPermissionsForRole("owner"),
        },
        session.uid,
      );
      await createBaby(
        {
          familyId: family.id,
          name: data.babyName.trim(),
          stage: data.stage,
          birthDate: data.stage !== "prenatal" ? data.birthDate : undefined,
          dueDate: data.stage === "prenatal" ? data.dueDate : undefined,
          timezone: data.timezone,
        },
        session.uid,
      );
      await logAuditEvent(
        {
          familyId: family.id,
          action: "cuidador_agregado",
          entityType: "caregiver",
          entityId: caregiver.id,
        },
        session.uid,
      );
      setTheme(data.themePreference);
      router.push("/today");
    } catch (e) {
      setError(
        "No pudimos guardar el perfil en este dispositivo. Intenta de nuevo — tus datos nunca salen de este dispositivo hasta que decidas sincronizar.",
      );
      console.error("[sammy] onboarding failed to persist locally", e);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUseDemoData() {
    setDemoLoading(true);
    setError(null);
    try {
      await loadDemoFixture();
      router.push("/today");
    } catch (e) {
      setError("No pudimos cargar los datos demo en este dispositivo. Intenta de nuevo.");
      console.error("[sammy] failed to load demo fixture", e);
      setDemoLoading(false);
    }
  }

  return (
    <main className="bg-background flex min-h-dvh flex-col px-6 py-8">
      {step > 0 ? <StepProgress current={step} total={STEP_COUNT} /> : null}

      <div className="flex flex-1 flex-col justify-center">
        {step === 0 && (
          <WelcomeStep
            onNext={() => setStep(1)}
            onUseDemoData={handleUseDemoData}
            demoLoading={demoLoading}
            error={error}
          />
        )}

        {step === 1 && (
          <BabyStep
            data={data}
            onChange={(patch) => setData((d) => ({ ...d, ...patch }))}
            onBack={() => setStep(0)}
            onNext={() => setStep(2)}
            canAdvance={canAdvanceFromBabyStep}
          />
        )}

        {step === 2 && (
          <PreferencesStep
            data={data}
            onChange={(patch) => setData((d) => ({ ...d, ...patch }))}
            onBack={() => setStep(1)}
            onNext={() => setStep(3)}
          />
        )}

        {step === 3 && (
          <PrivacyStep onBack={() => setStep(2)} onNext={() => setStep(4)} />
        )}

        {step === 4 && (
          <ReviewStep
            data={data}
            onBack={() => setStep(3)}
            onFinish={handleFinish}
            submitting={submitting}
            error={error}
          />
        )}
      </div>
    </main>
  );
}

function StepProgress({ current, total }: { current: number; total: number }) {
  return (
    <div
      className="mb-6 flex gap-1.5"
      role="progressbar"
      aria-valuenow={current}
      aria-valuemin={0}
      aria-valuemax={total}
    >
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className={cn(
            "h-1.5 flex-1 rounded-full transition-colors",
            i < current ? "bg-teal" : "bg-surface-muted",
          )}
        />
      ))}
    </div>
  );
}

function WelcomeStep({
  onNext,
  onUseDemoData,
  demoLoading,
  error,
}: {
  onNext: () => void;
  onUseDemoData: () => void;
  demoLoading: boolean;
  error: string | null;
}) {
  return (
    <div className="flex flex-col items-center gap-6 text-center">
      <Image
        src="/brand/sammy-logo-lockup.png"
        alt="SAMMY — Cada momento cuenta."
        width={240}
        height={165}
        priority
        className="h-auto w-56"
      />
      <p className="text-text-secondary max-w-xs">
        Tu copiloto de crianza: registra, entiende, anticipa y acompaña cada momento —
        funciona incluso sin conexión.
      </p>
      <button
        type="button"
        onClick={onNext}
        className="rounded-pill bg-teal shadow-sammy w-full max-w-xs px-6 py-3.5 text-base font-bold text-white transition-transform active:scale-[0.98]"
      >
        Comenzar
      </button>
      <button
        type="button"
        onClick={onUseDemoData}
        disabled={demoLoading}
        className="text-teal text-sm font-semibold disabled:opacity-60"
      >
        {demoLoading ? "Cargando datos demo…" : "Usar datos demo (Samuel) para explorar"}
      </button>
      {error ? <p className="text-coral text-sm font-semibold">{error}</p> : null}
      <p className="text-text-secondary text-xs">
        {isFirebaseConfigured()
          ? "Tu cuenta se sincronizará en la nube."
          : "Estás en modo local en este dispositivo — sin nube configurada todavía."}
      </p>
    </div>
  );
}

function BabyStep({
  data,
  onChange,
  onBack,
  onNext,
  canAdvance,
}: {
  data: WizardData;
  onChange: (patch: Partial<WizardData>) => void;
  onBack: () => void;
  onNext: () => void;
  canAdvance: boolean;
}) {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-text-primary text-xl font-extrabold">Cuéntanos de tu bebé</h1>
        <p className="text-text-secondary text-sm">
          Usa datos demo si solo quieres explorar — puedes editarlo después.
        </p>
      </div>

      <label className="flex flex-col gap-1.5">
        <span className="text-text-primary text-sm font-semibold">Nombre</span>
        <input
          type="text"
          value={data.babyName}
          onChange={(e) => onChange({ babyName: e.target.value })}
          placeholder="Samuel"
          className="border-border bg-surface text-text-primary focus:border-teal rounded-md border px-4 py-3 text-base outline-none"
        />
      </label>

      <fieldset className="flex flex-col gap-1.5">
        <legend className="text-text-primary text-sm font-semibold">Etapa</legend>
        <div className="flex flex-col gap-2">
          {STAGE_OPTIONS.map((opt) => (
            <label
              key={opt.value}
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-md border px-4 py-3 text-sm",
                data.stage === opt.value
                  ? "border-teal bg-surface-muted text-text-primary font-semibold"
                  : "border-border text-text-secondary",
              )}
            >
              <input
                type="radio"
                name="stage"
                className="accent-teal"
                checked={data.stage === opt.value}
                onChange={() => onChange({ stage: opt.value })}
              />
              {opt.label}
            </label>
          ))}
        </div>
      </fieldset>

      {data.stage === "prenatal" ? (
        <label className="flex flex-col gap-1.5">
          <span className="text-text-primary text-sm font-semibold">
            Fecha probable de parto
          </span>
          <input
            type="date"
            value={data.dueDate}
            onChange={(e) => onChange({ dueDate: e.target.value })}
            className="border-border bg-surface text-text-primary focus:border-teal rounded-md border px-4 py-3 text-base outline-none"
          />
        </label>
      ) : (
        <label className="flex flex-col gap-1.5">
          <span className="text-text-primary text-sm font-semibold">
            Fecha de nacimiento
          </span>
          <input
            type="date"
            value={data.birthDate}
            onChange={(e) => onChange({ birthDate: e.target.value })}
            className="border-border bg-surface text-text-primary focus:border-teal rounded-md border px-4 py-3 text-base outline-none"
          />
        </label>
      )}

      <StepNav onBack={onBack} onNext={onNext} nextDisabled={!canAdvance} />
    </div>
  );
}

function PreferencesStep({
  data,
  onChange,
  onBack,
  onNext,
}: {
  data: WizardData;
  onChange: (patch: Partial<WizardData>) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const themeOptions: { value: WizardData["themePreference"]; label: string }[] = [
    { value: "system", label: "Como mi dispositivo" },
    { value: "light", label: "Claro" },
    { value: "dark", label: "Oscuro" },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-text-primary text-xl font-extrabold">Preferencias</h1>
        <p className="text-text-secondary text-sm">
          Puedes cambiarlas luego en Configuración.
        </p>
      </div>

      <fieldset className="flex flex-col gap-1.5">
        <legend className="text-text-primary text-sm font-semibold">Apariencia</legend>
        <div className="flex gap-2">
          {themeOptions.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange({ themePreference: opt.value })}
              className={cn(
                "flex-1 rounded-md border px-3 py-2.5 text-sm font-semibold",
                data.themePreference === opt.value
                  ? "border-teal bg-surface-muted text-text-primary"
                  : "border-border text-text-secondary",
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </fieldset>

      <label className="flex flex-col gap-1.5">
        <span className="text-text-primary text-sm font-semibold">Zona horaria</span>
        <input
          type="text"
          value={data.timezone}
          onChange={(e) => onChange({ timezone: e.target.value })}
          className="border-border bg-surface text-text-primary focus:border-teal rounded-md border px-4 py-3 text-base outline-none"
        />
      </label>

      <p className="text-text-secondary text-xs">
        Las notificaciones se activan más adelante, cuando tengan un propósito claro (ej.
        un recordatorio) — SAMMY no las pide de entrada.
      </p>

      <StepNav onBack={onBack} onNext={onNext} />
    </div>
  );
}

function PrivacyStep({ onBack, onNext }: { onBack: () => void; onNext: () => void }) {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-text-primary text-xl font-extrabold">
          Privacidad y funcionamiento offline
        </h1>
      </div>
      <ul className="text-text-secondary flex flex-col gap-3 text-sm">
        <li>• Todo lo que registres queda guardado en este dispositivo primero.</li>
        <li>
          • Si más adelante conectas una cuenta en la nube, SAMMY sincroniza
          automáticamente al recuperar internet.
        </li>
        <li>• Puedes exportar o borrar tus datos cuando quieras desde Configuración.</li>
        <li>
          • SAMMY organiza y acompaña — nunca diagnostica ni reemplaza a tu profesional de
          salud.
        </li>
      </ul>
      <StepNav onBack={onBack} onNext={onNext} nextLabel="Entendido" />
    </div>
  );
}

function ReviewStep({
  data,
  onBack,
  onFinish,
  submitting,
  error,
}: {
  data: WizardData;
  onBack: () => void;
  onFinish: () => void;
  submitting: boolean;
  error: string | null;
}) {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-text-primary text-xl font-extrabold">Todo listo</h1>
        <p className="text-text-secondary text-sm">Revisa antes de continuar.</p>
      </div>

      <dl className="border-border bg-surface flex flex-col gap-2 rounded-lg border p-4 text-sm">
        <Row label="Nombre" value={data.babyName || "—"} />
        <Row
          label="Etapa"
          value={STAGE_OPTIONS.find((o) => o.value === data.stage)?.label ?? data.stage}
        />
        {data.stage === "prenatal" ? (
          <Row label="Fecha probable de parto" value={data.dueDate || "—"} />
        ) : (
          <Row label="Fecha de nacimiento" value={data.birthDate || "—"} />
        )}
        <Row label="Zona horaria" value={data.timezone} />
      </dl>

      {error ? <p className="text-coral text-sm font-semibold">{error}</p> : null}

      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={onFinish}
          disabled={submitting}
          className="rounded-pill bg-teal shadow-sammy w-full px-6 py-3.5 text-base font-bold text-white transition-transform active:scale-[0.98] disabled:opacity-60"
        >
          {submitting ? "Guardando…" : "Empezar a usar SAMMY"}
        </button>
        <button
          type="button"
          onClick={onBack}
          disabled={submitting}
          className="rounded-pill text-text-secondary w-full px-6 py-3 text-sm font-semibold"
        >
          Volver
        </button>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-text-secondary">{label}</dt>
      <dd className="text-text-primary text-right font-semibold">{value}</dd>
    </div>
  );
}

function StepNav({
  onBack,
  onNext,
  nextDisabled,
  nextLabel = "Continuar",
}: {
  onBack: () => void;
  onNext: () => void;
  nextDisabled?: boolean;
  nextLabel?: string;
}) {
  return (
    <div className="mt-2 flex gap-3">
      <button
        type="button"
        onClick={onBack}
        className="rounded-pill text-text-secondary px-5 py-3 text-sm font-semibold"
      >
        Atrás
      </button>
      <button
        type="button"
        onClick={onNext}
        disabled={nextDisabled}
        className="rounded-pill bg-teal shadow-sammy flex-1 px-6 py-3 text-base font-bold text-white transition-transform active:scale-[0.98] disabled:opacity-50"
      >
        {nextLabel}
      </button>
    </div>
  );
}
