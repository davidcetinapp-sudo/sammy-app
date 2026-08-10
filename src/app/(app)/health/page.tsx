import Link from "next/link";
import {
  Stethoscope,
  FlaskConical,
  Pill,
  Syringe,
  Ruler,
  FolderOpen,
} from "lucide-react";

export const metadata = { title: "Salud" };

const EXPLORE_ITEMS = [
  { href: "/health/consultations", label: "Consultas", icon: Stethoscope },
  { href: "/health/exams", label: "Exámenes", icon: FlaskConical },
  { href: "/health/treatments", label: "Tratamientos", icon: Pill },
  { href: "/health/vaccines", label: "Vacunas", icon: Syringe },
  { href: "/health/growth", label: "Crecimiento", icon: Ruler },
  { href: "/health/documents", label: "Documentos", icon: FolderOpen },
] as const;

/**
 * Health hub (sección 18 del master doc). Los submódulos (M5) todavía
 * no existen — se listan como destinos deshabilitados con su ícono en
 * vez de esconder la estructura, para que la navegación de la app sea
 * predecible desde M1.
 */
export default function HealthPage() {
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-text-primary text-xl font-extrabold">Salud</h1>

      <section className="grid grid-cols-3 gap-3">
        {EXPLORE_ITEMS.map((item) => (
          <div
            key={item.href}
            aria-disabled="true"
            title="Disponible próximamente"
            className="border-border bg-surface flex flex-col items-center gap-2 rounded-lg border p-3 text-center opacity-60"
          >
            <item.icon className="text-green h-6 w-6" />
            <span className="text-text-primary text-xs font-semibold">{item.label}</span>
          </div>
        ))}
      </section>

      <section className="border-border bg-surface rounded-lg border border-dashed p-4">
        <h2 className="text-text-primary text-base font-bold">Seguimiento</h2>
        <p className="text-text-secondary mt-1 text-sm">
          Pendientes, completados y vencidos aparecerán aquí cuando el módulo de Salud
          (M5) esté implementado.
        </p>
      </section>

      <p className="text-text-secondary text-center text-xs">
        El botón{" "}
        <Link href="/register" className="text-teal font-semibold">
          +
        </Link>{" "}
        ya deja elegir la categoría de salud a registrar — el hub y los formularios
        completos llegan en M5.
      </p>
    </div>
  );
}
