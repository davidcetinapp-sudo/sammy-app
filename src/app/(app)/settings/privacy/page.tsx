"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, AlertTriangle, Download, Trash2 } from "lucide-react";
import { exportAllDataAsJson } from "@/lib/privacy/export-data";
import { clearAllLocalData } from "@/lib/privacy/clear-local-data";

/**
 * Privacidad y datos (sección 46 del master doc): exportar, borrar
 * caché local. Ambas acciones son 100% locales — nunca tocan un
 * servidor (no hay uno configurado, y aunque lo hubiera, exportar/
 * borrar son operaciones de este dispositivo). Borrar pide
 * confirmación explícita en dos pasos, nunca un `confirm()` nativo.
 */
export default function PrivacySettingsPage() {
  const router = useRouter();
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function exportData() {
    setExporting(true);
    setError(null);
    try {
      const json = await exportAllDataAsJson();
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `sammy-datos-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError("No pudimos exportar tus datos. Intenta de nuevo.");
      console.error("[sammy] failed to export data", e);
    } finally {
      setExporting(false);
    }
  }

  async function deleteEverything() {
    setDeleting(true);
    setError(null);
    try {
      await clearAllLocalData();
      router.push("/onboarding");
    } catch (e) {
      setError("No pudimos borrar los datos locales. Intenta de nuevo.");
      console.error("[sammy] failed to clear local data", e);
      setDeleting(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <header className="flex items-center gap-3">
        <Link
          href="/settings"
          aria-label="Volver"
          className="text-text-secondary flex h-9 w-9 items-center justify-center rounded-full"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-text-primary text-xl font-extrabold">Privacidad y datos</h1>
      </header>

      {error ? <p className="text-coral text-sm font-semibold">{error}</p> : null}

      <section className="bg-surface shadow-sammy flex flex-col gap-3 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <Download className="text-teal mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <h2 className="text-text-primary text-sm font-bold">Exportar mis datos</h2>
            <p className="text-text-secondary mt-0.5 text-sm">
              Descarga un archivo JSON con toda la información registrada de tu familia en
              este dispositivo. Los archivos adjuntos (documentos subidos) no se incluyen
              — descárgalos individualmente desde Documentos.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={exportData}
          disabled={exporting}
          className="rounded-pill bg-teal px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
        >
          {exporting ? "Exportando…" : "Descargar JSON"}
        </button>
      </section>

      <section className="border-coral bg-surface flex flex-col gap-3 rounded-lg border p-4">
        <div className="flex items-start gap-3">
          <Trash2 className="text-coral mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <h2 className="text-text-primary text-sm font-bold">
              Borrar todos los datos de este dispositivo
            </h2>
            <p className="text-text-secondary mt-0.5 text-sm">
              Elimina permanentemente todo lo registrado en este dispositivo (perfil,
              familia, salud, documentos, todo). No se puede deshacer. Si nunca
              configuraste sincronización en la nube, esto borra la única copia que
              existe.
            </p>
          </div>
        </div>

        {!confirmingDelete ? (
          <button
            type="button"
            onClick={() => setConfirmingDelete(true)}
            className="rounded-pill border-coral text-coral border px-4 py-2 text-sm font-bold"
          >
            Borrar todo
          </button>
        ) : (
          <div className="bg-coral/10 flex flex-col gap-3 rounded-lg p-3">
            <p className="text-text-primary flex items-start gap-2 text-sm font-semibold">
              <AlertTriangle className="text-coral mt-0.5 h-4 w-4 shrink-0" />
              ¿Seguro? Esta acción no se puede deshacer.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={deleteEverything}
                disabled={deleting}
                className="rounded-pill bg-coral flex-1 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
              >
                {deleting ? "Borrando…" : "Sí, borrar todo"}
              </button>
              <button
                type="button"
                onClick={() => setConfirmingDelete(false)}
                disabled={deleting}
                className="border-border text-text-primary rounded-pill flex-1 border px-4 py-2 text-sm font-bold"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
