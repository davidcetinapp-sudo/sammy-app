"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import {
  ArrowLeft,
  CloudRain,
  Heart,
  Mic,
  Radio,
  Square,
  Waves,
  Wind,
} from "lucide-react";
import { usePrimaryBaby } from "@/features/baby/use-primary-baby";
import { useAuth } from "@/features/auth/auth-context";
import { CALM_SOUNDS, type CalmSoundId } from "@/domain/calm/sound-library";
import { bestSound, computeSoundStats } from "@/domain/calm/favorite-ranking";
import { playCalmSound, type CalmPlayHandle } from "@/lib/audio/noise-synth";
import {
  createCalmSession,
  listCalmSessionsForBaby,
  updateCalmSession,
} from "@/db/repositories/calm-repository";
import { cn } from "@/lib/cn";

const ICONS: Record<CalmSoundId, typeof Waves> = {
  white_noise: Radio,
  rain: CloudRain,
  heartbeat: Heart,
  ocean: Waves,
  ambient: Wind,
};

const DURATIONS = [
  { label: "Continuo", minutes: null },
  { label: "5 min", minutes: 5 },
  { label: "15 min", minutes: 15 },
  { label: "30 min", minutes: 30 },
] as const;

/**
 * Calma (sección 35/37 del master doc). Los sonidos se sintetizan en
 * vivo (`src/lib/audio/noise-synth.ts`) — no hay archivos de terceros,
 * funciona 100% offline. Cada sesión se guarda en `calmSessions`
 * (existe desde M2) y, al terminar, pregunta opcionalmente si ayudó —
 * ese feedback es lo que ordena el badge "Favorito" con el tiempo.
 */
