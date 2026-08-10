/**
 * Backoff exponencial con techo, para reintentos de la cola de
 * sincronización (docs/OFFLINE_SYNC.md). Pura y determinística — sin
 * `Date.now()` ni `Math.random()` internos — para que sea trivial de
 * testear y de razonar.
 */
const BASE_DELAY_MS = 2_000;
const MAX_DELAY_MS = 5 * 60_000; // 5 minutos

export function backoffDelayMs(attempts: number): number {
  if (attempts <= 0) return 0;
  const exponential = BASE_DELAY_MS * 2 ** (attempts - 1);
  return Math.min(exponential, MAX_DELAY_MS);
}

export function isReadyToRetry(
  lastAttemptAt: string | undefined,
  attempts: number,
  now: Date = new Date(),
): boolean {
  if (!lastAttemptAt) return true;
  const dueAt = new Date(lastAttemptAt).getTime() + backoffDelayMs(attempts);
  return now.getTime() >= dueAt;
}
