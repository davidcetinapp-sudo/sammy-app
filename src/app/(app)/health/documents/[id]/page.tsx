"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { Sparkles, CheckCircle2 } from "lucide-react";
import { usePrimaryBaby } from "@/features/baby/use-primary-baby";
import { useAuth } from "@/features/auth/auth-context";
import { getDocumentRecord } from "@/db/repositories/document-repository";
import { localFileProvider } from "@/lib/storage/local-file-provider";
import { runDocumentExtraction, type ExtractionDraft } from "@/ai/document-extractor";
import { ExtractionReview } from "@/features/ai/extraction-review";
import { HealthSectionHeader } from "@/features/health/health-section-header";
import { AreaGuard } from "@/features/permissions/area-guard";
import { useAreaAccess } from "@/features/permissions/use-area-access";

export default function DocumentDetailPage() {
  return (
    <AreaGuard area="documents" mode="view">
      <DocumentDetailContent />
    </AreaGuard>
  );
}

function DocumentDetailContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const baby = usePrimaryBaby();
  const { session } = useAuth();
  const { canEdit } = useAreaAccess("documents");

  const document = useLiveQuery(
    async () => (await getDocumentRecord(params.id)) ?? null,
    [params.id],
  );

  const [url, setUrl] = useState<string | null>(null);
  const [draft, setDraft] = useState<ExtractionDraft | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [justConfirmed, setJustConfirmed] = useState(false);

  useEffect(() => {
    if (!document) return;
    let objectUrl: string | null = null;
    localFileProvider.getObjectUrl(document.storageRef).then((u) => {
      objectUrl = u;
      setUrl(u);
    });
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [document]);

  const isImage =
    document?.type === "image" ||
    (document && /\.(png|jpe?g|gif|webp)$/i.test(document.fileName));

  async function processWithAi() {
    if (!document || processing) return;
    setProcessing(true);
    setFailure(null);
    setDraft(null);
    try {
      const result = await runDocumentExtraction(document);
      if ("failed" in result) {
        setFailure(result.message);
      } else {
        setDraft(result);
      }
    } finally {
      setProcessing(false);
    }
  }

  if (document === undefined) {
    return (
      <div className="bg-surface-muted h-40 animate-pulse rounded-lg motion-reduce:animate-none" />
    );
  }

  if (document === null) {
    return (
      <div className="flex flex-col gap-4">
        <HealthSectionHeader title="Documento" backHref="/health/documents" />
        <p className="text-text-secondary text-sm">
          Este documento ya no existe en este dispositivo.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <HealthSectionHeader title={document.fileName} backHref="/health/documents" />

      {url ? (
        isImage ? (
          // eslint-disable-next-line @next/next/no-img-element -- blob: URL local, no optimizable por next/image
          <img src={url} alt="" className="max-h-64 w-full rounded-lg object-contain" />
        ) : (
          <a
            href={url}
            download={document.fileName}
            className="text-teal text-sm font-semibold"
          >
            Descargar / ver archivo
          </a>
        )
      ) : null}

      {document.extractionConfirmed ? (
        <div className="bg-surface-muted flex items-center gap-2 rounded-lg p-3">
          <CheckCircle2 className="text-teal h-4 w-4 shrink-0" />
          <p className="text-text-secondary text-xs">
            Ya confirmaste una extracción de este documento. Puedes procesarlo de nuevo si
            crees que faltó algo — no se duplican los ítems ya creados.
          </p>
        </div>
      ) : null}

      {justConfirmed ? (
        <div className="bg-surface-muted border-teal flex items-center gap-2 rounded-lg border p-3">
          <CheckCircle2 className="text-teal h-4 w-4 shrink-0" />
          <p className="text-text-primary text-sm font-semibold">
            Confirmado. Los ítems marcados ya están registrados y enlazados a este
            documento.
          </p>
        </div>
      ) : null}

      {!draft && !justConfirmed && canEdit ? (
        <button
          type="button"
          onClick={processWithAi}
          disabled={processing}
          className="rounded-pill bg-teal shadow-sammy flex items-center justify-center gap-2 px-6 py-3 text-base font-bold text-white disabled:opacity-50"
        >
          <Sparkles className="h-5 w-5" />
          {processing ? "Procesando…" : "Procesar con IA"}
        </button>
      ) : null}

      {failure ? (
        <p className="text-coral text-sm font-semibold">
          No pudimos procesar el documento: {failure}
        </p>
      ) : null}

      <p className="text-text-secondary text-xs">
        El archivo se procesa enviándolo al proveedor de IA configurado solo cuando
        presionas este botón — nunca automáticamente. Nada se registra sin tu confirmación
        explícita (docs/AI_SAFETY.md).
      </p>

      {draft && baby && session && !justConfirmed ? (
        <ExtractionReview
          draft={draft}
          familyId={baby.familyId}
          babyId={baby.id}
          confirmedBy={session.uid}
          onConfirmed={() => {
            setJustConfirmed(true);
            setDraft(null);
          }}
        />
      ) : null}

      {justConfirmed ? (
        <button
          type="button"
          onClick={() => router.push("/health/documents")}
          className="rounded-pill border-border text-text-primary border px-6 py-3 text-base font-bold"
        >
          Volver a documentos
        </button>
      ) : null}
    </div>
  );
}
