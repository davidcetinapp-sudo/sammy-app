import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getRegisterCategory } from "@/features/register/categories";

export function generateMetadata({ params }: { params: Promise<{ category: string }> }) {
  return params.then(({ category }) => ({
    title: getRegisterCategory(category)?.label ?? "Registrar",
  }));
}

/**
 * Formulario de registro por categoría. Placeholder honesto (no un
 * TODO de desarrollo): confirma la categoría, explica en qué
 * milestone llega el formulario real, y no pretende guardar nada que
 * no guarda — ver docs/PROGRESS.md.
 */
export default async function RegisterCategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category: slug } = await params;
  const category = getRegisterCategory(slug);
  if (!category) notFound();

  const Icon = category.icon;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex items-center gap-3">
        <Link
          href="/register"
          aria-label="Volver"
          className="text-text-secondary flex h-9 w-9 items-center justify-center rounded-full"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-text-primary text-xl font-extrabold">{category.label}</h1>
      </header>

      <div className="border-border bg-surface flex flex-col items-center gap-3 rounded-lg border border-dashed p-8 text-center">
        <Icon className="text-text-secondary h-10 w-10" />
        <p className="text-text-secondary max-w-xs text-sm">
          El formulario de <strong>{category.label.toLowerCase()}</strong> se construye en
          el milestone {category.milestone} del backlog — ver{" "}
          <code className="text-xs">docs/PROGRESS.md</code>. Esta ruta ya existe para que
          la navegación sea estable desde ahora.
        </p>
      </div>
    </div>
  );
}
