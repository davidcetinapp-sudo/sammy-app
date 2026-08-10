import Link from "next/link";
import { ArrowLeft, Plus } from "lucide-react";

/** Header compartido por las secciones de Salud: volver, título, agregar. */
export function HealthSectionHeader({
  title,
  backHref = "/health",
  addHref,
  addLabel = "Agregar",
}: {
  title: string;
  backHref?: string;
  addHref?: string;
  addLabel?: string;
}) {
  return (
    <header className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <Link
          href={backHref}
          aria-label="Volver"
          className="text-text-secondary flex h-9 w-9 items-center justify-center rounded-full"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-text-primary text-xl font-extrabold">{title}</h1>
      </div>
      {addHref ? (
        <Link
          href={addHref}
          aria-label={addLabel}
          className="bg-teal shadow-sammy flex h-9 w-9 items-center justify-center rounded-full text-white"
        >
          <Plus className="h-5 w-5" />
        </Link>
      ) : null}
    </header>
  );
}
