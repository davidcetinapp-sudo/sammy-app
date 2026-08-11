import { jsPDF } from "jspdf";
import type {
  ReportBlock,
  ReportChartBlock,
  ReportDocument,
} from "@/domain/reports/types";

/**
 * Renderer genérico de `ReportDocument` → PDF (sección 39/M10 del
 * master doc). Un solo renderer para los 3 tipos de reporte —
 * consultation/growth/followup solo producen el modelo de datos
 * (`src/domain/reports/*`, puro y testeado); este archivo es la única
 * pieza acoplada a jsPDF, deliberadamente delgada.
 */

type RGB = readonly [number, number, number];

const COLORS = {
  registered: [52, 182, 176] as RGB, // teal — sección 3 del master doc
  indicated: [255, 194, 71] as RGB, // amber
  estimated: [142, 123, 230] as RGB, // purple
  text: [20, 24, 44] as RGB,
  muted: [110, 118, 140] as RGB,
  gridLine: [230, 226, 211] as RGB,
} as const;

const PAGE_MARGIN = 15;
const PAGE_HEIGHT = 297; // A4 mm
const CONTENT_WIDTH = 210 - PAGE_MARGIN * 2;

export function renderReportToPdf(report: ReportDocument): jsPDF {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  let y = PAGE_MARGIN;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(...COLORS.text);
  doc.text("SAMMY", PAGE_MARGIN, y);
  y += 5;
  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...COLORS.muted);
  doc.text("Cada momento cuenta.", PAGE_MARGIN, y);
  y += 9;

  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...COLORS.text);
  doc.text(report.title, PAGE_MARGIN, y);
  y += 6;
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...COLORS.muted);
  doc.text(report.subtitle, PAGE_MARGIN, y);
  y += 8;

  if (report.showProvenanceLegend) {
    y = drawLegend(doc, y);
    y += 6;
  }

  for (const section of report.sections) {
    y = ensureSpace(doc, y, 12);
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...COLORS.text);
    doc.text(section.title, PAGE_MARGIN, y);
    y += 6;

    for (const block of section.blocks) {
      y = renderBlock(doc, block, y);
    }
    y += 4;
  }

  return doc;
}

function drawLegend(doc: jsPDF, y: number): number {
  doc.setFontSize(8);
  let x = PAGE_MARGIN;
  const items: [string, RGB][] = [
    ["Registrado", COLORS.registered],
    ["Indicado", COLORS.indicated],
    ["Estimado", COLORS.estimated],
  ];
  for (const [label, color] of items) {
    doc.setFillColor(...color);
    doc.circle(x + 1, y - 1, 1.2, "F");
    doc.setTextColor(...COLORS.muted);
    doc.text(label, x + 4, y);
    x += doc.getTextWidth(label) + 12;
  }
  return y;
}

function renderBlock(doc: jsPDF, block: ReportBlock, y: number): number {
  if (block.kind === "text") return renderText(doc, block.text, block.provenance, y);
  if (block.kind === "table") return renderTable(doc, block.headers, block.rows, y);
  return renderChart(doc, block, y);
}

function renderText(
  doc: jsPDF,
  text: string,
  provenance: "registered" | "indicated" | "estimated" | undefined,
  y: number,
): number {
  y = ensureSpace(doc, y, 6);
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...COLORS.text);
  if (provenance) {
    doc.setFillColor(...COLORS[provenance]);
    doc.circle(PAGE_MARGIN + 1, y - 1.5, 1, "F");
  }
  const lines: string[] = doc.splitTextToSize(text, CONTENT_WIDTH - 6);
  doc.text(lines, PAGE_MARGIN + 5, y);
  return y + lines.length * 5 + 1.5;
}

function renderTable(doc: jsPDF, headers: string[], rows: string[][], y: number): number {
  y = ensureSpace(doc, y, 10);
  const colWidth = CONTENT_WIDTH / headers.length;
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...COLORS.text);
  headers.forEach((h, i) => doc.text(h, PAGE_MARGIN + i * colWidth, y));
  y += 2;
  doc.setDrawColor(...COLORS.gridLine);
  doc.line(PAGE_MARGIN, y, PAGE_MARGIN + CONTENT_WIDTH, y);
  y += 4;
  doc.setFont("helvetica", "normal");
  for (const row of rows) {
    y = ensureSpace(doc, y, 6);
    row.forEach((cell, i) => doc.text(cell, PAGE_MARGIN + i * colWidth, y));
    y += 5;
  }
  return y + 2;
}

function renderChart(doc: jsPDF, block: ReportChartBlock, y: number): number {
  const chartHeight = 40;
  y = ensureSpace(doc, y, chartHeight + 12);
  doc.setFontSize(9);
  doc.setTextColor(...COLORS.muted);
  doc.setFont("helvetica", "normal");
  doc.text(`${block.label} (${block.unit})`, PAGE_MARGIN, y);
  y += 4;

  if (block.points.length < 2) {
    doc.setFontSize(9);
    doc.text("No hay suficientes mediciones para graficar.", PAGE_MARGIN, y);
    return y + 8;
  }

  const chartTop = y;
  const values = block.points.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const stepX = CONTENT_WIDTH / (block.points.length - 1);
  const valueY = (v: number) =>
    chartTop + chartHeight - ((v - min) / range) * chartHeight;

  doc.setDrawColor(...COLORS.gridLine);
  doc.line(
    PAGE_MARGIN,
    chartTop + chartHeight,
    PAGE_MARGIN + CONTENT_WIDTH,
    chartTop + chartHeight,
  );

  doc.setDrawColor(...COLORS.registered);
  doc.setLineWidth(0.5);
  let prevX = PAGE_MARGIN;
  let prevY = valueY(block.points[0]!.value);
  for (let i = 1; i < block.points.length; i++) {
    const px = PAGE_MARGIN + stepX * i;
    const py = valueY(block.points[i]!.value);
    doc.line(prevX, prevY, px, py);
    prevX = px;
    prevY = py;
  }
  doc.setLineWidth(0.2);

  doc.setFillColor(...COLORS.registered);
  block.points.forEach((p, i) => {
    doc.circle(PAGE_MARGIN + stepX * i, valueY(p.value), 0.8, "F");
  });

  doc.setFontSize(7);
  doc.setTextColor(...COLORS.muted);
  const firstLabel = block.points[0]!.label;
  const lastLabel = block.points[block.points.length - 1]!.label;
  doc.text(firstLabel, PAGE_MARGIN, chartTop + chartHeight + 4);
  doc.text(
    lastLabel,
    PAGE_MARGIN + CONTENT_WIDTH - doc.getTextWidth(lastLabel),
    chartTop + chartHeight + 4,
  );

  return chartTop + chartHeight + 8;
}

function ensureSpace(doc: jsPDF, y: number, needed: number): number {
  if (y + needed > PAGE_HEIGHT - PAGE_MARGIN) {
    doc.addPage();
    return PAGE_MARGIN;
  }
  return y;
}
