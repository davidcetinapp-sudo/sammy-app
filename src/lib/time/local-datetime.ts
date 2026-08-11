/**
 * Conversión entre un ISO string (UTC, lo que persiste el dominio) y
 * el formato local que espera `<input type="datetime-local">`
 * (`YYYY-MM-DDTHH:mm`, sin zona horaria — el navegador lo interpreta
 * en hora local del dispositivo). Necesario para el registro
 * retroactivo (M3-P1-a): sin esto, un backfill a las "8:00 a.m." se
 * guardaría en la zona horaria incorrecta.
 */
export function isoToLocalInputValue(iso: string): string {
  const d = new Date(iso);
  const offsetMs = d.getTimezoneOffset() * 60_000;
  return new Date(d.getTime() - offsetMs).toISOString().slice(0, 16);
}

export function localInputValueToIso(local: string): string {
  return new Date(local).toISOString();
}
