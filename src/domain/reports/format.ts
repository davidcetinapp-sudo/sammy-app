/** Formato corto y consistente para fechas dentro de cualquier reporte PDF. */
export function formatReportDate(iso: string): string {
  return new Date(iso).toLocaleDateString("es-CO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
