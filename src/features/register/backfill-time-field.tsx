"use client";

import { useState } from "react";
import { Clock } from "lucide-react";
import { isoToLocalInputValue, localInputValueToIso } from "@/lib/time/local-datetime";

/**
 * Registro retroactivo (M3-P1-a, sección 11 del master doc): por
 * defecto todo se registra "ahora mismo" (el caso más común, cero
 * fricción), pero un padre que recuerda algo que pasó hace rato
 * (la siesta empezó hace 20 min, tomó pecho hace una hora) puede
 * corregir la hora antes de guardar. `value === null` significa
 * "ahora mismo" — el llamador resuelve la marca de tiempo real en el
 * momento de guardar, no aquí, para que "ahora" sea siempre el
 * instante del guardado y no el del render.
 */
export function BackfillTimeField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string | null;
  onChange: (iso: string | null) => void;
}) {
  const [editing, setEditing] = useState(false);

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => {
          setEditing(true);
          onChange(value ?? new Date().toISOString());
        }}
        className="border-border text-text-secondary rounded-pill flex items-center gap-2 self-start border px-3 py-1.5 text-sm font-semibold"
      >
        <Clock className="h-3.5 w-3.5" />
        {label}: {value ? formatChosenTime(value) : "Ahora mismo"}
        <span className="text-teal underline">Cambiar</span>
      </button>
    );
  }

  return (
    <div className="border-border flex flex-col gap-1.5 rounded-lg border p-3">
      <label className="flex flex-col gap-1.5">
        <span className="text-text-primary text-sm font-semibold">{label}</span>
        <input
          type="datetime-local"
          value={isoToLocalInputValue(value ?? new Date().toISOString())}
          max={isoToLocalInputValue(new Date().toISOString())}
          onChange={(e) => {
            if (!e.target.value) return;
            onChange(localInputValueToIso(e.target.value));
          }}
          className="border-border bg-surface text-text-primary rounded-md border px-3 py-2 text-sm outline-none"
        />
      </label>
      <button
        type="button"
        onClick={() => {
          setEditing(false);
          onChange(null);
        }}
        className="text-teal self-start text-sm font-semibold"
      >
        Usar la hora actual
      </button>
    </div>
  );
}

function formatChosenTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("es-CO", {
    hour: "2-digit",
    minute: "2-digit",
  });
}
