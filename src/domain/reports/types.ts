/**
 * Modelo genérico de documento para los reportes PDF (sección 39/M10
 * del master doc). Separado del renderizado (`src/lib/pdf/`) a
 * propósito: estas funciones son puras y testeables sin tocar jsPDF,
 * igual que el resto de motores de la app (predicción, prioridad,
 * resumen). `provenance` es la misma regla de procedencia de sección
 * 3 — Registrado/Indicado/Estimado — que ya usa toda la app; el
 * renderer dibuja la leyenda una sola vez si algún bloque la usa.
 */
export type ReportProvenance = "registered" | "indicated" | "estimated";

export interface ReportTextBlock {
  kind: "text";
  text: string;
  provenance?: ReportProvenance;
}

export interface ReportTableBlock {
  kind: "table";
  headers: string[];
  rows: string[][];
}

export interface ReportChartPoint {
  label: string;
  value: number;
}

export interface ReportChartBlock {
  kind: "chart";
  label: string;
  unit: string;
  points: ReportChartPoint[];
}

export type ReportBlock = ReportTextBlock | ReportTableBlock | ReportChartBlock;

export interface ReportSection {
  title: string;
  blocks: ReportBlock[];
}

export interface ReportDocument {
  title: string;
  subtitle: string;
  sections: ReportSection[];
  showProvenanceLegend: boolean;
}
