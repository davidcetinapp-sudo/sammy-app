"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { usePrimaryBaby } from "@/features/baby/use-primary-baby";
import { useAuth } from "@/features/auth/auth-context";
import { createDocumentRecord } from "@/db/repositories/document-repository";
import { localFileProvider } from "@/lib/storage/local-file-provider";
import { HealthSectionHeader } from "@/features/health/health-section-header";
import { cn } from "@/lib/cn";
import type { DocumentRecord } from "@/db/schema";

const TYPES: { value: DocumentRecord["type"]; label: string }[] = [
  { value: "prescription", label: "Orden médica" },
  { value: "formula", label: "Fórmula" },
  { value: "lab_result", label: "Laboratorio" },
  { value: "discharge", label: "Epicrisis" },
  { value: "vaccination_card", label: "Carné de vacunación" },
  { value: "other", label: "Otro" },
];

export default function NewDocumentPage() {
  const router = useRouter();
  const baby = usePrimaryBaby();
  const { session } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [type, setType] = useState<DocumentRecord["type"]>("other");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    if (!baby || !session || !file || pending) return;
    setPending(true);
    setError(null);
    try {
      const storageRef = await localFileProvider.save(file);
      await createDocumentRecord(
        {
          familyId: baby.familyId,
          babyId: baby.id,
          type: file.type.startsWith("image/") ? "image" : type,
          fileName: file.name,
          storageRef,
          aiStatus: "not_processed",
          extractionConfirmed: false,
        },
        session.uid,
      );
      router.push("/health/documents");
    } catch (e) {
      setError("No pudimos guardar el archivo en este dispositivo. Intenta de nuevo.");
      console.error("[sammy] failed to save document locally", e);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <HealthSectionHeader title="Subir documento" backHref="/health/documents" />

      <label className="flex flex-col gap-1.5">
        <span className="text-text-primary text-sm font-semibold">Archivo</span>
        <input
          type="file"
          accept="image/*,.pdf"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="border-border bg-surface text-text-primary file:rounded-pill file:bg-surface-muted rounded-md border px-4 py-3 text-sm outline-none file:mr-3 file:border-0 file:px-3 file:py-1.5 file:text-sm file:font-semibold"
        />
      </label>
      {error ? <p className="text-coral text-sm font-semibold">{error}</p> : null}

      <fieldset className="flex flex-col gap-1.5">
        <legend className="text-text-primary text-sm font-semibold">
          Tipo de documento
        </legend>
        <div className="grid grid-cols-2 gap-2">
          {TYPES.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => setType(t.value)}
              className={cn(
                "rounded-md border px-3 py-2.5 text-left text-sm font-semibold",
                type === t.value
                  ? "border-teal bg-surface-muted text-text-primary"
                  : "border-border text-text-secondary",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </fieldset>

      <p className="text-text-secondary text-xs">
        El archivo se guarda solo en este dispositivo (sin nube configurada). Nunca se
        envía a ningún proveedor de IA sin tu confirmación explícita (docs/AI_SAFETY.md).
      </p>

      <button
        type="button"
        onClick={save}
        disabled={pending || !file}
        className="rounded-pill bg-teal shadow-sammy px-6 py-3 text-base font-bold text-white disabled:opacity-50"
      >
        Guardar
      </button>
    </div>
  );
}
