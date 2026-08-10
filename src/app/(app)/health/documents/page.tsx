"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { FileText, Image as ImageIcon } from "lucide-react";
import { usePrimaryBaby } from "@/features/baby/use-primary-baby";
import { listDocumentsForBaby } from "@/db/repositories/document-repository";
import { localFileProvider } from "@/lib/storage/local-file-provider";
import { HealthSectionHeader } from "@/features/health/health-section-header";
import type { DocumentRecord } from "@/db/schema";

const TYPE_LABEL: Record<DocumentRecord["type"], string> = {
  prescription: "Orden médica",
  formula: "Fórmula",
  lab_result: "Laboratorio",
  discharge: "Epicrisis",
  consultation: "Consulta",
  vaccination_card: "Carné de vacunación",
  image: "Imagen",
  pdf: "PDF",
  other: "Otro",
};

export default function DocumentsPage() {
  const baby = usePrimaryBaby();
  const documents = useLiveQuery(
    async () => (baby ? listDocumentsForBaby(baby.id) : []),
    [baby?.id],
  );

  return (
    <div className="flex flex-col gap-4">
      <HealthSectionHeader
        title="Documentos"
        addHref="/health/documents/new"
        addLabel="Subir documento"
      />

      {documents === undefined ? (
        <div className="bg-surface-muted h-24 animate-pulse rounded-lg motion-reduce:animate-none" />
      ) : documents.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-12 text-center">
          <Image
            src="/mascots/sammy-reminders.png"
            alt=""
            width={80}
            height={80}
            className="rounded-2xl"
          />
          <p className="text-text-secondary max-w-xs text-sm">
            Todavía no hay documentos. Guarda órdenes, fórmulas o resultados aquí — se
            quedan en este dispositivo.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {documents.map((doc) => (
            <DocumentListItem key={doc.id} doc={doc} />
          ))}
        </ul>
      )}

      <p className="text-text-secondary text-center text-xs">
        La extracción automática con IA (resumen, indicaciones) llega en M6 — hoy son solo
        metadatos y el archivo guardado localmente.
      </p>
    </div>
  );
}

function DocumentListItem({ doc }: { doc: DocumentRecord }) {
  const [url, setUrl] = useState<string | null>(null);
  const isImage = doc.type === "image" || /\.(png|jpe?g|gif|webp)$/i.test(doc.fileName);

  useEffect(() => {
    let objectUrl: string | null = null;
    localFileProvider.getObjectUrl(doc.storageRef).then((u) => {
      objectUrl = u;
      setUrl(u);
    });
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [doc.storageRef]);

  return (
    <li className="bg-surface shadow-sammy flex items-center gap-3 rounded-lg p-3">
      {isImage && url ? (
        // eslint-disable-next-line @next/next/no-img-element -- blob: URL local, no optimizable por next/image
        <img src={url} alt="" className="h-12 w-12 rounded-md object-cover" />
      ) : (
        <div className="bg-surface-muted flex h-12 w-12 shrink-0 items-center justify-center rounded-md">
          {isImage ? (
            <ImageIcon className="text-text-secondary h-5 w-5" />
          ) : (
            <FileText className="text-text-secondary h-5 w-5" />
          )}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="text-text-primary truncate font-semibold">{doc.fileName}</p>
        <p className="text-text-secondary text-xs">{TYPE_LABEL[doc.type]}</p>
      </div>
      {url ? (
        <a
          href={url}
          download={doc.fileName}
          className="text-teal shrink-0 text-sm font-semibold"
        >
          Ver
        </a>
      ) : null}
    </li>
  );
}
