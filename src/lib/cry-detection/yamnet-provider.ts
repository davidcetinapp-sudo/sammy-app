import { AudioClassifier, FilesetResolver } from "@mediapipe/tasks-audio";
import type { AudioClassifierResult } from "@mediapipe/tasks-audio";
import type { CryDetectionEvent, CryDetectionProvider } from "./types";

/**
 * `CryDetectionProvider` real (sección 36 del master doc, M9-P1-a) —
 * usa YAMNet (Google, Apache 2.0), un clasificador de eventos de audio
 * de propósito general entrenado sobre AudioSet, corriendo 100%
 * on-device vía MediaPipe Tasks (`@mediapipe/tasks-audio`). No es un
 * modelo entrenado específicamente para llanto de bebé, pero incluye
 * "Baby cry, infant cry" entre sus 521 clases — exactamente lo que
 * pide la interfaz: "posible llanto" con confidence, nunca certeza
 * clínica (`types.ts`).
 *
 * **Aviso de privacidad real, no ignorado**: el audio nunca sale del
 * dispositivo (cumple la sección 36: "no enviar audio crudo a nube por
 * defecto"), pero MediaPipe Tasks sí envía a Google métricas anónimas
 * de rendimiento/uso de la librería (no el audio ni su contenido) —
 * sin opción de desactivarlo en este momento (ver docs/DECISIONS.md,
 * ADR de esta integración, y docs/SECURITY.md). Decisión consciente
 * del usuario del proyecto, no un descuido.
 *
 * **Wasm y modelo autoalojados** (`public/mediapipe/`), no cargados
 * desde el CDN de Google en tiempo de ejecución: la URL "oficial" que
 * documentan los tutoriales de TensorFlow Hub para YAMNet ya no
 * funciona (Google migró ese hosting a Kaggle Models y ahora exige
 * autenticación) — confirmado en vivo al construir esta integración.
 * Autoalojar evita depender de una URL externa que ya demostró poder
 * romperse, y de paso dejar que el Service Worker cachee los assets
 * para uso offline real, como el resto de la app.
 */

const WASM_BASE_PATH = "/mediapipe/wasm";
const MODEL_PATH = "/mediapipe/yamnet.tflite";

// Nombres EXACTOS de `yamnet_class_map.csv` — "Baby cry, infant cry" es
// la clase específica; "Crying, sobbing" es más amplia (cualquier
// llanto, no solo de bebé) y se incluye para no perder el caso de un
// hermano llorando cerca, común en el contexto de familia de SAMMY.
export const TARGET_CATEGORIES = ["Baby cry, infant cry", "Crying, sobbing"];

const CHUNK_DURATION_S = 1;
const CONFIDENCE_THRESHOLD = 0.5;
// Cuántas ventanas de ~1s SEGUIDAS por encima del umbral hacen falta
// antes de disparar una detección — YAMNet es de propósito general
// (no entrenado solo para esto), así que una sola ventana puede dar un
// falso positivo con un grito corto, un portazo agudo, etc. Exigir
// continuidad reduce eso sin necesitar reentrenar nada.
const REQUIRED_CONSECUTIVE_HITS = 2;

/** Exportada para tests — pura, sin tocar Web Audio/WASM. */
export function extractCryScore(results: AudioClassifierResult[]): number {
  let best = 0;
  for (const result of results) {
    for (const classification of result.classifications) {
      for (const category of classification.categories) {
        if (TARGET_CATEGORIES.includes(category.categoryName) && category.score > best) {
          best = category.score;
        }
      }
    }
  }
  return best;
}

class YamnetCryDetectionProvider implements CryDetectionProvider {
  readonly id = "yamnet";

  private classifier: AudioClassifier | null = null;
  private loadingPromise: Promise<AudioClassifier> | null = null;

  private stream: MediaStream | null = null;
  private audioContext: AudioContext | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private processorNode: ScriptProcessorNode | null = null;

  private listener: ((event: CryDetectionEvent) => void) | null = null;
  private pendingChunks: Float32Array[] = [];
  private pendingSamples = 0;
  private consecutiveHits = 0;

  isSupported(): boolean {
    return (
      typeof navigator !== "undefined" &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      typeof window !== "undefined" &&
      "AudioContext" in window &&
      typeof WebAssembly !== "undefined"
    );
  }

