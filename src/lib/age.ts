import {
  differenceInCalendarDays,
  differenceInCalendarMonths,
  differenceInCalendarYears,
} from "date-fns";

/**
 * Edad legible al estilo de la referencia ("4 meses · Día 132"). Sin
 * lógica clínica — solo formateo de fecha (sección 10 del master doc).
 */
export function formatAge(birthDateIso: string, now: Date = new Date()): string {
  const birthDate = new Date(birthDateIso);
  const days = differenceInCalendarDays(now, birthDate);

  if (days < 0) return "Aún no nace";

  const months = differenceInCalendarMonths(now, birthDate);
  const years = differenceInCalendarYears(now, birthDate);

  const unitLabel =
    years >= 2
      ? `${years} años`
      : months >= 1
        ? `${months} ${months === 1 ? "mes" : "meses"}`
        : `${days} ${days === 1 ? "día" : "días"}`;

  return `${unitLabel} · Día ${days + 1}`;
}

export function greetingForNow(now: Date = new Date()): string {
  const hour = now.getHours();
  if (hour < 12) return "¡Buenos días!";
  if (hour < 19) return "¡Buenas tardes!";
  return "¡Buenas noches!";
}
