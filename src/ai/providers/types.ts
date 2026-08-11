/**
 * Interfaz de proveedor de IA desacoplada (sección 24 del master
 * doc). La app nunca llama a un proveedor directamente — siempre pasa
 * por `src/ai/ai-service.ts`, que intenta Gemini y cae al mock
 * automáticamente si no está configurado (ADR-010).
 */
export interface DocumentExtractionRequest {
  /**
   * Texto ya extraído del documento cuando existe capa de texto
   * plana (ej. `.txt`). Puede ir vacío — SAMMY no implementa OCR
   * propio; para imágenes/PDF se envía `fileBase64` y el modelo
   * multimodal (Gemini) lee el archivo directamente.
   */
  documentText: string;
  /** Bytes del archivo en base64, para proveedores multimodales. Nunca se procesa en el cliente más allá de este paso — el archivo real nunca sale del dispositivo salvo por esta llamada explícita y confirmada por el usuario. */
  fileBase64?: string;
  mimeType: string;
  fileName: string;
}

export interface ProviderResult<T> {
  raw: unknown;
  parsed: T | null;
  /** Presente solo si el proveedor devolvió algo que no pasó ni siquiera el parseo JSON. */
  providerError?: string;
}

export interface AiProvider {
  readonly id: string;
  extractDocument(request: DocumentExtractionRequest): Promise<ProviderResult<unknown>>;
}