  /** Carga perezosa, una sola vez — reutilizada entre `start()`/`stop()` sucesivos (evita repetir la descarga de ~10MB de wasm+modelo). */
  private async loadClassifier(): Promise<AudioClassifier> {
    if (this.classifier) return this.classifier;
    if (!this.loadingPromise) {
      this.loadingPromise = (async () => {
        const wasmFileset = await FilesetResolver.forAudioTasks(WASM_BASE_PATH);
        const classifier = await AudioClassifier.createFromOptions(wasmFileset, {
          baseOptions: { modelAssetPath: MODEL_PATH },
          maxResults: 5,
          categoryAllowlist: TARGET_CATEGORIES,
        });
        this.classifier = classifier;
        return classifier;
      })();
    }
    return this.loadingPromise;
  }

  async start(onDetection: (event: CryDetectionEvent) => void): Promise<void> {
    if (!this.isSupported()) {
      throw new Error("Detección de llanto no disponible en este dispositivo/navegador.");
    }

    this.listener = onDetection;
    this.consecutiveHits = 0;
    this.pendingChunks = [];
    this.pendingSamples = 0;

    await this.loadClassifier();

    this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    // Sin forzar `sampleRate` en el constructor — algunos navegadores lo
    // ignoran/lo restringen según el hardware del micrófono. Se usa la
    // tasa nativa que el navegador entregue y se le informa a
    // `classify()` explícitamente; MediaPipe resamplea internamente a
    // lo que YAMNet necesita (16kHz).
    this.audioContext = new AudioContext();
    this.sourceNode = this.audioContext.createMediaStreamSource(this.stream);

    // `ScriptProcessorNode` está deprecado en favor de `AudioWorkletNode`,
    // pero sigue soportado en todos los navegadores objetivo y no exige
    // servir un archivo de worklet aparte — para un pipeline simple de
    // "capturar PCM crudo y clasificarlo cada ~1s" es la opción con
    // menos piezas móviles. Migrar a un worklet queda como mejora futura
    // si el procesamiento en el hilo principal llega a notarse.
    const bufferSize = 4096;
    this.processorNode = this.audioContext.createScriptProcessor(bufferSize, 1, 1);
    this.processorNode.onaudioprocess = (event) => {
      this.handleAudioProcess(event.inputBuffer.getChannelData(0));
    };
    this.sourceNode.connect(this.processorNode);
    // El grafo de Web Audio exige un destino conectado para que el nodo
    // procese — no reproducimos nada (ganancia irrelevante, nunca se oye).
    this.processorNode.connect(this.audioContext.destination);
  }

  private handleAudioProcess(input: Float32Array): void {
    // Copia real: el navegador reutiliza el buffer de `input` en la
    // siguiente llamada — sin copiar, los chunks guardados cambiarían
    // de contenido por debajo.
    this.pendingChunks.push(new Float32Array(input));
    this.pendingSamples += input.length;

    const targetSamples = (this.audioContext?.sampleRate ?? 48000) * CHUNK_DURATION_S;
    if (this.pendingSamples < targetSamples) return;

    const combined = new Float32Array(this.pendingSamples);
    let offset = 0;
    for (const chunk of this.pendingChunks) {
      combined.set(chunk, offset);
      offset += chunk.length;
    }
    this.pendingChunks = [];
    this.pendingSamples = 0;

    void this.classifyChunk(combined);
  }

  private async classifyChunk(audioData: Float32Array): Promise<void> {
    if (!this.classifier || !this.listener || !this.audioContext) return;
    const results = this.classifier.classify(audioData, this.audioContext.sampleRate);
    const score = extractCryScore(results);

    if (score >= CONFIDENCE_THRESHOLD) {
      this.consecutiveHits += 1;
    } else {
      this.consecutiveHits = 0;
    }

    if (this.consecutiveHits >= REQUIRED_CONSECUTIVE_HITS) {
      // Se resetea aunque el llanto siga — evita re-disparar en cada
      // ventana mientras dure el mismo episodio; el llamador decide si
      // quiere volver a reaccionar (ej. reproducir sonido de nuevo).
      this.consecutiveHits = 0;
      this.listener({ confidence: score, detectedAt: new Date().toISOString() });
    }
  }

  stop(): void {
    this.processorNode?.disconnect();
    this.sourceNode?.disconnect();
    // `close()` es async pero no hace falta esperarlo — no bloquea
    // liberar el micrófono, que es lo que realmente le importa al
    // usuario (el indicador de "escuchando" debe apagarse ya).
    void this.audioContext?.close();
    this.stream?.getTracks().forEach((track) => track.stop());

    this.processorNode = null;
    this.sourceNode = null;
    this.audioContext = null;
    this.stream = null;
    this.listener = null;
    this.pendingChunks = [];
    this.pendingSamples = 0;
    this.consecutiveHits = 0;
  }

  isListening(): boolean {
    return this.stream !== null;
  }
}

export const yamnetCryDetectionProvider = new YamnetCryDetectionProvider();
