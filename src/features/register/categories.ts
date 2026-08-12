import type { LucideIcon } from "lucide-react";
import {
  Moon,
  Milk,
  Baby,
  Droplets,
  Thermometer,
  Pill,
  Ruler,
  Stethoscope,
  FlaskConical,
  Syringe,
  FileText,
  NotebookPen,
} from "lucide-react";

/**
 * Las 12 categorías del registro rápido (sección 11 del master doc).
 * Los formularios reales llegan por milestone (sueño/alimentación/
 * pañal/extracción/síntoma en M3; crecimiento/consulta/examen/
 * vacuna/documento en M5; medicamento en M6). Esta pantalla ya es la
 * navegación definitiva — solo cambia qué hay detrás de cada categoría
 * a medida que avanza el backlog.
 *
 * `mascot`: ruta a `public/mascots/` para la categoría, extraída de
 * `Notas/1. Referencia visual/` (lámina "MASCOTAS OFICIALES DE SAMMY")
 * — la propia referencia visual muestra una mascota temática por
 * categoría en esta pantalla, no un ícono de línea genérico. `icon`
 * queda como respaldo para "Vacuna" (sin mascota dedicada en la
 * referencia — no se inventa una nueva, sección 0.12/74 del master
 * doc) y como `alt`/fallback conceptual.
 */
export interface RegisterCategory {
  slug: string;
  label: string;
  icon: LucideIcon;
  mascot?: string;
  accent: "teal" | "amber" | "purple" | "blue" | "green" | "coral";
  milestone: string;
}

export const REGISTER_CATEGORIES: RegisterCategory[] = [
  {
    slug: "sleep",
    label: "Sueño",
    icon: Moon,
    mascot: "/mascots/sammy-sleep.png",
    accent: "purple",
    milestone: "M3",
  },
  {
    slug: "feeding",
    label: "Alimentación",
    icon: Milk,
    mascot: "/mascots/sammy-feeding.png",
    accent: "blue",
    milestone: "M3",
  },
  {
    slug: "diaper",
    label: "Pañal",
    icon: Baby,
    mascot: "/mascots/sammy-diaper.png",
    accent: "amber",
    milestone: "M3",
  },
  {
    slug: "pumping",
    label: "Extracción",
    icon: Droplets,
    mascot: "/mascots/sammy-pumping.png",
    accent: "teal",
    milestone: "M3",
  },
  {
    slug: "symptom",
    label: "Síntoma / Temperatura",
    icon: Thermometer,
    mascot: "/mascots/sammy-symptom.png",
    accent: "coral",
    milestone: "M3",
  },
  {
    slug: "medication",
    label: "Medicamento",
    icon: Pill,
    mascot: "/mascots/sammy-medication.png",
    accent: "purple",
    milestone: "M6",
  },
  {
    slug: "growth",
    label: "Crecimiento",
    icon: Ruler,
    mascot: "/mascots/sammy-growth.png",
    accent: "green",
    milestone: "M5",
  },
  {
    slug: "consultation",
    label: "Consulta",
    icon: Stethoscope,
    mascot: "/mascots/sammy-health.png",
    accent: "green",
    milestone: "M5",
  },
  {
    slug: "exam",
    label: "Examen",
    icon: FlaskConical,
    mascot: "/mascots/sammy-exam.png",
    accent: "blue",
    milestone: "M5",
  },
  // Sin mascota dedicada en la referencia visual — se mantiene el
  // ícono de línea en vez de inventar una nueva sin base real.
  { slug: "vaccine", label: "Vacuna", icon: Syringe, accent: "coral", milestone: "M5" },
  {
    slug: "document",
    label: "Documento",
    icon: FileText,
    mascot: "/mascots/sammy-document.png",
    accent: "amber",
    milestone: "M5",
  },
  {
    slug: "note",
    label: "Nota / Evento",
    icon: NotebookPen,
    mascot: "/mascots/sammy-reminders.png",
    accent: "teal",
    milestone: "M3",
  },
];

export function getRegisterCategory(slug: string): RegisterCategory | undefined {
  return REGISTER_CATEGORIES.find((c) => c.slug === slug);
}
