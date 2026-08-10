"use client";

import { useId, useMemo, useState } from "react";

export interface GrowthChartPoint {
  measuredAt: string;
  value: number;
}

/**
 * Línea de tendencia simple (una sola serie → sin leyenda, sección
 * "choosing-a-form" del skill dataviz). Marcas finas (2px), puntos
 * ≥8px, etiqueta directa en el último valor, tooltip por punto al
 * pasar el mouse/foco — nunca dual-axis, nunca decorativo sin datos
 * detrás (sección 53 del master doc).
 */
export function GrowthChart({
  points,
  unit,
  accentVar = "var(--color-green)",
}: {
  points: GrowthChartPoint[];
  unit: string;
  accentVar?: string;
}) {
  const gradientId = useId();
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const width = 320;
  const height = 160;
  const padding = { top: 16, right: 12, bottom: 24, left: 12 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;

  const { xs, ys, minValue, maxValue } = useMemo(() => {
    if (points.length === 0) return { xs: [], ys: [], minValue: 0, maxValue: 0 };
    const values = points.map((p) => p.value);
    const min = Math.min(...values);
    const max = Math.max(...values);
    // Margen del 10% para que la línea no toque los bordes.
    const span = max - min || 1;
    const paddedMin = min - span * 0.1;
    const paddedMax = max + span * 0.1;

    const xs = points.map(
      (_, i) => padding.left + (i / Math.max(1, points.length - 1)) * plotWidth,
    );
    const ys = points.map(
      (p) =>
        padding.top +
        plotHeight -
        ((p.value - paddedMin) / (paddedMax - paddedMin)) * plotHeight,
    );

    return { xs, ys, minValue: paddedMin, maxValue: paddedMax };
  }, [points, plotHeight, plotWidth, padding.left, padding.top]);

  if (points.length === 0) return null;

  const linePath = xs.map((x, i) => `${i === 0 ? "M" : "L"}${x},${ys[i]}`).join(" ");
  const areaPath = `${linePath} L${xs[xs.length - 1]},${padding.top + plotHeight} L${xs[0]},${padding.top + plotHeight} Z`;

  const last = points[points.length - 1];
  const lastX = xs[xs.length - 1];
  const lastY = ys[ys.length - 1];

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full"
        role="img"
        aria-label={`Tendencia de ${unit}: de ${points[0]?.value} a ${last?.value} ${unit}`}
        onMouseLeave={() => setHoverIndex(null)}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accentVar} stopOpacity={0.18} />
            <stop offset="100%" stopColor={accentVar} stopOpacity={0} />
          </linearGradient>
        </defs>

        {/* Línea base recesiva */}
        <line
          x1={padding.left}
          y1={padding.top + plotHeight}
          x2={width - padding.right}
          y2={padding.top + plotHeight}
          stroke="var(--color-border)"
          strokeWidth={1}
        />

        <path d={areaPath} fill={`url(#${gradientId})`} stroke="none" />
        <path
          d={linePath}
          fill="none"
          stroke={accentVar}
          strokeWidth={2}
          strokeLinecap="round"
        />

        {xs.map((x, i) => {
          const isLast = i === xs.length - 1;
          const isHovered = hoverIndex === i;
          const y = ys[i];
          if (y === undefined) return null;
          return (
            <g key={points[i]?.measuredAt ?? i}>
              {/* Hit target más grande que la marca visible (sección de interacción). */}
              <circle
                cx={x}
                cy={y}
                r={10}
                fill="transparent"
                onMouseEnter={() => setHoverIndex(i)}
                onFocus={() => setHoverIndex(i)}
                onBlur={() => setHoverIndex(null)}
                tabIndex={0}
                role="button"
                aria-label={`${formatDate(points[i]?.measuredAt)}: ${points[i]?.value} ${unit}`}
              />
              <circle
                cx={x}
                cy={y}
                r={isLast || isHovered ? 4 : 3}
                fill="var(--color-surface)"
                stroke={accentVar}
                strokeWidth={2}
              />
            </g>
          );
        })}

        {/* Etiquetas de fecha: primera, última y (si hay espacio) intermedia. */}
        <text
          x={xs[0]}
          y={height - 6}
          fontSize={9}
          fill="var(--color-text-secondary)"
          textAnchor="start"
        >
          {formatDate(points[0]?.measuredAt)}
        </text>
        <text
          x={xs[xs.length - 1]}
          y={height - 6}
          fontSize={9}
          fill="var(--color-text-secondary)"
          textAnchor="end"
        >
          {formatDate(last?.measuredAt)}
        </text>
      </svg>

      {/* Etiqueta directa del último valor */}
      {lastX !== undefined && lastY !== undefined ? (
        <div
          className="text-text-primary pointer-events-none absolute -translate-y-full text-xs font-bold"
          style={{ left: `${(lastX / width) * 100}%`, top: `${(lastY / height) * 100}%` }}
        >
          {last?.value} {unit}
        </div>
      ) : null}

      {hoverIndex !== null &&
      xs[hoverIndex] !== undefined &&
      ys[hoverIndex] !== undefined ? (
        <div
          className="bg-surface-muted text-text-primary shadow-sammy pointer-events-none absolute -translate-x-1/2 -translate-y-[calc(100%+10px)] rounded-md px-2 py-1 text-xs font-semibold whitespace-nowrap"
          style={{
            left: `${((xs[hoverIndex] ?? 0) / width) * 100}%`,
            top: `${((ys[hoverIndex] ?? 0) / height) * 100}%`,
          }}
        >
          {formatDate(points[hoverIndex]?.measuredAt)} · {points[hoverIndex]?.value}{" "}
          {unit}
        </div>
      ) : null}

      <span className="sr-only">
        Mín {Math.round(minValue * 10) / 10} {unit}, máx {Math.round(maxValue * 10) / 10}{" "}
        {unit}
      </span>
    </div>
  );
}

function formatDate(iso: string | undefined): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("es-CO", { day: "numeric", month: "short" });
}
