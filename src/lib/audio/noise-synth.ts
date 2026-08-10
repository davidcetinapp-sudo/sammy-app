import type { CalmSoundId } from "@/domain/calm/sound-library";

/**
 * Motor de sonidos de Calma (sección 35 del master doc): "usar audios
 * propios/libres de uso... no descargar contenido con copyright sin
 * licencia". En vez de sortear esa restricción con archivos de dudosa
 * procedencia, cada sonido se sintetiza en tiempo real con Web Audio
 * API — 100% propio, ningún archivo de terceros, funciona offline por
 * diseño (no depende de red ni de caché de assets).
 */

export interface CalmPlayHandle {
  stop: () => void;
  setVolume: (v: number) => void;
}

let sharedContext: AudioContext | null = null;

/**
 * WebKit (Safari, y por lo tanto el proyecto `mobile-safari` de
 * Playwright) todavía no expone `AudioContext` sin prefijo en todos
 * sus builds — solo `webkitAudioContext`. Reproducido de forma
 * consistente vía E2E: `ReferenceError: Can't find variable:
 * AudioContext`, invisible en Chromium. Mismo patrón que ADR-009
 * (bug real de WebKit encontrado por E2E, no una suposición).
 */
function getAudioContextConstructor(): typeof AudioContext {
  const ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!ctor) {
    throw new Error("Web Audio API no disponible en este navegador.");
  }
  return ctor;
}

function getContext(): AudioContext {
  if (!sharedContext) {
    const Ctor = getAudioContextConstructor();
    sharedContext = new Ctor();
  }
  if (sharedContext.state === "suspended") {
    void sharedContext.resume();
  }
  return sharedContext;
}

function createNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
  const buffer = ctx.createBuffer(
    1,
    Math.floor(ctx.sampleRate * seconds),
    ctx.sampleRate,
  );
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

type StopFn = () => void;

function playWhiteNoise(ctx: AudioContext, out: GainNode): StopFn {
  const source = ctx.createBufferSource();
  source.buffer = createNoiseBuffer(ctx, 4);
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 6000;
  source.connect(filter).connect(out);
  source.start();
  return () => source.stop();
}

function playRain(ctx: AudioContext, out: GainNode): StopFn {
  const source = ctx.createBufferSource();
  source.buffer = createNoiseBuffer(ctx, 4);
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = "highpass";
  filter.frequency.value = 1200;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.3;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.15;
  const modGain = ctx.createGain();
  modGain.gain.value = 0.85;
  lfo.connect(lfoGain).connect(modGain.gain);
  source.connect(filter).connect(modGain).connect(out);
  source.start();
  lfo.start();
  return () => {
    source.stop();
    lfo.stop();
  };
}

function playOcean(ctx: AudioContext, out: GainNode): StopFn {
  const source = ctx.createBufferSource();
  source.buffer = createNoiseBuffer(ctx, 6);
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 900;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.12; // olas lentas
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.4;
  const modGain = ctx.createGain();
  modGain.gain.value = 0.6;
  lfo.connect(lfoGain).connect(modGain.gain);
  source.connect(filter).connect(modGain).connect(out);
  source.start();
  lfo.start();
  return () => {
    source.stop();
    lfo.stop();
  };
}

function playHeartbeat(ctx: AudioContext, out: GainNode): StopFn {
  const bpm = 65;
  const intervalSec = 60 / bpm;
  let stopped = false;
  const timeouts: number[] = [];

  function thump(when: number) {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = 55;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, when);
    env.gain.linearRampToValueAtTime(0.9, when + 0.02);
    env.gain.exponentialRampToValueAtTime(0.001, when + 0.35);
    osc.connect(env).connect(out);
    osc.start(when);
    osc.stop(when + 0.4);
  }

  function scheduleLoop() {
    if (stopped) return;
    const now = ctx.currentTime;
    thump(now + 0.01);
    thump(now + 0.01 + intervalSec * 0.35); // "lub-dub"
    const id = window.setTimeout(scheduleLoop, intervalSec * 1000);
    timeouts.push(id);
  }
  scheduleLoop();

  return () => {
    stopped = true;
    timeouts.forEach((id) => window.clearTimeout(id));
  };
}

function playAmbient(ctx: AudioContext, out: GainNode): StopFn {
  const freqs = [220, 277.18, 329.63]; // A3, C#4, E4 — acorde suave
  const oscillators: OscillatorNode[] = [];
  freqs.forEach((freq) => {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.value = 0.25 / freqs.length;
    osc.connect(gain).connect(out);
    osc.start();
    oscillators.push(osc);
  });
  return () => oscillators.forEach((osc) => osc.stop());
}

const PLAYERS: Record<CalmSoundId, (ctx: AudioContext, out: GainNode) => StopFn> = {
  white_noise: playWhiteNoise,
  rain: playRain,
  heartbeat: playHeartbeat,
  ocean: playOcean,
  ambient: playAmbient,
};

export function playCalmSound(soundId: CalmSoundId, initialVolume = 0.5): CalmPlayHandle {
  const ctx = getContext();
  const masterGain = ctx.createGain();
  masterGain.gain.value = initialVolume;
  masterGain.connect(ctx.destination);

  const stopSource = PLAYERS[soundId](ctx, masterGain);

  return {
    stop: () => {
      stopSource();
      masterGain.disconnect();
    },
    setVolume: (v: number) => {
      masterGain.gain.value = Math.min(1, Math.max(0, v));
    },
  };
}
