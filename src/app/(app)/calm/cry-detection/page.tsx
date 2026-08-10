"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, Ear, Mic, Play } from "lucide-react";
import { usePrimaryBaby } from "@/features/baby/use-primary-baby";
import { useAuth } from "@/features/auth/auth-context";
import { mockCryDetectionProvider } from "@/lib/cry-detection/mock-provider";
import type { CryDetectionEvent } from "@/lib/cry-detection/types";
import { CALM_SOUNDS } from "@/domain/calm/sound-library";
import { bestSound, computeSoundStats } from "@/domain/calm/favorite-ranking";
import { listCalmSessionsForBaby } from "@/db/repositories/calm-repository";
import { playCalmSound } from "@/lib/audio/noise-synth";
import { createNoteEvent } from "@/db/repositories/note-repository";
import { useLiveQuery } from "dexie-react-hooks";

const FEATURE_ENABLED = process.env.NEXT_PUBLIC_ENABLE_CRY_DETECTION === "true";

/**
 * Detector de llanto — experimental (sección 36 del master doc).
 * Arquitectura desacoplada (`CryDetectionProvider`) lista para un
 * modelo real; hoy solo existe un mock que pide permiso de micrófono
 * de verdad pero nunca analiza el audio (ver `mock-provider.ts`). Esta
 * pantalla nunca pretende tener un modelo funcionando cuando no lo
 * hay — el estado "experimental, sin modelo real" es siempre visible.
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
      await mockCryDetectionProvider.start((event) => {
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
    mockCryDetectionProvider.stop();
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
          Función experimental. Todavía no hay un modelo de clasificación de audio
          integrado — esta pantalla existe para probar permisos, consentimiento e
          indicador de escucha, no para detectar llanto de verdad en producción.
        </p>
      </div>

      {!FEATURE_ENABLED ? (
        <p className="text-text-secondary text-sm">
          Esta función está deshabilitada en este build (
          <code className="text-xs">NEXT_PUBLIC_ENABLE_CRY_DETECTION=false</code>).
        </p>
      ) : !listening ? (
        <div className="flex flex-col gap-3">
          <p className="text-text-secondary text-sm">
            Al activar, SAMMY pedirá permiso de micrófono. El audio nunca se envía a
            ningún servidor ni se graba de forma permanente — solo se usaría en el
            dispositivo.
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
            onClick={() => mockCryDetectionProvider.simulateDetection()}
            className="text-text-secondary text-xs underline"
          >
            Simular detección (solo pruebas — el mock no analiza audio real)
          </button>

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
