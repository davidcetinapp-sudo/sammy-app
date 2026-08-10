/**
 * Interfaz desacoplada del detector de llanto (sección 36 del master
 * doc: "Debe existir `CryDetectionProvider` para poder sustituir el
 * modelo"). La app nunca debe acoplarse a una implementación
 * concreta — hoy solo existe `mock-provider.ts` (sin modelo real, ver
 * su comentario) hasta que se integre un clasificador on-device real.
 */
export interface CryDetectionEvent {
  /** 0–1. Nunca se presenta como certeza clínica — solo "posible llanto". */
  confidence: number;
  detectedAt: string;
}

export interface CryDetectionProvider {
  readonly id: string;
  isSupported(): boolean;
  start(onDetection: (event: CryDetectionEvent) => void): Promise<void>;
  stop(): void;
  isListening(): boolean;
}