export default function CalmPage() {
  const baby = usePrimaryBaby();
  const { session } = useAuth();
  const [playing, setPlaying] = useState<{
    soundId: CalmSoundId;
    sessionId: string;
  } | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [awaitingFeedback, setAwaitingFeedback] = useState<string | null>(null);
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const handleRef = useRef<CalmPlayHandle | null>(null);
  const autoStopRef = useRef<number | null>(null);
  const tickRef = useRef<number | null>(null);

  const sessions = useLiveQuery(
    async () => (baby ? listCalmSessionsForBaby(baby.id) : []),
    [baby?.id],
  );
  const favorite = sessions ? bestSound(computeSoundStats(sessions)) : null;

  useEffect(() => {
    return () => {
      handleRef.current?.stop();
      if (autoStopRef.current) window.clearTimeout(autoStopRef.current);
      if (tickRef.current) window.clearInterval(tickRef.current);
    };
  }, []);

  async function start(soundId: CalmSoundId) {
    if (!baby || !session || playing) return;
    setPlaybackError(null);

    // Reproducir primero: si el navegador no soporta Web Audio API (o
    // falla por cualquier razón), nunca queremos una CalmSessionRecord
    // "fantasma" que registre un intento que en realidad no sonó.
    let handle;
    try {
      handle = playCalmSound(soundId);
    } catch (e) {
      console.error("[sammy] failed to start calm sound playback", e);
      setPlaybackError(
        "No pudimos reproducir el sonido en este dispositivo. Intenta de nuevo.",
      );
      return;
    }

    const record = await createCalmSession(
      {
        familyId: baby.familyId,
        babyId: baby.id,
        soundId,
        startedAt: new Date().toISOString(),
      },
      session.uid,
    );
    handleRef.current = handle;
    setPlaying({ soundId, sessionId: record.id });
    setElapsedSec(0);
    tickRef.current = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
  }

  function pickDuration(minutes: number | null) {
    if (autoStopRef.current) window.clearTimeout(autoStopRef.current);
    if (minutes != null) {
      autoStopRef.current = window.setTimeout(() => void stop(), minutes * 60 * 1000);
    }
  }

  async function stop() {
    if (!playing) return;
    handleRef.current?.stop();
    handleRef.current = null;
    if (autoStopRef.current) window.clearTimeout(autoStopRef.current);
    if (tickRef.current) window.clearInterval(tickRef.current);
    await updateCalmSession(playing.sessionId, { endedAt: new Date().toISOString() });
    setAwaitingFeedback(playing.sessionId);
    setPlaying(null);
  }

  async function giveFeedback(helped: boolean | null) {
    if (!awaitingFeedback) return;
    if (helped !== null) {
      await updateCalmSession(awaitingFeedback, { helped });
    }
    setAwaitingFeedback(null);
  }

  return (
    <div className="flex flex-col gap-5">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/today"
            aria-label="Volver"
            className="text-text-secondary flex h-9 w-9 items-center justify-center rounded-full"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <Image
            src="/mascots/sammy-calm.png"
            alt=""
            width={40}
            height={40}
            className="rounded-xl"
          />
          <h1 className="text-text-primary text-xl font-extrabold">Calma</h1>
        </div>
        <Link
          href="/calm/cry-detection"
          aria-label="Detector de llanto"
          className="text-text-secondary flex h-9 w-9 items-center justify-center rounded-full"
        >
          <Mic className="h-5 w-5" />
        </Link>
      </header>

      {awaitingFeedback ? (
        <section className="bg-surface shadow-sammy flex flex-col items-center gap-3 rounded-lg p-4 text-center">
          <p className="text-text-primary text-sm font-semibold">
            ¿Este sonido ayudó a calmar a {baby?.name ?? "tu bebé"}?
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => giveFeedback(true)}
              className="rounded-pill bg-teal px-4 py-2 text-sm font-bold text-white"
            >
              Sí
            </button>
            <button
              type="button"
              onClick={() => giveFeedback(false)}
              className="rounded-pill border-border text-text-primary border px-4 py-2 text-sm font-bold"
            >
              No
            </button>
            <button
              type="button"
              onClick={() => giveFeedback(null)}
              className="text-text-secondary px-4 py-2 text-sm font-semibold"
            >
              Omitir
            </button>
          </div>
        </section>
      ) : null}

      {playing ? (
        <section className="bg-surface shadow-sammy flex flex-col items-center gap-3 rounded-lg p-6 text-center">
          <p className="text-text-primary text-lg font-extrabold">
            {CALM_SOUNDS.find((s) => s.id === playing.soundId)?.label}
          </p>
          <p className="text-text-secondary font-mono text-2xl">
            {formatElapsed(elapsedSec)}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {DURATIONS.map((d) => (
              <button
                key={d.label}
                type="button"
                onClick={() => pickDuration(d.minutes)}
                className="border-border text-text-secondary rounded-pill border px-3 py-1.5 text-xs font-semibold"
              >
                {d.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={stop}
            className="rounded-pill bg-coral mt-2 flex items-center gap-2 px-6 py-3 text-base font-bold text-white"
          >
            <Square className="h-4 w-4" /> Detener
          </button>
        </section>
      ) : (
        <div className="flex flex-col gap-3">
          {playbackError ? (
            <p
              className="text-coral text-sm font-semibold"
              data-testid="calm-playback-error"
            >
              {playbackError}
            </p>
          ) : null}
          <div className="grid grid-cols-2 gap-3">
            {CALM_SOUNDS.map((sound) => {
              const Icon = ICONS[sound.id];
              return (
                <button
                  key={sound.id}
                  type="button"
                  onClick={() => start(sound.id)}
                  disabled={!baby}
                  className={cn(
                    "bg-surface shadow-sammy relative flex flex-col items-center gap-2 rounded-lg p-4 text-center disabled:opacity-50",
                  )}
                >
                  {favorite === sound.id ? (
                    <span className="bg-amber/20 text-amber rounded-pill absolute top-2 right-2 px-2 py-0.5 text-[10px] font-bold">
                      Favorito
                    </span>
                  ) : null}
                  <div className="bg-purple/15 flex h-12 w-12 items-center justify-center rounded-full">
                    <Icon className="text-purple h-6 w-6" />
                  </div>
                  <p className="text-text-primary text-sm font-bold">{sound.label}</p>
                  <p className="text-text-secondary text-xs">{sound.description}</p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <p className="text-text-secondary text-center text-xs">
        Sonidos generados en este dispositivo — nunca se descargan ni requieren conexión.
        El volumen depende del volumen de tu dispositivo; SAMMY no puede calibrar
        decibeles reales.
      </p>
    </div>
  );
}

function formatElapsed(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}
