"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { applyConfirmedExtraction } from "@/ai/followup-engine";
import { cn } from "@/lib/cn";
import type { ExtractionDraft } from "@/ai/document-extractor";
import type {
  InstructionItem,
  MedicationItem,
  ExamMentionItem,
  FollowUpItem,
} from "@/ai/schemas/medical-document-extraction";

/**
 * UI de revisión humana (sección 24/27 del master doc): cada ítem
 * extraído se muestra con su evidencia y confianza, y nace SIN
 * seleccionar — nada se registra en el dominio hasta que la persona
 * marca explícitamente cada ítem que quiere aceptar y presiona
 * "Confirmar". Editar el texto antes de confirmar está permitido;
 * descartar (dejar sin marcar) es el default seguro.
 */

interface SelectableInstruction extends InstructionItem {
  accepted: boolean;
}
interface SelectableMedication extends MedicationItem {
  accepted: boolean;
}
interface SelectableExam extends ExamMentionItem {
  accepted: boolean;
}
interface SelectableFollowUp extends FollowUpItem {
  accepted: boolean;
}

export function ExtractionReview({
  draft,
  familyId,
  babyId,
  confirmedBy,
  onConfirmed,
}: {
  draft: ExtractionDraft;
  familyId: string;
  babyId: string;
  confirmedBy: string;
  onConfirmed: () => void;
}) {
  const [instructions, setInstructions] = useState<SelectableInstruction[]>(
    draft.extraction.instructions.map((i) => ({ ...i, accepted: false })),
  );
  const [medications, setMedications] = useState<SelectableMedication[]>(
    draft.extraction.medications.map((m) => ({ ...m, accepted: false })),
  );
  const [exams, setExams] = useState<SelectableExam[]>(
    draft.extraction.exams.map((e) => ({ ...e, accepted: false })),
  );
  const [followUps, setFollowUps] = useState<SelectableFollowUp[]>(
    draft.extraction.followUps.map((f) => ({ ...f, accepted: false })),
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const acceptedCount =
    instructions.filter((i) => i.accepted).length +
    medications.filter((m) => m.accepted).length +
    exams.filter((e) => e.accepted).length +
    followUps.filter((f) => f.accepted).length;

  async function confirm() {
    if (pending || acceptedCount === 0) return;
    setPending(true);
    setError(null);
    try {
      await applyConfirmedExtraction({
        documentId: draft.documentId,
        familyId,
        babyId,
        confirmedBy,
        instructions: instructions.filter((i) => i.accepted),
        medications: medications.filter((m) => m.accepted),
        exams: exams.filter((e) => e.accepted),
        followUps: followUps.filter((f) => f.accepted),
      });
      onConfirmed();
    } catch (e) {
      setError(
        "No pudimos guardar la confirmación en este dispositivo. Intenta de nuevo.",
      );
      console.error("[sammy] failed to apply confirmed extraction", e);
    } finally {
      setPending(false);
    }
  }

  const hasNothingExtracted =
    draft.extraction.conclusions.length === 0 &&
    instructions.length === 0 &&
    medications.length === 0 &&
    exams.length === 0 &&
    followUps.length === 0;

  return (
    <div className="flex flex-col gap-4">
      <div className="bg-surface-muted flex items-start gap-2 rounded-lg p-3">
        <AlertTriangle className="text-amber mt-0.5 h-4 w-4 shrink-0" />
        <p className="text-text-secondary text-xs">
          SAMMY nunca diagnostica ni prescribe: solo transcribe lo que dice el documento.
          Revisa cada ítem, edítalo si hace falta y marca solo lo que quieras registrar.
        </p>
      </div>

      {draft.extraction.warnings.length > 0 ? (
        <WarningBox title="Advertencias del modelo" items={draft.extraction.warnings} />
      ) : null}
      {draft.warnings.length > 0 ? (
        <WarningBox
          title="Posible lenguaje de diagnóstico o prescripción — revisa con especial cuidado"
          items={draft.warnings.map((w) => `"${w.text}" (${w.reason})`)}
        />
      ) : null}

      {draft.extraction.conclusions.length > 0 ? (
        <Section title="Conclusiones del documento (solo lectura)">
          <ul className="flex flex-col gap-2">
            {draft.extraction.conclusions.map((c, i) => (
              <li key={i} className="bg-surface shadow-sammy rounded-md p-3 text-sm">
                <p className="text-text-primary">{c.text}</p>
                <ConfidenceBadge confidence={c.confidence} evidence={c.evidence} />
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      <Section title={`Indicaciones (${instructions.length})`}>
        {instructions.length === 0 ? (
          <EmptyHint text="No se identificaron indicaciones (exámenes, controles, hábitos) en el documento." />
        ) : (
          <ul className="flex flex-col gap-2">
            {instructions.map((item, idx) => (
              <ReviewItemCard
                key={idx}
                accepted={item.accepted}
                onToggle={() =>
                  setInstructions((prev) =>
                    prev.map((p, i) => (i === idx ? { ...p, accepted: !p.accepted } : p)),
                  )
                }
                confidence={item.confidence}
                evidence={item.evidence}
              >
                <textarea
                  value={item.text}
                  onChange={(e) =>
                    setInstructions((prev) =>
                      prev.map((p, i) =>
                        i === idx ? { ...p, text: e.target.value } : p,
                      ),
                    )
                  }
                  rows={2}
                  className="border-border bg-surface text-text-primary w-full rounded-md border px-2 py-1.5 text-sm outline-none"
                />
                {item.dueDate ? (
                  <p className="text-text-secondary text-xs">Vence: {item.dueDate}</p>
                ) : null}
              </ReviewItemCard>
            ))}
          </ul>
        )}
      </Section>

      <Section title={`Medicamentos (${medications.length}) — confirmación obligatoria`}>
        {medications.length === 0 ? (
          <EmptyHint text="No se identificaron medicamentos en el documento." />
        ) : (
          <ul className="flex flex-col gap-2">
            {medications.map((item, idx) => (
              <ReviewItemCard
                key={idx}
                accepted={item.accepted}
                onToggle={() =>
                  setMedications((prev) =>
                    prev.map((p, i) => (i === idx ? { ...p, accepted: !p.accepted } : p)),
                  )
                }
                confidence={item.confidence}
                evidence={item.evidence}
                emphasize
              >
                <input
                  value={item.name ?? ""}
                  placeholder="Nombre del medicamento"
                  onChange={(e) =>
                    setMedications((prev) =>
                      prev.map((p, i) =>
                        i === idx ? { ...p, name: e.target.value } : p,
                      ),
                    )
                  }
                  className="border-border bg-surface text-text-primary w-full rounded-md border px-2 py-1.5 text-sm font-semibold outline-none"
                />
                <input
                  value={item.doseText ?? ""}
                  placeholder="Dosis (tal como aparece en el documento)"
                  onChange={(e) =>
                    setMedications((prev) =>
                      prev.map((p, i) =>
                        i === idx ? { ...p, doseText: e.target.value } : p,
                      ),
                    )
                  }
                  className="border-border bg-surface text-text-primary w-full rounded-md border px-2 py-1.5 text-sm outline-none"
                />
                <input
                  value={item.frequencyText ?? ""}
                  placeholder="Frecuencia"
                  onChange={(e) =>
                    setMedications((prev) =>
                      prev.map((p, i) =>
                        i === idx ? { ...p, frequencyText: e.target.value } : p,
                      ),
                    )
                  }
                  className="border-border bg-surface text-text-primary w-full rounded-md border px-2 py-1.5 text-sm outline-none"
                />
              </ReviewItemCard>
            ))}
          </ul>
        )}
      </Section>

      <Section title={`Exámenes mencionados (${exams.length})`}>
        {exams.length === 0 ? (
          <EmptyHint text="No se identificaron exámenes en el documento." />
        ) : (
          <ul className="flex flex-col gap-2">
            {exams.map((item, idx) => (
              <ReviewItemCard
                key={idx}
                accepted={item.accepted}
                onToggle={() =>
                  setExams((prev) =>
                    prev.map((p, i) => (i === idx ? { ...p, accepted: !p.accepted } : p)),
                  )
                }
                confidence={item.confidence}
                evidence={item.evidence}
              >
                <input
                  value={item.name ?? ""}
                  placeholder="Nombre del examen"
                  onChange={(e) =>
                    setExams((prev) =>
                      prev.map((p, i) =>
                        i === idx ? { ...p, name: e.target.value } : p,
                      ),
                    )
                  }
                  className="border-border bg-surface text-text-primary w-full rounded-md border px-2 py-1.5 text-sm outline-none"
                />
              </ReviewItemCard>
            ))}
          </ul>
        )}
      </Section>

      <Section title={`Seguimientos (${followUps.length})`}>
        {followUps.length === 0 ? (
          <EmptyHint text="No se identificaron próximos controles en el documento." />
        ) : (
          <ul className="flex flex-col gap-2">
            {followUps.map((item, idx) => (
              <ReviewItemCard
                key={idx}
                accepted={item.accepted}
                onToggle={() =>
                  setFollowUps((prev) =>
                    prev.map((p, i) => (i === idx ? { ...p, accepted: !p.accepted } : p)),
                  )
                }
                confidence={item.confidence}
                evidence={item.evidence}
              >
                <textarea
                  value={item.text}
                  onChange={(e) =>
                    setFollowUps((prev) =>
                      prev.map((p, i) =>
                        i === idx ? { ...p, text: e.target.value } : p,
                      ),
                    )
                  }
                  rows={2}
                  className="border-border bg-surface text-text-primary w-full rounded-md border px-2 py-1.5 text-sm outline-none"
                />
                {item.dueDate ? (
                  <p className="text-text-secondary text-xs">Vence: {item.dueDate}</p>
                ) : null}
              </ReviewItemCard>
            ))}
          </ul>
        )}
      </Section>

      {hasNothingExtracted ? (
        <p className="text-text-secondary text-center text-sm">
          No se extrajo información estructurada de este documento.
        </p>
      ) : null}

      {error ? <p className="text-coral text-sm font-semibold">{error}</p> : null}

      <button
        type="button"
        onClick={confirm}
        disabled={pending || acceptedCount === 0}
        className="rounded-pill bg-teal shadow-sammy flex items-center justify-center gap-2 px-6 py-3 text-base font-bold text-white disabled:opacity-50"
      >
        <CheckCircle2 className="h-5 w-5" />
        Confirmar {acceptedCount > 0 ? `(${acceptedCount})` : ""}
      </button>
      <p className="text-text-secondary text-center text-xs">
        Solo se registrarán los ítems marcados. Todo queda enlazado a este documento como
        fuente.
      </p>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-text-primary text-sm font-bold">{title}</h2>
      {children}
    </section>
  );
}

function EmptyHint({ text }: { text: string }) {
  return <p className="text-text-secondary text-xs">{text}</p>;
}

function WarningBox({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="bg-surface-muted border-coral flex flex-col gap-1 rounded-lg border p-3">
      <p className="text-coral flex items-center gap-1.5 text-xs font-bold">
        <AlertTriangle className="h-4 w-4" /> {title}
      </p>
      <ul className="text-text-secondary list-inside list-disc text-xs">
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

function ConfidenceBadge({
  confidence,
  evidence,
}: {
  confidence: number;
  evidence?: string;
}) {
  const pct = Math.round(confidence * 100);
  const tone =
    confidence >= 0.7 ? "text-teal" : confidence >= 0.4 ? "text-amber" : "text-coral";
  return (
    <div className="mt-1 flex flex-col gap-0.5">
      <span className={cn("text-xs font-semibold", tone)}>Confianza: {pct}%</span>
      {evidence ? (
        <span className="text-text-secondary text-xs italic">“{evidence}”</span>
      ) : (
        <span className="text-amber text-xs">Sin cita textual del documento</span>
      )}
    </div>
  );
}

function ReviewItemCard({
  accepted,
  onToggle,
  confidence,
  evidence,
  emphasize,
  children,
}: {
  accepted: boolean;
  onToggle: () => void;
  confidence: number;
  evidence?: string;
  emphasize?: boolean;
  children: React.ReactNode;
}) {
  return (
    <li
      className={cn(
        "bg-surface shadow-sammy flex flex-col gap-2 rounded-md p-3",
        emphasize && !accepted ? "border-amber border" : "",
      )}
    >
      <label className="flex items-start gap-2">
        <input
          type="checkbox"
          checked={accepted}
          onChange={onToggle}
          className="accent-teal mt-1 h-4 w-4 shrink-0"
        />
        <div className="flex-1">{children}</div>
      </label>
      <ConfidenceBadge confidence={confidence} evidence={evidence} />
    </li>
  );
}
