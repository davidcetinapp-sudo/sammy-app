import type { CryDetectionEvent, CryDetectionProvider } from "./types";

/**
 * `CryDetectionProvider` mock (sección 36 del master doc): "si no hay
 * modelo local viable en primera implementación: construir UI,
 * permisos, servicio abstracto, mock y feature flag; no simular que
 * está funcionando en producción". Este proveedor SÍ pide permiso de
 * micrófono real (para que el flujo de consentimiento sea real y
 * probado) pero NUNCA analiza el audio capturado — no hay ningún
 * modelo de clasificación integrado todavía. `simulateDetection()`
 * existe solo para que la UI de desarrollo/pruebas ejercite el flujo
 * de acción sin pretender que hay IA detrás.
 */
class MockCryDetectionProvider implements CryDetectionProvider {
  readonly id = "mock";
  private stream: MediaStream | null = null;
  private listener: ((event: CryDetectionEvent) => void) | null = null;

  isSupported(): boolean {
    return (
      typeof navigator !== "undefined" && Boolean(navigator.mediaDevices?.getUserMedia)
    );
  }

  async start(onDetection: (event: CryDetectionEvent) => void): Promise<void> {
    if (!this.isSupported()) {
      throw new Error("Micrófono no disponible en este dispositivo/navegador.");
    }
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    this.listener = onDetection;
  }

  stop(): void {
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;
    this.listener = null;
  }

  isListening(): boolean {
    return this.stream !== null;
  }

  /** Solo para desarrollo/pruebas — nunca se llama desde audio real. */
  simulateDetection(confidence = 0.7): void {
    this.listener?.({ confidence, detectedAt: new Date().toISOString() });
  }
}

export const mockCryDetectionProvider = new MockCryDetectionProvider();
