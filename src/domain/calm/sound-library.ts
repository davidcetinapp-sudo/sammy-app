/**
 * Catálogo de sonidos de Calma (sección 35 del master doc). Cada
 * sonido se sintetiza en vivo con Web Audio API
 * (`src/lib/audio/noise-synth.ts`) — "usar audios propios/libres de
 * uso... no descargar contenido con copyright sin licencia" se cumple
 * literalmente: no hay ningún archivo de audio de terceros, todo se
 * genera en el dispositivo, funciona offline por diseño.
 */
export type CalmSoundId = "white_noise" | "rain" | "heartbeat" | "ocean" | "ambient";

export interface CalmSoundDefinition {
  id: CalmSoundId;
  label: string;
  description: string;
}

export const CALM_SOUNDS: CalmSoundDefinition[] = [
  {
    id: "white_noise",
    label: "Ruido blanco",
    description: "Sonido constante que ayuda a bloquear ruidos externos.",
  },
  { id: "rain", label: "Lluvia", description: "Lluvia suave y continua." },
  {
    id: "heartbeat",
    label: "Latidos",
    description: "Latido rítmico, similar al que se escucha en el vientre.",
  },
  { id: "ocean", label: "Océano", description: "Olas lentas de mar." },
  { id: "ambient", label: "Ambiente", description: "Tono suave y envolvente." },
];

export function getSoundDefinition(id: CalmSoundId): CalmSoundDefinition {
  const def = CALM_SOUNDS.find((s) => s.id === id);
  if (!def) throw new Error(`[sammy] sonido de calma desconocido: ${id}`);
  return def;
}
