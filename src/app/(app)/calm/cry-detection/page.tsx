"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, Ear, Mic, Play } from "lucide-react";
import { usePrimaryBaby } from "@/features/baby/use-primary-baby";
import { useAuth } from "@/features/auth/auth-context";
import { yamnetCryDetectionProvider } from "@/lib/cry-detection/yamnet-provider";
import type { CryDetectionEvent } from "@/lib/cry-detection/types";
import { CALM_SOUNDS } from "@/domain/calm/sound-library";
import { bestSound, computeSoundStats } from "@/domain/calm/favorite-ranking";
import { listCalmSessionsForBaby } from "@/db/repositories/calm-repository";
import { playCalmSound } from "@/lib/audio/noise-synth";
import { createNoteEvent } from "@/db/repositories/note-repository";
import { useLiveQuery } from "dexie-react-hooks";

const FEATURE_ENABLED = process.env.NEXT_PUBLIC_ENABLE_CRY_DETECTION === "true";

/**
 * Detector de llanto (sección 36 del master doc, M9-P1-a). Usa YAMNet
 * on-device vía `yamnetCryDetectionProvider` — un modelo real, no un
 * mock (ver `docs/DECISIONS.md` para la decisión completa, incluyendo
 * el trade-off de privacidad que se acepta a propósito: MediaPipe Tasks
 * manda métricas anónimas de uso a Google, nunca el audio). Sigue
 * marcado "experimental" porque YAMNet es de propósito general, no
 * entrenado específicamente para llanto de bebé — el `confidence` que
 * muestra es siempre "posible llanto", nunca una certeza.
 */
export default function CryDetectionPage() {
  const baby = usePrimaryBaby();
  const { session } = useAuth();
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastEvent, setLastEvent] = useState<CryDetectionEvent | null>(null);
  const [autoPlayFavorite, setAutoPlayFavorite] = useState(false);
  const [logged, setLogged] = useState(false);

  const sessions = useLiveQuery(
    async () => (baby ? listCalmSessionsForBaby(baby.id) : []),
    [baby?.id],
  );
  const favoriteSoundId = sessions ? bestSound(computeSoundStats(sessions)) : null;

  async function activate() {
    setError(null);
    try {
      await yamnetCryDetectionProvider.start((event) => {
        setLastEvent(event);
        setLogged(false);
        if (autoPlayFavorite && favoriteSoundId) {
          playCalmSound(favoriteSoundId);
        }
      });
      setListening(true);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "No pudimos activar el micrófono en este dispositivo.",
      );
    }
  }

  function deactivate() {
    yamnetCryDetectionProvider.stop();
    setListening(false);
    setLastEvent(null);
  }

  async function logEvent() {
    if (!baby || !session || !lastEvent || logged) return;
    await createNoteEvent(
      {
        familyId: baby.familyId,
        babyId: baby.id,
        occurredAt: lastEvent.detectedAt,
        text: `Posible llanto detectado (experimental, confianza ${Math.round(lastEvent.confidence * 100)}%) — sin confirmar por una persona.`,
      },
      session.uid,
    );
    setLogged(true);
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="flex items-center gap-3">
        <Link
          href="/calm"
          aria-label="Volver"
          className="text-text-secondary flex h-9 w-9 items-center justify-center rounded-full"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-text-primary text-xl font-extrabold">Detector de llanto</h1>
      </header>

      <div className="bg-surface-muted flex items-start gap-2 rounded-lg p-3">
        <AlertTriangle className="text-amber mt-0.5 h-4 w-4 shrink-0" />
        <p className="text-text-secondary text-xs">
          Función experimental. Usa un modelo real (YAMNet, on-device) pero de propósito
          general — no fue entrenado específicamente para llanto de bebé, así que puede
          confundirlo con otros sonidos agudos. Lo que muestra siempre es &quot;posible
          llanto&quot;, nunca una certeza médica ni un diagnóstico.
        </p>
      </div>

      {!FEATURE_ENABLED ? (
        <p className="text-text-secondary text-sm">
          Esta función está deshabilitada en este build (
          <code className="text-xs">NEXT_PUBLIC_ENABLE_CRY_DETECTION=false</code>).
        </p>
      ) : !yamnetCryDetectionProvider.isSupported() ? (
        <p className="text-text-secondary text-sm">
          Tu navegador no soporta esta función (necesita WebAssembly y AudioContext).
        </p>
      ) : !listening ? (
        <div className="flex flex-col gap-3">
          <p className="text-text-secondary text-sm">
            Al activar, SAMMY pedirá permiso de micrófono. El audio se analiza en este
            dispositivo y nunca se graba ni se envía a ningún servidor — pero la librería
            que hace el análisis (MediaPipe, de Google) sí manda a Google métricas
            anónimas de uso de la librería (nunca el audio en sí).
          </p>
          {error ? <p className="text-coral text-sm font-semibold">{error}</p> : null}
          <button
            type="button"
            onClick={activate}
            className="rounded-pill bg-teal shadow-sammy flex items-center justify-center gap-2 px-6 py-3 text-base font-bold text-white"
          >
            <Mic className="h-5 w-5" /> Activar micrófono
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="bg-surface shadow-sammy flex items-center gap-3 rounded-lg p-4">
            <Ear className="text-teal h-6 w-6 shrink-0 animate-pulse motion-reduce:animate-none" />
            <p className="text-text-primary text-sm font-semibold">
              Escuchando en este dispositivo
            </p>
          </div>

          <label className="flex items-center justify-between gap-3">
            <span className="text-text-primary text-sm font-semibold">
              Reproducir sonido favorito automáticamente
            </span>
            <input
              type="checkbox"
              checked={autoPlayFavorite}
              onChange={(e) => setAutoPlayFavorite(e.target.checked)}
              className="accent-teal h-4 w-4"
            />
          </label>

          {lastEvent ? (
            <div className="bg-surface-muted border-amber flex flex-col gap-2 rounded-lg border p-4">
              <p className="text-text-primary text-sm font-bold">
                Posible llanto detectado ({Math.round(lastEvent.confidence * 100)}%
                confianza)
              </p>
              <p className="text-text-secondary text-xs">
                {new Date(lastEvent.detectedAt).toLocaleTimeString("es-CO")}
              </p>
              <div className="flex gap-2">
                {favoriteSoundId ? (
                  <button
                    type="button"
                    onClick={() => playCalmSound(favoriteSoundId)}
                    className="rounded-pill bg-teal flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white"
                  >
                    <Play className="h-3.5 w-3.5" />
                    {CALM_SOUNDS.find((s) => s.id === favoriteSoundId)?.label}
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={logEvent}
                  disabled={logged}
                  className="border-border text-text-primary rounded-pill border px-3 py-1.5 text-xs font-bold disabled:opacity-50"
                >
                  {logged ? "Registrado ✓" : "Registrar evento"}
                </button>
              </div>
            </div>
          ) : null}

          <button
            type="button"
            onClick={deactivate}
            className="rounded-pill border-border text-text-primary border px-6 py-3 text-base font-bold"
          >
            Detener
          </button>
        </div>
      )}
    </div>
  );
}
