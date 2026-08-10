/**
 * Estadística robusta compartida por los motores de predicción
 * (sección 54 del master doc: "promedios robustos, medianas,
 * variabilidad"). Pura, sin IO — testeada aparte de los motores que
 * la usan.
 */
export function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2
    : (sorted[mid] ?? 0);
}

/** Rango intercuartílico — mide dispersión sin que outliers lo dominen. */
export function interquartileRange(values: number[]): number {
  if (values.length < 2) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const q1 = percentile(sorted, 0.25);
  const q3 = percentile(sorted, 0.75);
  return q3 - q1;
}

function percentile(sortedValues: number[], p: number): number {
  if (sortedValues.length === 0) return 0;
  const index = p * (sortedValues.length - 1);
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  if (lower === upper) return sortedValues[lower] ?? 0;
  const weight = index - lower;
  return (sortedValues[lower] ?? 0) * (1 - weight) + (sortedValues[upper] ?? 0) * weight;
}

export type DataLevel = "insufficient" | "moderate" | "high";

/** Umbrales compartidos: sección 12 del master doc pide declarar el nivel de datos. */
export function dataLevelFor(sampleSize: number): DataLevel {
  if (sampleSize < 3) return "insufficient";
  if (sampleSize < 10) return "moderate";
  return "high";
}

/**
 * Confidence 0–1: combina volumen de datos y variabilidad relativa.
 * Más muestras y menos dispersión (IQR pequeño respecto a la mediana)
 * → mayor confianza. Nunca por debajo de 0 ni por encima de 0.95 (una
 * predicción determinística sobre comportamiento humano nunca debería
 * declararse 100% segura).
 */
export function confidenceFrom(
  sampleSize: number,
  medianValue: number,
  iqr: number,
): number {
  if (sampleSize === 0) return 0;
  const volumeScore = Math.min(1, sampleSize / 10);
  const relativeSpread = medianValue > 0 ? iqr / medianValue : 1;
  const stabilityScore = Math.max(0, 1 - relativeSpread);
  return Math.min(0.95, Math.max(0.1, volumeScore * 0.5 + stabilityScore * 0.5));
}
