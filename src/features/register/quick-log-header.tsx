import Link from "next/link";
import { ArrowLeft } from "lucide-react";

/** Header consistente para todas las pantallas de registro rápido. */
export function QuickLogHeader({ title }: { title: string }) {
  return (
    <header className="flex items-center gap-3">
      <Link
        href="/register"
        aria-label="Volver"
        className="text-text-secondary flex h-9 w-9 items-center justify-center rounded-full"
      >
        <ArrowLeft className="h-5 w-5" />
      </Link>
      <h1 className="text-text-primary text-xl font-extrabold">{title}</h1>
    </header>
  );
}
