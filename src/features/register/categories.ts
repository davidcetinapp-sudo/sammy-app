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
 */
export interface RegisterCategory {
  slug: string;
  label: string;
  icon: LucideIcon;
  accent: "teal" | "amber" | "purple" | "blue" | "green" | "coral";
  milestone: string;
}

export const REGISTER_CATEGORIES: RegisterCategory[] = [
  { slug: "sleep", label: "Sueño", icon: Moon, accent: "purple", milestone: "M3" },
  { slug: "feeding", label: "Alimentación", icon: Milk, accent: "blue", milestone: "M3" },
  { slug: "diaper", label: "Pañal", icon: Baby, accent: "amber", milestone: "M3" },
  {
    slug: "pumping",
    label: "Extracción",
    icon: Droplets,
    accent: "teal",
    milestone: "M3",
  },
  {
    slug: "symptom",
    label: "Síntoma / Temperatura",
    icon: Thermometer,
    accent: "coral",
    milestone: "M3",
  },
  {
    slug: "medication",
    label: "Medicamento",
    icon: Pill,
    accent: "purple",
    milestone: "M6",
  },
  { slug: "growth", label: "Crecimiento", icon: Ruler, accent: "green", milestone: "M5" },
  {
    slug: "consultation",
    label: "Consulta",
    icon: Stethoscope,
    accent: "green",
    milestone: "M5",
  },
  { slug: "exam", label: "Examen", icon: FlaskConical, accent: "blue", milestone: "M5" },
  { slug: "vaccine", label: "Vacuna", icon: Syringe, accent: "coral", milestone: "M5" },
  {
    slug: "document",
    label: "Documento",
    icon: FileText,
    accent: "amber",
    milestone: "M5",
  },
  {
    slug: "note",
    label: "Nota / Evento",
    icon: NotebookPen,
    accent: "teal",
    milestone: "M3",
  },
];

export function getRegisterCategory(slug: string): RegisterCategory | undefined {
  return REGISTER_CATEGORIES.find((c) => c.slug === slug);
}
